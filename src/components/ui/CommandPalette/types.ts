export type PaletteCategory =
  | 'Selection'
  | 'Create'
  | 'Knowledge'
  | 'Tools'
  | 'Workspace'
  | 'Themes'
  | 'Blocks'
  | 'Boards';

export interface PaletteCommand {
  id: string;
  label: string;
  subtitle?: string;
  category: PaletteCategory;
  keywords: string;
  shortcut?: string;
  swatch?: [string, string];
  badge?: string;
  action: () => void;
}
