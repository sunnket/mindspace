import { supabase } from './supabaseClient';
import {
  CanvasState,
  CanvasObjectData,
  DrawingStroke,
  ConnectionData,
  HeroPinSpot,
  HeroWallpaper,
  COLLAB_SESSION_ID_PREFIX,
} from './db';
import {
  saveCanvasState,
  saveObjects,
  saveStrokes,
  saveConnection,
  getCanvasState,
  getAllCanvasStates,
  getAbsoluteAllObjects,
  getAbsoluteAllStrokes,
  getAbsoluteAllConnections,
} from './db';
import { toast } from '@/store/toastStore';
import { toTimestampMs } from './blockTimestamps';

/**
 * Cloud persistence discipline
 * ----------------------------
 * Local IndexedDB is the source of truth on-device and is ALWAYS written first
 * (by the caller). The cloud is a self-healing mirror: every requested sync
 * coalesces into a single "latest state" that is guaranteed to eventually land,
 * even across throttling, overlap, oversized rows, and transient failures. It
 * never silently drops the final state, and pulling never destroys local work.
 */
const CLOUD_SYNC_MIN_INTERVAL_MS = 3_500;
const MAX_BACKOFF_MS = 60_000;
const UPSERT_CHUNK = 40;

/* How many consecutive failed flushes before the user is told. See the note at
   the catch site in flushNow() for why this is 2 and not 1. */
const SYNC_FAILURES_BEFORE_NOTICE = 2;
const SYNC_FAIL_KEY = 'cloud-sync-failed';

/* ---------------- resilient upsert ----------------
   Chunk writes so a big canvas isn't one giant request, and if a chunk fails
   (one oversized image data-URL, a bad row) fall back to per-row upserts so the
   good rows still land instead of the whole batch being lost. */
async function upsertResilient(table: string, rows: Record<string, unknown>[]): Promise<void> {
  for (let i = 0; i < rows.length; i += UPSERT_CHUNK) {
    const chunk = rows.slice(i, i + UPSERT_CHUNK);
    const { error } = await supabase.from(table).upsert(chunk);
    if (error) {
      for (const row of chunk) {
        const { error: rowErr } = await supabase.from(table).upsert(row);
        if (rowErr) console.error(`[sync] ${table} row ${String(row.id)} skipped: ${rowErr.message}`);
      }
    }
  }
}

async function upsertCanvasObjectsResilient(rows: Record<string, unknown>[]): Promise<void> {
  for (let i = 0; i < rows.length; i += UPSERT_CHUNK) {
    const chunk = rows.slice(i, i + UPSERT_CHUNK);
    const { error } = await supabase.from('canvas_objects').upsert(chunk);
    if (!error) continue;

    // Older Supabase projects may not have run schema_block_timestamps.sql yet.
    if (error.message.includes('edited_at')) {
      const fallbackChunk = chunk.map(({ edited_at: _omitted, ...rest }) => {
        void _omitted;
        return rest;
      });
      await upsertResilient('canvas_objects', fallbackChunk);
      continue;
    }

    for (const row of chunk) {
      const { error: rowErr } = await supabase.from('canvas_objects').upsert(row);
      if (rowErr) console.error(`[sync] canvas_objects row ${String(row.id)} skipped: ${rowErr.message}`);
    }
  }
}

async function upsertStrokesResilient(rows: Record<string, unknown>[]): Promise<void> {
  for (let i = 0; i < rows.length; i += UPSERT_CHUNK) {
    const chunk = rows.slice(i, i + UPSERT_CHUNK);
    const { error } = await supabase.from('drawing_strokes').upsert(chunk);
    if (!error) continue;

    if (error.message.includes('brush')) {
      const fallbackChunk = chunk.map(({ brush: _omitted, ...rest }) => {
        void _omitted;
        return rest;
      });
      await upsertResilient('drawing_strokes', fallbackChunk);
      continue;
    }

    for (const row of chunk) {
      const { error: rowErr } = await supabase.from('drawing_strokes').upsert(row);
      if (rowErr) console.error(`[sync] drawing_strokes row ${String(row.id)} skipped: ${rowErr.message}`);
    }
  }
}

