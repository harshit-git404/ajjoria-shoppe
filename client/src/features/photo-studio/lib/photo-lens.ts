/**
 * Reads one number from a JPEG's hidden notes (EXIF): the lens, as its 35mm film equivalent.
 * An ultra-wide phone lens is about 13, the normal one about 26. Returns null when the photo doesn't say.
 */
export async function readLens(file: Blob): Promise<number | null> {
  try {
    const view = new DataView(await file.slice(0, 256 * 1024).arrayBuffer());
    if (view.getUint16(0) !== 0xffd8) return null;

    let offset = 2;
    while (view.getUint16(offset) !== 0xffe1 || view.getUint32(offset + 4) !== 0x45786966) {
      if (view.getUint8(offset) !== 0xff || view.getUint16(offset) === 0xffda) return null;
      offset += 2 + view.getUint16(offset + 2);
    }

    const start = offset + 10;
    const little = view.getUint16(start) === 0x4949;
    // The notes are lists of numbered entries, 12 bytes each.
    const find = (list: number, tag: number) => {
      const count = view.getUint16(list, little);
      for (let entry = list + 2; entry < list + 2 + count * 12; entry += 12) {
        if (view.getUint16(entry, little) === tag) return entry + 8;
      }
      return null;
    };
    const details = find(start + view.getUint32(start + 4, little), 0x8769);
    const value = details === null ? null : find(start + view.getUint32(details, little), 0xa405);
    const lens = value === null ? 0 : view.getUint16(value, little);
    return lens >= 9 && lens <= 120 ? lens : null;
  } catch {
    // Reading past the end of a cut-off file throws. The lens is a bonus, never a reason to refuse a photo.
    return null;
  }
}
