import { lazy } from 'react';
import type { ComponentType } from 'react';

import type { SceneId, StudioConfig } from '../data/types';

/** The 3D engine is large, so each scene downloads only when a visitor opens that service. */
export const scenes: Record<SceneId, ComponentType<{ config: StudioConfig }>> = {
  'wall-panelling': lazy(() => import('./wall-panelling')),
  'modular-kitchen': lazy(() => import('./kitchen')),
  'false-ceiling': lazy(() => import('./ceiling')),
  wardrobes: lazy(() => import('./wardrobe')),
  'interior-design': lazy(() => import('./interior')),
  'home-decor': lazy(() => import('./decor')),
  gifting: lazy(() => import('./gifting')),
};