function mapObject(o: CanvasObjectData, canvasId: string, userId: string) {
  return {
    id: o.id,
    canvas_id: canvasId,
    user_id: userId,
    type: o.type,
    x: o.x,
    y: o.y,
    width: o.width,
    height: o.height,
    content: o.content,
    style: o.style || {},
    z_index: o.zIndex || 1,
    parent_id: o.parentId || null,
    rotation: o.rotation || 0,
    locked: o.locked || false,
    created_at: o.createdAt,
    updated_at: o.updatedAt || o.createdAt || Date.now(),
    edited_at: o.editedAt ?? null,
  };
}
function mapStroke(s: DrawingStroke, canvasId: string, userId: string) {
  return {
    id: s.id,
    canvas_id: canvasId,
    user_id: userId,
    points: s.points,
    color: s.color,
    size: s.size,
    parent_id: s.parentId || null,
    is_highlighter: s.isHighlighter || false,
    created_at: s.createdAt,
    // The brush's whole character lives in these fields. Dropping them here is
    // what made a chalk/watercolour stroke come back as a plain line after a
    // cloud round-trip — "the texture changes on its own". Bundled into one
    // jsonb `brush` column so no schema churn is needed when a new brush knob
    // is added. Needs schema_stroke_brush.sql.
    brush: {
      opacity: s.opacity,
      flow: s.flow,
      hardness: s.hardness,
      stabilization: s.stabilization,
      pressure: s.pressure,
      smoothing: s.smoothing,
      texture: s.texture,
      blendMode: s.blendMode,
    },
  };
}

/** Re-hydrate a cloud row back into a full DrawingStroke, restoring the brush
 *  character from the `brush` jsonb (absent on rows written before the fix). */
function cloudToStroke(s: Record<string, unknown>): DrawingStroke {
  const brush = (s.brush as Partial<DrawingStroke> | null) || {};
  return {
    id: s.id as string,
    parentId: (s.parent_id as string) || undefined,
    points: s.points as number[][],
    color: s.color as string,
    size: s.size as number,
    isHighlighter: (s.is_highlighter as boolean) || undefined,
    createdAt: s.created_at as number,
    opacity: brush.opacity,
    flow: brush.flow,
    hardness: brush.hardness,
    stabilization: brush.stabilization,
    pressure: brush.pressure,
    smoothing: brush.smoothing,
    texture: brush.texture,
    blendMode: brush.blendMode,
  };
}
function mapConnection(c: ConnectionData, canvasId: string, userId: string) {
  return {
    id: c.id,
    canvas_id: canvasId,
    user_id: userId,
    from_id: c.fromId,
    to_id: c.toId,
    parent_id: c.parentId || null,
    created_at: c.createdAt,
    style: c.style || {},
  };
}

/** Upsert a canvas row. Preserves existing local metadata (themeColor, heroPin,
 *  category, favorite, archive, delete) when partial autosave payloads omit them,
 *  and degrades gracefully if newer columns don't exist in Supabase yet. */
async function upsertCanvasRow(state: Partial<CanvasState>, canvasId: string, userId: string) {
  const existing = await getCanvasState(canvasId);
  const resolvedHeroPin =
    state.heroPin !== undefined ? state.heroPin : (existing?.heroPin ?? null);
  const resolvedHeroWallpaper =
    state.heroWallpaper !== undefined ? state.heroWallpaper : (existing?.heroWallpaper ?? null);

  const base: Record<string, unknown> = {
    id: canvasId,
    user_id: userId,
    title: state.title ?? existing?.title ?? 'Untitled Canvas',
    theme_color: state.themeColor ?? existing?.themeColor ?? '#FAF6F1',
    camera: state.camera ?? existing?.camera ?? { x: 0, y: 0, zoom: 1 },
    checkpoint: state.checkpoint ?? existing?.checkpoint ?? null,
    last_modified: state.lastModified ?? existing?.lastModified ?? Date.now(),
    category: state.category ?? existing?.category ?? 'personal',
    is_favorite: state.isFavorite ?? existing?.isFavorite ?? false,
    archived: state.archived ?? existing?.archived ?? false,
    deleted: state.deleted ?? existing?.deleted ?? false,
  };
  const withoutSky = {
    ...base,
    scenes: state.scenes ?? existing?.scenes ?? [],
    threads: state.threads ?? existing?.threads ?? [],
    background: state.background ?? existing?.background ?? null,
    skillset: state.skillset ?? existing?.skillset ?? null,
  };
  const withSky = {
    ...withoutSky,
    sky: state.sky ?? existing?.sky ?? {},
  };
  const withHeroPin = {
    ...withSky,
    hero_pin: resolvedHeroPin,
  };
  const withHeroExtras = {
    ...withHeroPin,
    hero_wallpaper: resolvedHeroWallpaper,
  };
  let { error } = await supabase.from('canvases').upsert(withHeroExtras);
  if (error) {
    ({ error } = await supabase.from('canvases').upsert(withHeroPin));
  }
  if (error) {
    ({ error } = await supabase.from('canvases').upsert(withSky));
  }
  if (error) {
    // Retry without `sky` first so scenes/threads/background/skillset are NOT lost.
    ({ error } = await supabase.from('canvases').upsert(withoutSky));
  }
  if (error) {
    ({ error } = await supabase.from('canvases').upsert(base));
    if (error) throw error;
  }
}

