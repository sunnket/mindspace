export type SignatureSceneId =
  | 'amour'
  | 'crescent'
  | 'deco'
  | 'rosa'
  | 'crane'
  | 'saturn';

export type CardPatternId =
  | 'none'
  | SignatureSceneId
  | 'dusk'
  | 'vinyl'
  | 'botanical'
  | 'notes'
  | 'pines'
  | 'coast'
  | 'cinema'
  | 'nocturne'
  | 'monarch';

export type CardTintId =
  | 'theme'
  | 'coral'
  | 'peach'
  | 'sand'
  | 'mint'
  | 'sage'
  | 'fog'
  | 'storm'
  | 'dusk_plum'
  | 'blossom'
  | 'clay'
  | 'chalk';

export interface CardPatternMeta {
  id: CardPatternId;
  label: string;
}

export interface CardTintMeta {
  id: CardTintId;
  label: string;
  /** Google Keep dark-mode velvety matte surface hex */
  darkHex: string;
  /** Google Keep light-mode soft editorial pastel surface hex */
  lightHex: string;
}

export interface ResolvedCardStyle {
  pattern: CardPatternId;
  tint: CardTintId;
}

export const CARD_PATTERNS: CardPatternMeta[] = [
  { id: 'none', label: 'No background' },
  { id: 'amour', label: 'Amour' },
  { id: 'dusk', label: 'Twilight Hills' },
  { id: 'crescent', label: 'Crescent' },
  { id: 'vinyl', label: 'Vinyl & Arch' },
  { id: 'deco', label: 'Art Deco' },
  { id: 'botanical', label: 'Botanical' },
  { id: 'rosa', label: 'Rosa' },
  { id: 'notes', label: 'Atelier' },
  { id: 'crane', label: 'Origami' },
  { id: 'pines', label: 'Pine Horizon' },
  { id: 'coast', label: 'Coastal' },
  { id: 'saturn', label: 'Saturn' },
  { id: 'cinema', label: 'Cinema' },
  { id: 'nocturne', label: 'Nocturne' },
  { id: 'monarch', label: 'Monarch' },
];

export const CARD_TINTS: CardTintMeta[] = [
  { id: 'theme', label: 'Default', darkHex: '', lightHex: '' },
  { id: 'coral', label: 'Coral', darkHex: '#77172E', lightHex: '#FAAFA8' },
  { id: 'peach', label: 'Peach', darkHex: '#692B17', lightHex: '#F39F76' },
  { id: 'sand', label: 'Sand', darkHex: '#7C4A03', lightHex: '#FFF8B8' },
  { id: 'mint', label: 'Mint', darkHex: '#264D3B', lightHex: '#E2F6D3' },
  { id: 'sage', label: 'Sage', darkHex: '#0C625D', lightHex: '#B4DDD3' },
  { id: 'fog', label: 'Fog', darkHex: '#256377', lightHex: '#D4E4ED' },
  { id: 'storm', label: 'Storm', darkHex: '#284255', lightHex: '#AECCDC' },
  { id: 'dusk_plum', label: 'Dusk', darkHex: '#472E5B', lightHex: '#D3BFDB' },
  { id: 'blossom', label: 'Blossom', darkHex: '#6C394F', lightHex: '#F6E2DD' },
  { id: 'clay', label: 'Clay', darkHex: '#4B443A', lightHex: '#E9E3D4' },
  { id: 'chalk', label: 'Chalk', darkHex: '#232427', lightHex: '#EFEFF1' },
];

const VALID_PATTERNS = new Set<CardPatternId>(CARD_PATTERNS.map((p) => p.id));
const VALID_TINTS = new Set<CardTintId>(CARD_TINTS.map((t) => t.id));

const LEGACY_PATTERN_MAP: Record<string, CardPatternId> = {
  flora: 'botanical',
  atelier: 'notes',
  celestial: 'dusk',
  topo: 'pines',
  waves: 'coast',
  cherish: 'amour',
  joy: 'none',
};

const LEGACY_TINT_MAP: Record<string, CardTintId> = {
  amber: 'peach',
  rose: 'coral',
  gold: 'sand',
  ocean: 'fog',
  lilac: 'dusk_plum',
  '#fff8dc': 'sand',
  '#ffe4e6': 'coral',
  '#e0f2fe': 'fog',
  '#dcfce7': 'mint',
  '#faf6f1': 'theme',
};

export function normalizePatternId(value: unknown): CardPatternId {
  if (typeof value !== 'string') return 'none';
  if (VALID_PATTERNS.has(value as CardPatternId)) return value as CardPatternId;
  return LEGACY_PATTERN_MAP[value] ?? 'none';
}

export function normalizeTintId(value: unknown): CardTintId {
  if (typeof value !== 'string') return 'theme';
  if (VALID_TINTS.has(value as CardTintId)) return value as CardTintId;
  return LEGACY_TINT_MAP[value.toLowerCase()] ?? 'theme';
}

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

export function encodeCardStyle(style: ResolvedCardStyle): string {
  return `${style.tint}::${style.pattern}`;
}

export function decodeCardStyle(rawThemeColor?: string, _boardTitle?: string): ResolvedCardStyle {
  void _boardTitle;
  const raw = (rawThemeColor || '').trim();
  if (raw.includes('::')) {
    const [rawTint, rawPattern] = raw.split('::');
    return {
      tint: normalizeTintId(rawTint),
      pattern: normalizePatternId(rawPattern),
    };
  }
  return {
    tint: normalizeTintId(raw),
    pattern: 'none',
  };
}
