import type { Point, Quad } from './perspective';

/**
 * Works out, from colour alone, which parts of a photo are bare wall and which are furniture standing in front.
 * Everything runs in the visitor's browser. The photo is never uploaded.
 */
export interface PhotoAnalysis {
  width: number;
  height: number;
  /** 1 where the pixel is wall, 0 where something stands in front of it. */
  wall: Uint8Array;
  /** 1 for every pixel inside the marked surface. */
  inside: Uint8Array;
  /** True when the wall was too patterned to separate, so everything inside the corners counts as wall. */
  unsure: boolean;
  /** Which side the daylight comes from: -1 left, 1 right. */
  lightSide: number;
}

const WORK_SIZE = 720;

export interface Pixels {
  width: number;
  height: number;
  rgb: Uint8ClampedArray;
  lab: Float32Array;
}

export function readPixels(photo: HTMLCanvasElement): Pixels {
  const scale = Math.min(1, WORK_SIZE / Math.max(photo.width, photo.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(photo.width * scale);
  canvas.height = Math.round(photo.height * scale);
  const context = canvas.getContext('2d', { willReadFrequently: true })!;
  context.imageSmoothingQuality = 'high';
  context.drawImage(photo, 0, 0, canvas.width, canvas.height);
  const { width, height } = canvas;
  const rgb = context.getImageData(0, 0, width, height).data;

  // Lab colour separates brightness from hue, so a shadow on a wall still reads as the same wall.
  const lab = new Float32Array(width * height * 3);
  const linear = Float32Array.from({ length: 256 }, (_, value) => (value / 255 <= 0.04045 ? value / 255 / 12.92 : ((value / 255 + 0.055) / 1.055) ** 2.4));
  const curve = (value: number) => (value > 0.008856 ? Math.cbrt(value) : 7.787 * value + 16 / 116);
  for (let index = 0; index < width * height; index += 1) {
    const [r, g, b] = [linear[rgb[index * 4]], linear[rgb[index * 4 + 1]], linear[rgb[index * 4 + 2]]];
    const x = curve((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.9505);
    const y = curve(0.2126 * r + 0.7152 * g + 0.0722 * b);
    const z = curve((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.089);
    lab[index * 3] = 116 * y - 16;
    lab[index * 3 + 1] = 500 * (x - y);
    lab[index * 3 + 2] = 200 * (y - z);
  }
  return { width, height, rgb, lab };
}

export function insideQuad(quad: Quad, x: number, y: number) {
  return quad.every((corner, index) => {
    const next = quad[(index + 1) % 4];
    return (next.x - corner.x) * (y - corner.y) - (next.y - corner.y) * (x - corner.x) >= 0;
  });
}

/**
 * `hangs`: the new design hangs in front of what is around it, like a ceiling with a chandelier.
 * Then everything outside the corners may be covered too, except objects that reach in from the marked area.
 */
export function analyseWall({ height, lab, width }: Pixels, quad: Quad, hangs = false): PhotoAnalysis {
  const count = width * height;
  const inside = new Uint8Array(count);
  const bins = new Map<number, number>();
  const top = Math.max(0, Math.min(quad[0].y, quad[1].y));
  const bottom = Math.min(1, Math.max(quad[2].y, quad[3].y));
  let area = 0;

  // The wall is the most common colour in the upper part of the marked area, where furniture rarely reaches.
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (!insideQuad(quad, (x + 0.5) / width, (y + 0.5) / height)) continue;
      const index = y * width + x;
      inside[index] = 1;
      area += 1;
      if (y / height < top + (bottom - top) * 0.62) {
        const key = Math.round(lab[index * 3] / 7) * 1e4 + Math.round(lab[index * 3 + 1] / 4 + 40) * 100 + Math.round(lab[index * 3 + 2] / 4 + 40);
        bins.set(key, (bins.get(key) ?? 0) + 1);
      }
    }
  }

  let best = 0;
  let mode = 0;
  bins.forEach((size, key) => {
    if (size > best) [best, mode] = [size, key];
  });
  const reference = [Math.floor(mode / 1e4) * 7, (Math.floor((mode % 1e4) / 100) - 40) * 4, ((mode % 100) - 40) * 4];
  const wall = new Uint8Array(count);
  const outline = findOutlines(lab, width, height);
  const distance = (index: number, l: number, a: number, b: number) => Math.hypot((lab[index * 3] - l) * 0.7, lab[index * 3 + 1] - a, lab[index * 3 + 2] - b);

  // Fill the wall like water: it spreads through gentle shading but can't cross the outline of an object.
  for (let index = 0; index < count; index += 1) {
    const light = lab[index * 3] - reference[0];
    const hue = Math.hypot(lab[index * 3 + 1] - reference[1], lab[index * 3 + 2] - reference[2]);
    wall[index] = inside[index] && !outline[index] && hue < 14 && light > -45 && light < 26 ? 1 : 0;
  }
  // A white vase can match a cream wall, but its outline makes it a small island. Only large areas are wall.
  const seen = new Uint8Array(count);
  for (let start = 0; start < count; start += 1) {
    if (!wall[start] || seen[start]) continue;
    const region = regionAt(wall, width, height, start, seen);
    const matching = region.reduce((sum, index) => sum + (distance(index, reference[0], reference[1], reference[2]) < 12 ? 1 : 0), 0);
    if (region.length < area * 0.025 || matching < region.length * 0.2) for (const index of region) wall[index] = 0;
  }
  // The barrier is a few pixels thick. Take back the pixels on the wall's side of it.
  for (let round = 0; round < 5; round += 1) {
    const grown: number[] = [];
    for (let index = 0; index < count; index += 1) {
      if (wall[index] || !inside[index]) continue;
      const x = index % width;
      const near = [x > 0 ? index - 1 : -1, x < width - 1 ? index + 1 : -1, index - width, index + width].find((next) => next >= 0 && next < count && wall[next]);
      if (near !== undefined && distance(index, lab[near * 3], lab[near * 3 + 1], lab[near * 3 + 2]) < 2.6) grown.push(index);
    }
    for (const index of grown) wall[index] = 1;
  }

  let covered = 0;
  for (let index = 0; index < count; index += 1) covered += inside[index] & wall[index];
  const unsure = covered < area * 0.3;

  if (unsure) {
    wall.set(inside);
  } else {
    fillSpecks(wall, width, height, Math.round(count * 0.0009));
    trimBorder(wall, width, height, quad);
  }

  const lightSide = brighterSide(lab, wall, inside, width);
  if (hangs) openOutside(wall, inside, lab, width, height);
  return { width, height, wall, inside, unsure, lightSide };
}

/** A fan can overlap both the ceiling and the wall behind it. Follow its colour out of the marked area so it stays whole. */
function openOutside(wall: Uint8Array, inside: Uint8Array, lab: Float32Array, width: number, height: number) {
  const queue: { index: number; from: number }[] = [];
  const kept = new Uint8Array(wall.length);
  for (let index = 0; index < wall.length; index += 1) {
    if (inside[index] && !wall[index]) queue.push({ index, from: index });
  }
  for (let head = 0; head < queue.length; head += 1) {
    const { from, index } = queue[head];
    const x = index % width;
    for (const next of [x > 0 ? index - 1 : -1, x < width - 1 ? index + 1 : -1, index - width, index + width]) {
      if (next < 0 || next >= width * height || inside[next] || kept[next]) continue;
      const gap = Math.hypot(lab[next * 3] - lab[from * 3], lab[next * 3 + 1] - lab[from * 3 + 1], lab[next * 3 + 2] - lab[from * 3 + 2]);
      if (gap < 12) {
        kept[next] = 1;
        queue.push({ index: next, from });
      }
    }
  }
  for (let index = 0; index < wall.length; index += 1) if (!inside[index]) wall[index] = kept[index] ? 0 : 1;
}

/** Where colour changes sharply within a few pixels. Shadows on a wall change slowly, objects don't. */
function findOutlines(lab: Float32Array, width: number, height: number) {
  const outline = new Uint8Array(width * height);
  const reach = 2;
  const change = (from: number, to: number) => Math.hypot((lab[from * 3] - lab[to * 3]) * 0.7, lab[from * 3 + 1] - lab[to * 3 + 1], lab[from * 3 + 2] - lab[to * 3 + 2]);
  for (let y = reach; y < height - reach; y += 1) {
    for (let x = reach; x < width - reach; x += 1) {
      const index = y * width + x;
      if (Math.max(change(index - reach, index + reach), change(index - reach * width, index + reach * width)) > 4.5) outline[index] = 1;
    }
  }
  return outline;
}

/** Marks and small scratches on the wall are not furniture. Fill any gap smaller than `limit` pixels, both ways. */
function fillSpecks(wall: Uint8Array, width: number, height: number, limit: number) {
  const seen = new Uint8Array(wall.length);
  for (let start = 0; start < wall.length; start += 1) {
    if (seen[start]) continue;
    const region = regionAt(wall, width, height, start, seen);
    if (region.length < limit) for (const index of region) wall[index] = wall[index] ? 0 : 1;
  }
}

function regionAt(wall: Uint8Array, width: number, height: number, start: number, seen = new Uint8Array(wall.length)) {
  const kind = wall[start];
  const region = [start];
  seen[start] = 1;
  for (let head = 0; head < region.length; head += 1) {
    const index = region[head];
    const x = index % width;
    for (const next of [x > 0 ? index - 1 : -1, x < width - 1 ? index + 1 : -1, index - width, index + width]) {
      if (next >= 0 && next < width * height && !seen[next] && wall[next] === kind) {
        seen[next] = 1;
        region.push(next);
      }
    }
  }
  return region;
}

/** Corners placed by hand catch slivers of ceiling and skirting. Along the border, copy what is just inside it. */
function trimBorder(wall: Uint8Array, width: number, height: number, quad: Quad) {
  const [band, depth] = [6, 10];
  const source = wall.slice();
  quad.forEach((corner, side) => {
    const next = quad[(side + 1) % 4];
    const [ax, ay] = [corner.x * width, corner.y * height];
    const [dx, dy] = [next.x * width - ax, next.y * height - ay];
    const length = Math.hypot(dx, dy);
    for (let along = 0; along <= length; along += 0.5) {
      const at = (inward: number) => {
        const x = Math.round(ax + (dx * along - dy * inward) / length);
        const y = Math.round(ay + (dy * along + dx * inward) / length);
        return x >= 0 && y >= 0 && x < width && y < height ? y * width + x : -1;
      };
      const inner = at(depth);
      if (inner < 0 || !source[inner]) continue;
      for (let inward = 0; inward <= band; inward += 0.5) if (at(inward) >= 0) wall[at(inward)] = 1;
    }
  });
}

function brighterSide(lab: Float32Array, wall: Uint8Array, inside: Uint8Array, width: number) {
  let [sum, sumX, sumL, sumXL] = [0, 0, 0, 0];
  for (let index = 0; index < wall.length; index += 7) {
    if (wall[index] && inside[index]) {
      const x = (index % width) / width;
      sum += 1;
      sumX += x;
      sumL += lab[index * 3];
      sumXL += x * lab[index * 3];
    }
  }
  return sumXL * sum - sumX * sumL >= 0 ? 1 : -1;
}

/** Fixes a mistake by hand. A tap flips the whole object under the finger, a stroke paints. */
export type Touch = { kind: 'tap'; at: Point; cover: boolean } | { kind: 'stroke'; points: Point[]; radius: number; cover: boolean };

export function applyTouches(base: PhotoAnalysis, touches: Touch[]): Uint8Array {
  const { height, width } = base;
  const wall = base.wall.slice();
  const dot = (cx: number, cy: number, radius: number, value: number) => {
    for (let y = Math.max(0, Math.floor(cy - radius)); y <= Math.min(height - 1, cy + radius); y += 1) {
      for (let x = Math.max(0, Math.floor(cx - radius)); x <= Math.min(width - 1, cx + radius); x += 1) {
        if ((x - cx) ** 2 + (y - cy) ** 2 <= radius * radius) wall[y * width + x] = value;
      }
    }
  };

  for (const touch of touches) {
    const value = touch.cover ? 1 : 0;
    if (touch.kind === 'tap') {
      const x = Math.min(width - 1, Math.floor(touch.at.x * width));
      const y = Math.min(height - 1, Math.floor(touch.at.y * height));
      if (touch.cover && !wall[y * width + x]) {
        for (const index of regionAt(wall, width, height, y * width + x)) wall[index] = 1;
      } else {
        dot(x, y, Math.max(width, height) * 0.018, value);
      }
      continue;
    }
    const radius = touch.radius * Math.max(width, height);
    touch.points.forEach((point, index) => {
      const from = touch.points[Math.max(0, index - 1)];
      const steps = Math.max(1, Math.ceil(Math.hypot((point.x - from.x) * width, (point.y - from.y) * height) / (radius * 0.5)));
      for (let step = 1; step <= steps; step += 1) {
        dot((from.x + ((point.x - from.x) * step) / steps) * width, (from.y + ((point.y - from.y) * step) / steps) * height, radius, value);
      }
    });
  }
  return wall;
}