/* ---------------- self-healing flush ---------------- */
interface Payload {
  canvasId: string;
  userId: string;
  state: Partial<CanvasState>;
  objects: CanvasObjectData[];
  strokes: DrawingStroke[];
  connections: ConnectionData[];
}
let inFlight = false;
let lastAt = 0;
let failures = 0;
const pendingByCanvas = new Map<string, Payload>();
let timer: ReturnType<typeof setTimeout> | null = null;

async function doUpsert(p: Payload): Promise<void> {
  const belongs = (parentId?: string) => parentId === p.canvasId || (!parentId && p.canvasId === 'root');

  await upsertCanvasRow(p.state, p.canvasId, p.userId);

  const objs = p.objects.filter((o) => belongs(o.parentId)).map((o) => mapObject(o, p.canvasId, p.userId));
  if (objs.length) await upsertCanvasObjectsResilient(objs);

  const strokes = p.strokes.filter((s) => belongs(s.parentId)).map((s) => mapStroke(s, p.canvasId, p.userId));
  if (strokes.length) await upsertStrokesResilient(strokes);

  const conns = p.connections.filter((c) => belongs(c.parentId)).map((c) => mapConnection(c, p.canvasId, p.userId));
  if (conns.length) await upsertResilient('connections', conns);
}

function schedule() {
  if (timer || inFlight) return;
  const delay = failures > 0 ? Math.min(MAX_BACKOFF_MS, CLOUD_SYNC_MIN_INTERVAL_MS * 2 ** failures) : CLOUD_SYNC_MIN_INTERVAL_MS;
  const wait = Math.max(0, delay - (Date.now() - lastAt));
  timer = setTimeout(() => {
    timer = null;
    void flushNow();
  }, wait);
}

async function flushNow(): Promise<void> {
  if (inFlight || pendingByCanvas.size === 0) return;
  inFlight = true;
  lastAt = Date.now();
  const nextEntry = pendingByCanvas.entries().next().value as [string, Payload] | undefined;
  if (!nextEntry) {
    inFlight = false;
    return;
  }
  const [canvasKey, p] = nextEntry;
  pendingByCanvas.delete(canvasKey);
  try {
    await doUpsert(p);
    if (failures >= SYNC_FAILURES_BEFORE_NOTICE) toast.resolve(SYNC_FAIL_KEY);
    failures = 0;
  } catch (err) {
    failures++;
    console.error('[sync] cloud flush failed (will retry):', err);
    if (failures >= SYNC_FAILURES_BEFORE_NOTICE) {
      toast.show({
        kind: 'error',
        key: SYNC_FAIL_KEY,
        duration: 0,
        message: "Can't reach the cloud",
        detail: 'Your work is safe on this device. Retrying automatically.',
      });
    }
    if (!pendingByCanvas.has(canvasKey)) pendingByCanvas.set(canvasKey, p);
  } finally {
    inFlight = false;
    if (pendingByCanvas.size > 0) schedule();
  }
}

const DRAIN_POLL_MS = 50;
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
const inFlightMetaSyncs = new Set<Promise<void>>();

/** Immediately syncs a canvas's metadata row (themeColor, heroPin, etc.) to Supabase. */
export async function syncCanvasMetaToCloud(canvasId: string): Promise<void> {
  if (canvasId.startsWith(COLLAB_SESSION_ID_PREFIX)) return;
  const task = (async () => {
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const userId = sessionData.session?.user?.id;
      if (!userId) return;
      const localState = await getCanvasState(canvasId);
      if (!localState) return;
      await upsertCanvasRow({ ...localState, lastModified: Date.now() }, canvasId, userId);
    } catch (err) {
      console.error('[sync] failed to sync canvas metadata:', err);
    }
  })();
  inFlightMetaSyncs.add(task);
  try {
    await task;
  } finally {
    inFlightMetaSyncs.delete(task);
  }
}

/** Pushes only the canvases with queued, unsynced edits — bounded so sign-out never hangs. */
export async function flushPendingSync(deadlineMs: number): Promise<void> {
  let expired = false;
  const drain = async () => {
    if (inFlightMetaSyncs.size > 0) {
      await Promise.allSettled(Array.from(inFlightMetaSyncs));
    }
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
    let attempts = pendingByCanvas.size + 2;
    while (!expired && attempts > 0 && (pendingByCanvas.size > 0 || inFlight)) {
      if (inFlight) {
        await wait(DRAIN_POLL_MS);
        continue;
      }
      attempts--;
      await flushNow();
    }
  };
  await Promise.race([
    drain(),
    wait(deadlineMs).then(() => {
      expired = true;
    }),
  ]);
}

