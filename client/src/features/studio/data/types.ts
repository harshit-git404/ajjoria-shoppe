export type StudioConfig = Record<string, string>;

export interface StudioOption {
  id: string;
  label: string;
  /** Plain-language reason to pick it (or not). */
  note?: string;
  /** Finish id used to draw the swatch. */
  swatch?: string;
}

export interface OptionGroup {
  id: string;
  label: string;
  /** swatch: material and colour chips. card: text with a note. pill: short choices. size: slider in feet. */
  kind: 'swatch' | 'card' | 'pill' | 'size';
  /** Some choices depend on others, e.g. veneer only comes in wood finishes. */
  options: (config: StudioConfig) => StudioOption[];
  hidden?: (config: StudioConfig) => boolean;
}

export interface Look {
  id: string;
  name: string;
  config: StudioConfig;
}

export interface MaterialFact {
  name: string;
  bestFor: string;
  care: string;
  watchOut: string;
}

export type SceneId = 'wall-panelling' | 'modular-kitchen' | 'false-ceiling' | 'wardrobes' | 'interior-design' | 'home-decor' | 'gifting';

export interface StudioService {
  slug: SceneId;
  name: string;
  short: string;
  headline: string;
  intro: string;
  groups: OptionGroup[];
  looks: Look[];
  /** The numbers a fabricator needs first, worked out from the chosen sizes. */
  measure?: (config: StudioConfig) => { label: string; value: string }[];
  /** Advice that depends on the current choices. */
  advice?: (config: StudioConfig) => string | null;
  materials: { title: string; rows: MaterialFact[] };
  includes: string[];
}
