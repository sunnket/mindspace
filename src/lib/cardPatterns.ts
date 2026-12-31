export type SignatureSceneId =
  | 'amour'
  | 'crescent'
  | 'deco'
  | 'rosa'
  | 'crane'
  | 'saturn';

export type AtelierNatureSceneId =
  | 'fuji'
  | 'sakura'
  | 'wave'
  | 'aurora'
  | 'koi'
  | 'torii'
  | 'bonsai'
  | 'desert'
  | 'lotus'
  | 'monstera';

export type AtelierClassicSceneId =
  | 'eclipse'
  | 'lighthouse'
  | 'sailboat'
  | 'compass'
  | 'constellation'
  | 'cathedral'
  | 'hourglass'
  | 'feather'
  | 'gramophone';

export type AtelierHarmonySceneId =
  | 'starfall'
  | 'starlight'
  | 'nebula'
  | 'tidal'
  | 'surf'
  | 'abyss'
  | 'symphony'
  | 'piano'
  | 'acoustic';

export type CardPatternId =
  | 'none'
  | SignatureSceneId
  | AtelierNatureSceneId
  | AtelierClassicSceneId
  | AtelierHarmonySceneId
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
  | 'crimson'
  | 'peach'
  | 'terracotta'
  | 'sand'
  | 'amber_glow'
  | 'olive'
  | 'mint'
  | 'emerald'
  | 'sage'
  | 'lagoon'
  | 'fog'
  | 'storm'
  | 'cobalt'
  | 'indigo'
  | 'dusk_plum'
  | 'velvet'
  | 'blossom'
  | 'mauve'
  | 'espresso'
  | 'bronze'
  | 'clay'
  | 'obsidian_slate'
  | 'chalk';

export interface CardPatternMeta {
  id: CardPatternId;
  label: string;
}

export interface CardTintMeta {
  id: CardTintId;
  label: string;
  /** Dark-mode velvety matte surface hex */
  darkHex: string;
  /** Light-mode soft editorial pastel surface hex */
  lightHex: string;
}

export interface ResolvedCardStyle {
  pattern: CardPatternId;
  tint: CardTintId;
}

export const CARD_PATTERNS: CardPatternMeta[] = [
  { id: 'none', label: 'No background' },
  { id: 'amour', label: 'Amour' },
  { id: 'starfall', label: 'Shooting Stars' },
  { id: 'starlight', label: 'Starry Night' },
  { id: 'nebula', label: 'Star Cluster' },
  { id: 'crescent', label: 'Crescent' },
  { id: 'eclipse', label: 'Solar Eclipse' },
  { id: 'saturn', label: 'Saturn' },
  { id: 'constellation', label: 'Astrolabe' },
  { id: 'wave', label: 'Great Wave' },
  { id: 'tidal', label: 'Ocean Swell' },
  { id: 'surf', label: 'Moonlit Tide' },
  { id: 'abyss', label: 'Ocean Currents' },
  { id: 'lighthouse', label: 'Lighthouse' },
  { id: 'sailboat', label: 'Regatta' },
  { id: 'coast', label: 'Coastal' },
  { id: 'symphony', label: 'Music Staff' },
  { id: 'piano', label: 'Grand Keys' },
  { id: 'acoustic', label: 'Acoustic Strings' },
  { id: 'vinyl', label: 'Vinyl & Arch' },
  { id: 'gramophone', label: 'Jazz Horn' },
  { id: 'fuji', label: 'Mt. Fuji' },
  { id: 'sakura', label: 'Sakura Branch' },
  { id: 'aurora', label: 'Northern Lights' },
  { id: 'koi', label: 'Koi Pond' },
  { id: 'torii', label: 'Floating Torii' },
  { id: 'bonsai', label: 'Zen Bonsai' },
  { id: 'lotus', label: 'Sacred Lotus' },
  { id: 'rosa', label: 'Rosa' },
  { id: 'monstera', label: 'Monstera' },
  { id: 'botanical', label: 'Botanical' },
  { id: 'desert', label: 'Sahara Dunes' },
  { id: 'pines', label: 'Pine Horizon' },
  { id: 'dusk', label: 'Twilight Hills' },
  { id: 'compass', label: 'Celestial Compass' },
  { id: 'deco', label: 'Art Deco' },
  { id: 'cathedral', label: 'Gothic Arch' },
  { id: 'hourglass', label: 'Hourglass' },
  { id: 'feather', label: 'Quill & Ink' },
  { id: 'crane', label: 'Origami' },
  { id: 'notes', label: 'Atelier' },
  { id: 'cinema', label: 'Cinema' },
  { id: 'nocturne', label: 'Nocturne' },
  { id: 'monarch', label: 'Monarch' },
];

export const CARD_TINTS: CardTintMeta[] = [
  { id: 'theme', label: 'Default', darkHex: '', lightHex: '' },
  { id: 'coral', label: 'Coral', darkHex: '#77172E', lightHex: '#FAAFA8' },
  { id: 'crimson', label: 'Bordeaux', darkHex: '#5C1322', lightHex: '#F7C6CE' },
  { id: 'peach', label: 'Peach', darkHex: '#692B17', lightHex: '#F39F76' },
  { id: 'terracotta', label: 'Terracotta', darkHex: '#5E2418', lightHex: '#F4C5B3' },
  { id: 'sand', label: 'Sand', darkHex: '#7C4A03', lightHex: '#FFF8B8' },
  { id: 'amber_glow', label: 'Honey Amber', darkHex: '#633B08', lightHex: '#FDE6A8' },
  { id: 'olive', label: 'Olive Grove', darkHex: '#3B4620', lightHex: '#E2E9C5' },
  { id: 'mint', label: 'Mint', darkHex: '#264D3B', lightHex: '#E2F6D3' },
  { id: 'emerald', label: 'Forest Emerald', darkHex: '#123F31', lightHex: '#C5EAD9' },
  { id: 'sage', label: 'Sage', darkHex: '#0C625D', lightHex: '#B4DDD3' },
  { id: 'lagoon', label: 'Teal Lagoon', darkHex: '#0F4C5C', lightHex: '#BFE5EC' },
  { id: 'fog', label: 'Fog', darkHex: '#256377', lightHex: '#D4E4ED' },
  { id: 'storm', label: 'Storm', darkHex: '#284255', lightHex: '#AECCDC' },
  { id: 'cobalt', label: 'Midnight Cobalt', darkHex: '#1B335F', lightHex: '#C6D7F5' },
  { id: 'indigo', label: 'Royal Indigo', darkHex: '#28265A', lightHex: '#D2D1F4' },
  { id: 'dusk_plum', label: 'Dusk', darkHex: '#472E5B', lightHex: '#D3BFDB' },
  { id: 'velvet', label: 'Mulberry', darkHex: '#521E45', lightHex: '#EDC6E2' },
  { id: 'blossom', label: 'Blossom', darkHex: '#6C394F', lightHex: '#F6E2DD' },
  { id: 'mauve', label: 'Dusty Rose', darkHex: '#583442', lightHex: '#EED4DC' },
  { id: 'espresso', label: 'Espresso', darkHex: '#38261E', lightHex: '#E6D6CC' },
  { id: 'bronze', label: 'Warm Bronze', darkHex: '#4A3825', lightHex: '#EAE0D0' },
  { id: 'clay', label: 'Clay', darkHex: '#4B443A', lightHex: '#E9E3D4' },
  { id: 'obsidian_slate', label: 'Obsidian Slate', darkHex: '#191D24', lightHex: '#E2E6EC' },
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
  chess: 'none',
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