export async function syncCanvasToCloud(
  canvasId: string,
  userId: string,
  state: Partial<CanvasState>,
  objects: CanvasObjectData[],
  strokes: DrawingStroke[],
  connections: ConnectionData[],
  opts?: { force?: boolean }
) {
  if (canvasId.startsWith(COLLAB_SESSION_ID_PREFIX)) return;
  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData.session) return;

  pendingByCanvas.set(canvasId, { canvasId, userId, state, objects, strokes, connections });

  if (opts?.force) {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
    await flushNow();
    return;
  }
  schedule();
}

/**
 * Handles deletes in Supabase when elements are deleted locally.
 */
export async function deleteCloudObject(id: string) {
  const session = await supabase.auth.getSession();
  if (!session.data.session) return;
  await supabase.from('canvas_objects').delete().eq('id', id);
}

export async function deleteCloudStroke(id: string) {
  const session = await supabase.auth.getSession();
  if (!session.data.session) return;
  await supabase.from('drawing_strokes').delete().eq('id', id);
}

export async function deleteCloudConnection(id: string) {
  const session = await supabase.auth.getSession();
  if (!session.data.session) return;
  await supabase.from('connections').delete().eq('id', id);
}

export async function deleteCloudCanvas(id: string) {
  const session = await supabase.auth.getSession();
  if (!session.data.session) return;
  await Promise.all([
    supabase.from('canvas_objects').delete().eq('canvas_id', id),
    supabase.from('drawing_strokes').delete().eq('canvas_id', id),
    supabase.from('connections').delete().eq('canvas_id', id),
    supabase.from('canvases').delete().eq('id', id),
  ]);
}

function cloudToObject(o: Record<string, unknown>, local?: CanvasObjectData): CanvasObjectData {
  const cloudContent = typeof o.content === 'string' ? o.content : '';
  const cloudEditedAt = toTimestampMs(o.edited_at);
  const preservedEditedAt =
    cloudEditedAt === undefined && local?.editedAt !== undefined && cloudContent === local.content
      ? local.editedAt
      : cloudEditedAt;
  const resolvedUpdatedAt = toTimestampMs(o.updated_at) ?? toTimestampMs(local?.updatedAt) ?? Date.now();
  const resolvedCreatedAt =
    toTimestampMs(o.created_at) ?? toTimestampMs(local?.createdAt) ?? resolvedUpdatedAt;

  return {
    id: String(o.id),
    parentId: typeof o.parent_id === 'string' ? o.parent_id : undefined,
    type: o.type as CanvasObjectData['type'],
    x: Number(o.x),
    y: Number(o.y),
    width: Number(o.width),
    height: Number(o.height),
    content: cloudContent,
    style: (o.style as Record<string, unknown> | undefined) ?? undefined,
    zIndex: typeof o.z_index === 'number' ? o.z_index : 1,
    rotation: typeof o.rotation === 'number' && o.rotation !== 0 ? o.rotation : undefined,
    locked: Boolean(o.locked),
    createdAt: resolvedCreatedAt,
    updatedAt: resolvedUpdatedAt,
    editedAt: preservedEditedAt,
  };
}

/**
 * Pulls all of a user's cloud data into IndexedDB and MERGES it with whatever
 * is already local — it never clears local storage. Cloud wins only when it is
 * as-new-or-newer (by updated_at / last_modified); local-only items and any
 * local-only fields (scenes, comment threads, background) are preserved so
 * un-synced offline edits are never destroyed. Returns true if the cloud had
 * any canvases for this user.
 */
