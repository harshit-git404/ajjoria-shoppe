import { getService, normalizeConfig } from '@/features/studio/data/services';
import type { StudioConfig, StudioService } from '@/features/studio/data/types';

import type { Quad } from './lib/perspective';
import type { Touch } from './lib/wall-mask';

export interface Sample {
  image: () => Promise<{ default: string }>;
  quad: Quad;
  touches: Touch[];
}

/** What differs between trying a design on a wall and on a ceiling. Everything else is shared. */
export interface Surface {
  id: 'wall' | 'ceiling';
  path: string;
  /** The studio service with only the choices that make sense on a photo. */
  service: StudioService;
  full: StudioService;
  /** Choices a ready-made look changes. */
  lookKeys: string[];
  start: StudioConfig;
  firstQuad: Quad;
  sample: Sample;
  copy: { page: string; title: string; intro: string; tips: string[]; picture: string; pictureAlt: string; mark: string; show: string; sizes: string; unsure: string; fix: string; file: string };
}

const panelling = getService('wall-panelling')!;
const falseCeiling = getService('false-ceiling')!;

function pick(service: StudioService, ids: string[]): StudioService {
  return { ...service, groups: service.groups.filter((group) => ids.includes(group.id)) };
}

const wallService = pick(panelling, ['profile', 'material', 'finish', 'light']);

export const wallSurface: Surface = {
  id: 'wall',
  path: '/your-wall',
  service: {
    ...wallService,
    groups: wallService.groups.map((group) => (group.id === 'light' ? { ...group, options: (config: StudioConfig) => group.options(config).filter((option) => option.id !== 'lines') } : group)),
  },
  full: panelling,
  lookKeys: ['profile', 'material', 'finish', 'light'],
  start: normalizeConfig(panelling, { ...panelling.looks[0].config, coverage: 'full', light: 'none', mood: 'day' }),
  firstQuad: [{ x: 0.12, y: 0.12 }, { x: 0.88, y: 0.12 }, { x: 0.88, y: 0.72 }, { x: 0.12, y: 0.72 }],
  sample: {
    image: () => import('./assets/sample-wall.webp?inline'),
    quad: [{ x: 0.173, y: 0.132 }, { x: 0.924, y: 0.044 }, { x: 0.912, y: 0.895 }, { x: 0.181, y: 0.791 }],
    // The top book is cream on a cream wall, so it needs one brush stroke to stay.
    touches: [{ kind: 'stroke', points: [{ x: 0.3, y: 0.666 }, { x: 0.339, y: 0.667 }], radius: 0.0055, cover: false }],
  },
  copy: {
    page: 'See it on your wall',
    title: 'See it on your own wall.',
    intro: 'Take a photo of your room, mark the wall, and try real panel designs on it. Your sofa stays in front and your light stays the same.',
    tips: ['Stand back so the whole wall fits', 'Hold the phone level', 'Daylight works best'],
    picture: 'your-wall',
    pictureAlt: 'A plain painted wall on the left, and the same wall with fluted walnut panels on the right',
    mark: 'Drag the four gold dots to the corners of the area you want covered. If a corner is hidden or outside the photo, put the dot where it would be.',
    show: 'Show my new wall',
    sizes: 'Set the height and we estimate the width from your photo. Correct it if you have measured.',
    unsure: 'We couldn’t tell this wall from the furniture.',
    fix: 'Gold areas stay in front of the panels. Tap one to cover it, or paint over an edge to correct it.',
    file: 'my-wall-ajjoria.jpg',
  },
};

export const ceilingSurface: Surface = {
  id: 'ceiling',
  path: '/your-ceiling',
  service: pick(falseCeiling, ['design', 'material', 'accent', 'glow', 'fixture', 'spots', 'mood']),
  full: falseCeiling,
  lookKeys: ['design', 'material', 'accent', 'glow', 'spots'],
  start: normalizeConfig(falseCeiling, { ...falseCeiling.looks[0].config, fixture: 'none', mood: 'day' }),
  firstQuad: [{ x: 0.02, y: 0.02 }, { x: 0.98, y: 0.02 }, { x: 0.74, y: 0.3 }, { x: 0.26, y: 0.3 }],
  sample: {
    image: () => import('./assets/sample-ceiling.webp?inline'),
    quad: [{ x: 0, y: 0.188 }, { x: 1, y: 0.166 }, { x: 0.9113, y: 0.284 }, { x: 0.1467, y: 0.325 }],
    touches: [],
  },
  copy: {
    page: 'See it on your ceiling',
    title: 'See it on your own ceiling.',
    intro: 'Take a photo of your room, mark the ceiling, and try trays, coffers and rafters on it. Then switch to evening to see the hidden light.',
    tips: ['Stand with your back to one wall and face the other', 'Tilt up until half the photo is ceiling', 'Get both far corners of the ceiling in'],
    picture: 'your-ceiling',
    pictureAlt: 'A plain flat ceiling on the left, and the same ceiling with a glowing tray design on the right',
    mark: 'Put the two lower dots on the far corners of the ceiling. Put the two upper dots anywhere along the lines where the ceiling meets the side walls.',
    show: 'Show my new ceiling',
    sizes: 'Set the room width and we estimate the rest from your photo. Correct it if you have measured.',
    unsure: 'We couldn’t tell this ceiling from the things hanging on it.',
    fix: 'Gold areas stay in front of the new ceiling. Tap one to cover it, or paint over an edge to correct it.',
    file: 'my-ceiling-ajjoria.jpg',
  },
};
