const MAX_SIZE = 1600;

/** Reads a picture into a canvas small enough for any phone to handle. */
export async function loadPhoto(source: Blob | string) {
  const url = typeof source === 'string' ? source : URL.createObjectURL(source);
  try {
    const image = new Image();
    image.src = url;
    // Both ways turn sideways phone photos upright. The second works where a page may not show local files as images.
    const decoded = await image.decode().then(
      () => ({ image, width: image.naturalWidth, height: image.naturalHeight }),
      async (reason: unknown) => {
        if (typeof source === 'string') throw reason;
        const bitmap = await createImageBitmap(source);
        return { image: bitmap, width: bitmap.width, height: bitmap.height };
      },
    );
    const scale = Math.min(1, MAX_SIZE / Math.max(decoded.width, decoded.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(decoded.width * scale);
    canvas.height = Math.round(decoded.height * scale);
    const context = canvas.getContext('2d')!;
    context.imageSmoothingQuality = 'high';
    context.drawImage(decoded.image, 0, 0, canvas.width, canvas.height);
    return canvas;
  } finally {
    if (typeof source !== 'string') URL.revokeObjectURL(url);
  }
}