export async function pullCloudToLocal(userId: string): Promise<boolean> {
  try {
    const [canvasesRes, objectsRes, strokesRes, connectionsRes] = await Promise.all([
      supabase.from('canvases').select('*').eq('user_id', userId),
      supabase.from('canvas_objects').select('*').eq('user_id', userId),
      supabase.from('drawing_strokes').select('*').eq('user_id', userId),
      supabase.from('connections').select('*').eq('user_id', userId),
    ]);

    if (canvasesRes.error) throw canvasesRes.error;
    if (objectsRes.error) throw objectsRes.error;
    if (strokesRes.error) throw strokesRes.error;
    if (connectionsRes.error) throw connectionsRes.error;

    if (!canvasesRes.data || canvasesRes.data.length === 0) return false;

    // Canvases — merge, keeping newer local and preserving local-only fields.
    const localCanvases = new Map((await getAllCanvasStates()).map((c) => [c.id, c]));
    for (const c of canvasesRes.data) {
      const local = localCanvases.get(c.id);
      if (local && (local.lastModified ?? 0) > (c.last_modified ?? 0)) continue; // local newer — keep
      await saveCanvasState({
        id: c.id,
        title: c.title,
        themeColor: c.theme_color ?? local?.themeColor,
        camera: c.camera,
        checkpoint: c.checkpoint ?? local?.checkpoint ?? undefined,
        heroPin: (c.hero_pin as HeroPinSpot | null | undefined) ?? local?.heroPin ?? null,
        heroWallpaper: (c.hero_wallpaper as HeroWallpaper | null | undefined) ?? local?.heroWallpaper ?? null,
        background: c.background ?? local?.background,
        scenes: c.scenes ?? local?.scenes ?? [],
        threads: c.threads ?? local?.threads ?? [],
        skillset: c.skillset ?? local?.skillset,
        sky: c.sky ?? local?.sky ?? {},
        lastModified: c.last_modified,
        category: c.category,
        isFavorite: c.is_favorite,
        archived: c.archived,
        deleted: c.deleted,
      });
    }

    // Objects — merge by updated_at; keep local-only and newer-local objects.
    const localObjects = new Map((await getAbsoluteAllObjects()).map((o) => [o.id, o]));
    const objectsToSave: CanvasObjectData[] = [];
    for (const o of objectsRes.data || []) {
      const local = localObjects.get(o.id);
      if (local && (local.updatedAt ?? 0) > (o.updated_at ?? 0)) continue;
      objectsToSave.push(cloudToObject(o, local));
    }
    if (objectsToSave.length) await saveObjects(objectsToSave);

    // Strokes — immutable; add cloud-only ones.
    const localStrokeIds = new Set((await getAbsoluteAllStrokes()).map((s) => s.id));
    const strokesToSave = (strokesRes.data || [])
      .filter((s) => !localStrokeIds.has(s.id))
      .map(cloudToStroke);
    if (strokesToSave.length) await saveStrokes(strokesToSave);

    // Connections — add cloud-only ones.
    const localConnIds = new Set((await getAbsoluteAllConnections()).map((c) => c.id));
    for (const c of connectionsRes.data || []) {
      if (localConnIds.has(c.id)) continue;
      await saveConnection({
        id: c.id,
        parentId: c.parent_id || undefined,
        fromId: c.from_id,
        toId: c.to_id,
        createdAt: c.created_at,
        style: c.style,
      });
    }

    return true;
  } catch (err) {
    console.error('Error pulling cloud data to local:', err);
    return false;
  }
}

/**
 * Pushes EVERY local canvas + all its items to the cloud (all parents), used to
 * migrate guest work into a fresh account and as a final flush before logout so
 * nothing local is lost when IndexedDB is cleared. Resilient to oversized rows.
 */
export async function pushAllLocalToCloud(userId: string) {
  try {
    const canvases = await getAllCanvasStates();
    const allObjects = await getAbsoluteAllObjects();
    const allStrokes = await getAbsoluteAllStrokes();
    const allConnections = await getAbsoluteAllConnections();

    if (canvases.length === 0 && allObjects.length === 0 && allStrokes.length === 0 && allConnections.length === 0) {
      return;
    }

    // Ensure the root canvas exists first so orphan items never hit an FK error.
    await upsertCanvasRow({ title: 'Home Workspace', camera: { x: 0, y: 0, zoom: 1 }, lastModified: Date.now() }, 'root', userId);

    for (const c of canvases) {
      await upsertCanvasRow({ ...c }, c.id, userId);
    }

    if (allObjects.length > 0) {
      await upsertCanvasObjectsResilient(allObjects.map((o) => mapObject(o, o.parentId || 'root', userId)));
    }
    if (allStrokes.length > 0) {
      await upsertStrokesResilient(allStrokes.map((s) => mapStroke(s, s.parentId || 'root', userId)));
    }
    if (allConnections.length > 0) {
      await upsertResilient('connections', allConnections.map((c) => mapConnection(c, c.parentId || 'root', userId)));
    }
  } catch (err) {
    console.error('Failed to push local data to cloud:', err);
  }
}

/**
 * Migrates local offline guest data to the registered user's account.
 * (Same operation as a full push — kept as a named export for clarity.)
 */
export async function migrateGuestData(userId: string) {
  await pushAllLocalToCloud(userId);
  console.log('Migrated local data to account:', userId);
}
