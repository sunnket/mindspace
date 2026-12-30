export type CardPatternId =
  | 'none'
  | 'monarch'
  | 'cherish'
  | 'joy'
  | 'atelier'
  | 'flora'
  | 'celestial'
  | 'topo'
  | 'waves';

export type CardTintId =
  | 'theme'
  | 'amber'
  | 'rose'
  | 'sage'
  | 'ocean'
  | 'lilac'
  | 'gold';

export interface CardPatternMeta {
  id: CardPatternId;
  label: string;
  subtitle: string;
}

export interface CardTintMeta {
  id: CardTintId;
  label: string;
  /** Hex accent used for strokes, glow, and swatch dot. Empty string = inherit active theme `--accent`. */
  hex: string;
  rgb: string;
}

export interface ResolvedCardStyle {
  pattern: CardPatternId;
  tint: CardTintId;
}

export const CARD_PATTERNS: CardPatternMeta[] = [
  { id: 'none', label: 'Clean', subtitle: 'Pure minimal card' },
  { id: 'monarch', label: 'Monarch', subtitle: 'Wing filigree & stars' },
  { id: 'cherish', label: 'Amor', subtitle: 'Fine-line sketch hearts' },
  { id: 'joy', label: 'Joy', subtitle: 'Monoline laughs & smiles' },
  { id: 'atelier', label: 'Atelier', subtitle: 'Studio ink doodles' },
  { id: 'flora', label: 'Botanical', subtitle: 'Minimal leaves & stems' },
  { id: 'celestial', label: 'Astral', subtitle: 'Orbits & constellations' },
  { id: 'topo', label: 'Silk Topo', subtitle: 'Organic contour lines' },
  { id: 'waves', label: 'Seigaiha', subtitle: 'Serene geometric arcs' },
];

export const CARD_TINTS: CardTintMeta[] = [
  { id: 'theme', label: 'Theme Accent', hex: '', rgb: '' },
  { id: 'amber', label: 'Copper', hex: '#D89A6E', rgb: '216, 154, 110' },
  { id: 'rose', label: 'Blush Rose', hex: '#E06C88', rgb: '224, 108, 136' },
  { id: 'sage', label: 'Sage Mint', hex: '#3FA67A', rgb: '63, 166, 122' },
  { id: 'ocean', label: 'Cobalt Sky', hex: '#5B8DEF', rgb: '91, 141, 239' },
  { id: 'lilac', label: 'Velvet Lilac', hex: '#9B7BEA', rgb: '155, 123, 234' },
  { id: 'gold', label: 'Warm Gold', hex: '#D4A24C', rgb: '212, 162, 76' },
];

const VALID_PATTERNS = new Set<CardPatternId>(CARD_PATTERNS.map((p) => p.id));
const VALID_TINTS = new Set<CardTintId>(CARD_TINTS.map((t) => t.id));

const LEGACY_COLOR_TO_TINT: Record<string, CardTintId> = {
  '#fff8dc': 'gold',
  '#ffe4e6': 'rose',
  '#e0f2fe': 'ocean',
  '#dcfce7': 'sage',
  '#faf6f1': 'theme',
};

export function isCardPatternId(value: unknown): value is CardPatternId {
  return typeof value === 'string' && VALID_PATTERNS.has(value as CardPatternId);
}

export function isCardTintId(value: unknown): value is CardTintId {
  return typeof value === 'string' && VALID_TINTS.has(value as CardTintId);
}

export function getCardTintMeta(id: CardTintId): CardTintMeta {
  return CARD_TINTS.find((t) => t.id === id) ?? CARD_TINTS[0];
}

export function getCardPatternMeta(id: CardPatternId): CardPatternMeta {
  return CARD_PATTERNS.find((p) => p.id === id) ?? CARD_PATTERNS[0];
}

/**
 * Packs `(tint, pattern)` into `CanvasState.themeColor` (`"tint::pattern"`),
 * allowing per-board card patterns and note tints to sync through the existing
 * `public.canvases.theme_color` column without any database migration.
 */
export function encodeCardStyle(style: ResolvedCardStyle): string {
  return `${style.tint}::${style.pattern}`;
}

export function decodeCardStyle(rawThemeColor?: string, boardTitle?: string): ResolvedCardStyle {
  const raw = (rawThemeColor || '').trim();
  if (raw.includes('::')) {
    const [rawTint, rawPattern] = raw.split('::');
    return {
      tint: isCardTintId(rawTint) ? rawTint : 'theme',
      pattern: isCardPatternId(rawPattern) ? rawPattern : 'none',
    };
  }

  const lower = raw.toLowerCase();
  const mappedTint = LEGACY_COLOR_TO_TINT[lower] ?? 'theme';
  const titleHint = (boardTitle || '').toLowerCase();
  const inferredPattern: CardPatternId = titleHint.includes('butterfl') ? 'monarch' : 'none';

  return {
    tint: mappedTint,
    pattern: inferredPattern,
  };
}
