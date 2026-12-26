/** Woods and stones drawn ahead of time by scripts/bake-textures.mjs, so visitors download a picture instead of computing it. */
const urls = import.meta.glob<string>('./baked/*.webp', { eager: true, query: '?url', import: 'default' });

export function bakedUrl(name: string) {
  const url = urls[`./baked/${name}.webp`];
  if (!url) {
    throw new Error(`No baked texture called "${name}". Run npm run textures.`);
  }
  return url;
}

const images = new Map<string, HTMLImageElement>();
const loading = new Map<string, Promise<void>>();

/** The picture if it has arrived, otherwise null. */
export const bakedImage = (id: string) => images.get(id) ?? null;

/** Resolves when every picture asked for so far has arrived or failed. */
export const bakedSettled = () => Promise.all(loading.values());

export function loadBaked(id: string) {
  let promise = loading.get(id);

  if (!promise) {
    const image = new Image();
    image.src = bakedUrl(id);
    promise = image.decode().then(
      () => {
        images.set(id, image);
      },
      () => {
        // Forget the failure so the next use tries again. Until then the surface keeps its plain colour.
        loading.delete(id);
      },
    );
    loading.set(id, promise);
  }

  return promise;
}
