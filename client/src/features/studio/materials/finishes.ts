export type FinishFamily = 'wood' | 'stone' | 'colour' | 'metal';

type Pattern =
  | { type: 'plain' }
  | { type: 'wood'; dark: string; rings: number; contrast: number }
  | { type: 'marble'; vein: string; accent?: string; density: number; strength: number }
  | { type: 'travertine'; dark: string }
  | { type: 'mineral'; dark: string }
  | { type: 'terrazzo'; chips: string[] };

export interface Finish {
  id: string;
  label: string;
  family: FinishFamily;
  /** Main colour, also used for the swatch while the texture is being drawn. */
  color: string;
  pattern: Pattern;
  roughness: number;
  metalness?: number;
  /** Real-world size of one texture tile, in metres. */
  tile: [number, number];
}

const wood = (id: string, label: string, color: string, dark: string, rings = 7, contrast = 0.8): Finish => ({
  id,
  label,
  family: 'wood',
  color,
  pattern: { type: 'wood', dark, rings, contrast },
  roughness: 0.55,
  tile: [0.9, 2.4],
});

const colour = (id: string, label: string, color: string): Finish => ({
  id,
  label,
  family: 'colour',
  color,
  pattern: { type: 'plain' },
  roughness: 0.6,
  tile: [1, 1],
});

const metal = (id: string, label: string, color: string, roughness: number): Finish => ({
  id,
  label,
  family: 'metal',
  color,
  pattern: { type: 'plain' },
  roughness,
  metalness: 1,
  tile: [1, 1],
});

const list: Finish[] = [
  wood('oak', 'Natural oak', '#c9a57a', '#93693f'),
  wood('teak', 'Honey teak', '#a96f3c', '#6a3c18', 6),
  wood('walnut', 'Walnut', '#6f4a33', '#38210f', 6, 0.9),
  wood('smoked', 'Smoked oak', '#443b34', '#1f1a16', 8, 0.8),
  wood('ash', 'White ash', '#ddd0bc', '#b19c80', 7, 0.6),
  {
    id: 'statuario',
    label: 'Statuario white',
    family: 'stone',
    color: '#efedea',
    pattern: { type: 'marble', vein: '#8d8f93', accent: '#c7b08a', density: 3, strength: 0.85 },
    roughness: 0.16,
    tile: [2.4, 2.4],
  },
  {
    id: 'verde',
    label: 'Verde green',
    family: 'stone',
    color: '#1f3b31',
    pattern: { type: 'marble', vein: '#b8cbbb', accent: '#7fa890', density: 3, strength: 0.75 },
    roughness: 0.14,
    tile: [2.4, 2.4],
  },
  {
    id: 'nero',
    label: 'Nero black',
    family: 'stone',
    color: '#1a1a1b',
    pattern: { type: 'marble', vein: '#e8e4dc', accent: '#c2a474', density: 3, strength: 0.8 },
    roughness: 0.14,
    tile: [2.4, 2.4],
  },
  {
    id: 'travertine',
    label: 'Travertine',
    family: 'stone',
    color: '#d8c6aa',
    pattern: { type: 'travertine', dark: '#b7a081' },
    roughness: 0.42,
    tile: [1.8, 1.8],
  },
  {
    id: 'concrete',
    label: 'Soft concrete',
    family: 'stone',
    color: '#aaa69f',
    pattern: { type: 'mineral', dark: '#827e77' },
    roughness: 0.78,
    tile: [2, 2],
  },
  {
    id: 'terrazzo',
    label: 'Terrazzo',
    family: 'stone',
    color: '#e6e0d6',
    pattern: { type: 'terrazzo', chips: ['#b9a88f', '#7d8f83', '#c98f6c', '#5c5a57', '#f7f3ec'] },
    roughness: 0.3,
    tile: [1.2, 1.2],
  },
  colour('ivory', 'Ivory', '#eee7da'),
  colour('sand', 'Sand', '#d3c1a5'),
  colour('greige', 'Greige', '#aca193'),
  colour('sage', 'Sage', '#8e9c86'),
  colour('forest', 'Ajjoria forest', '#1f3a32'),
  colour('clay', 'Terracotta', '#a8593c'),
  colour('mustard', 'Mustard', '#b98a35'),
  colour('ink', 'Ink blue', '#24344b'),
  colour('charcoal', 'Charcoal', '#33332f'),
  metal('brass', 'Brushed brass', '#c39a56', 0.28),
  metal('black', 'Matte black', '#1c1b1a', 0.55),
  metal('steel', 'Satin steel', '#b9bbbd', 0.28),
];

const finishes = new Map(list.map((finish) => [finish.id, finish]));

export function getFinish(id: string): Finish {
  return finishes.get(id) ?? list[0];
}

export function finishesIn(...families: FinishFamily[]) {
  return list.filter((finish) => families.includes(finish.family));
}
