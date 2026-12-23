import { z } from 'zod';

import { describeConfig, getService, normalizeConfig } from './services';
import type { StudioConfig } from './types';

/** A design is just the service and its choices as a query string, so the saved copy and the share link are the same thing. */
export interface SavedDesign {
  service: string;
  query: string;
}

const schema = z.array(z.object({ service: z.string(), query: z.string() }));

export function toQuery(config: StudioConfig) {
  return new URLSearchParams(config).toString();
}

export const designPath = (design: SavedDesign) => `/services/${design.service}?${design.query}`;

export function parseStoredDesigns(raw: string | null): SavedDesign[] {
  try {
    const result = schema.safeParse(JSON.parse(raw ?? '[]'));
    return result.success ? result.data.filter((design) => getService(design.service)) : [];
  } catch {
    return [];
  }
}

export function summarizeDesign(design: SavedDesign) {
  const service = getService(design.service);

  if (!service) {
    return null;
  }

  const config = normalizeConfig(service, Object.fromEntries(new URLSearchParams(design.query)));
  return { service, choices: describeConfig(service, config), measures: service.measure?.(config) ?? [] };
}
