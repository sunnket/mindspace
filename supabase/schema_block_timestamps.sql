-- ============================================================================
-- Mindspace — Block created & last edited timestamps (idempotent)
-- ----------------------------------------------------------------------------
-- Run this in the Supabase SQL editor after schema.sql. Safe to run repeatedly.
--
-- What it does:
--   1. Ensures `created_at` and `updated_at` exist on `public.canvas_objects`
--      with JS epoch-millisecond defaults (bigint, matching schema.sql).
--   2. Adds `edited_at` (bigint, nullable) to track genuine content/style edits
--      separately from moves, resizes, z-index changes, or auto-sizing.
--      Existing pre-migration rows stay NULL so the UI clearly falls back to
--      `Last updated` from `updated_at` until the next real edit.
--   3. Backfills any NULL `created_at` / `updated_at` values on existing rows.
--   4. Adds indexes for fast lookup/sorting by created_at and edited_at.
--   5. Installs a BEFORE INSERT OR UPDATE trigger that protects `created_at`
--      from being overwritten with NULL and stamps `edited_at` if a client
--      changes `content` without advancing `edited_at`.
--   6. Reloads PostgREST's schema cache so the app sees `edited_at` right away.
-- ============================================================================

alter table public.canvas_objects
  add column if not exists created_at bigint default (extract(epoch from now()) * 1000)::bigint;

alter table public.canvas_objects
  add column if not exists updated_at bigint default (extract(epoch from now()) * 1000)::bigint;

alter table public.canvas_objects
  add column if not exists edited_at bigint;

alter table public.canvas_objects
  alter column created_at set default (extract(epoch from now()) * 1000)::bigint;

alter table public.canvas_objects
  alter column updated_at set default (extract(epoch from now()) * 1000)::bigint;

update public.canvas_objects
set created_at = coalesce(updated_at, (extract(epoch from now()) * 1000)::bigint)
where created_at is null;

update public.canvas_objects
set updated_at = created_at
where updated_at is null;

create index if not exists canvas_objects_created_at_idx
  on public.canvas_objects (canvas_id, created_at desc);

create index if not exists canvas_objects_edited_at_idx
  on public.canvas_objects (canvas_id, edited_at desc)
  where edited_at is not null;

create or replace function public.enforce_canvas_object_timestamps()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  now_ms bigint := (extract(epoch from now()) * 1000)::bigint;
begin
  if tg_op = 'INSERT' then
    new.created_at := coalesce(new.created_at, now_ms);
    new.updated_at := coalesce(new.updated_at, new.created_at);
    return new;
  end if;

  -- Never lose or regress a block's original creation timestamp on update.
  new.created_at := coalesce(old.created_at, new.created_at, now_ms);
  new.updated_at := coalesce(new.updated_at, now_ms);

  -- Never regress an already-recorded edit timestamp.
  if old.edited_at is not null and new.edited_at is null then
    new.edited_at := old.edited_at;
  elsif old.edited_at is not null and new.edited_at is not null then
    new.edited_at := greatest(old.edited_at, new.edited_at);
  end if;

  -- Safety net for older clients or direct SQL edits changing content.
  if new.content is distinct from old.content
     and new.edited_at is not distinct from old.edited_at then
    new.edited_at := now_ms;
  end if;

  return new;
end;
$$;

drop trigger if exists canvas_objects_timestamps_trg on public.canvas_objects;

create trigger canvas_objects_timestamps_trg
before insert or update on public.canvas_objects
for each row
execute function public.enforce_canvas_object_timestamps();

notify pgrst, 'reload schema';
