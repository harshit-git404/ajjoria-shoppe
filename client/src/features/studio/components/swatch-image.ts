import { drawFinish } from '../materials/draw';
import { getFinish } from '../materials/finishes';

const cache = new Map<string, string>();

/** Swatches use the same drawing code as the 3D materials, so the chip always matches the wall. */
export function swatchBackground(id: string) {
  const finish = getFinish(id);

  if (finish.metalness) {
    return `linear-gradient(135deg, color-mix(in srgb, ${finish.color} 65%, white), ${finish.color} 45%, color-mix(in srgb, ${finish.color} 72%, black))`;
  }

  if (finish.pattern.type === 'plain') {
    return finish.color;
  }

  let image = cache.get(id);

  if (!image) {
    image = `url(${drawFinish(finish, 112).toDataURL('image/jpeg', 0.85)}) center / cover`;
    cache.set(id, image);
  }

  return image;
}
