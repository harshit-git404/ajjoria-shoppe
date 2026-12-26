import { bakedUrl } from '../materials/baked';
import { getFinish } from '../materials/finishes';

/** Swatches are baked by the same drawing code as the 3D materials, so the chip always matches the wall. */
export function swatchBackground(id: string) {
  const finish = getFinish(id);

  if (finish.metalness) {
    return `linear-gradient(135deg, color-mix(in srgb, ${finish.color} 65%, white), ${finish.color} 45%, color-mix(in srgb, ${finish.color} 72%, black))`;
  }

  if (finish.pattern.type === 'plain') {
    return finish.color;
  }

  return `url(${bakedUrl(`${id}-swatch`)}) center / cover`;
}
