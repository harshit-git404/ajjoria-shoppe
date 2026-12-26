import type { Finish } from './finishes';

/**
 * Procedural textures: every wood and stone is computed from noise instead of loaded from a photo.
 * That means no licences and any colour we like. Woods and stones are slow to compute, so scripts/bake-textures.mjs saves
 * them as pictures and drawFinish never runs in a visitor's browser. All noise here is periodic
 * (it wraps at the edges), so a texture can repeat across a wall without visible seams.
 */

type Rgb = [number, number, number];

function toRgb(hex: string): Rgb {
  const value = parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function hash(x: number, y: number, seed: number) {
  let h = (x * 374761393 + y * 668265263 + seed * 1274126177) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

const wrap = (value: number, period: number) => ((value % period) + period) % period;

/** Smooth random value in 0..1. u and v run 0..1 across the tile; fx and fy are whole-number frequencies. */
function noise(u: number, v: number, fx: number, fy: number, seed: number) {
  const x = u * fx;
  const y = v * fy;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const tx = x - x0;
  const ty = y - y0;
  const sx = tx * tx * (3 - 2 * tx);
  const sy = ty * ty * (3 - 2 * ty);
  const left = wrap(x0, fx);
  const right = wrap(x0 + 1, fx);
  const top = wrap(y0, fy);
  const bottom = wrap(y0 + 1, fy);
  const a = hash(left, top, seed);
  const b = hash(right, top, seed);
  const c = hash(left, bottom, seed);
  const d = hash(right, bottom, seed);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

function layered(u: number, v: number, fx: number, fy: number, octaves: number, seed: number) {
  let total = 0;
  let amplitude = 0.5;
  let sum = 0;

  for (let octave = 0; octave < octaves; octave += 1) {
    total += noise(u, v, fx << octave, fy << octave, seed + octave) * amplitude;
    sum += amplitude;
    amplitude *= 0.5;
  }

  return total / sum;
}

function createCanvas(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function paint(width: number, height: number, shade: (u: number, v: number) => Rgb) {
  const canvas = createCanvas(width, height);
  const context = canvas.getContext('2d')!;
  const image = context.createImageData(width, height);

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const [r, g, b] = shade(x / width, y / height);
      const index = (y * width + x) * 4;
      image.data[index] = r;
      image.data[index + 1] = g;
      image.data[index + 2] = b;
      image.data[index + 3] = 255;
    }
  }

  context.putImageData(image, 0, 0);
  return canvas;
}

const mix = (a: Rgb, b: Rgb, amount: number): Rgb => [
  a[0] + (b[0] - a[0]) * amount,
  a[1] + (b[1] - a[1]) * amount,
  a[2] + (b[2] - a[2]) * amount,
];

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

function drawTerrazzo(finish: Finish, chips: string[], size: number) {
  const canvas = createCanvas(size, size);
  const context = canvas.getContext('2d')!;
  context.fillStyle = finish.color;
  context.fillRect(0, 0, size, size);

  for (let index = 0; index < 900; index += 1) {
    const cx = hash(index, 1, 5) * size;
    const cy = hash(index, 2, 5) * size;
    const radius = (0.003 + hash(index, 3, 5) ** 3 * 0.017) * size;
    const corners = 4 + Math.floor(hash(index, 4, 5) * 3);
    context.fillStyle = chips[index % chips.length];

    // Draw each chip at the wrapped positions too, so chips crossing an edge continue on the other side.
    for (const dx of [-size, 0, size]) {
      for (const dy of [-size, 0, size]) {
        context.beginPath();
        for (let corner = 0; corner < corners; corner += 1) {
          const angle = (corner / corners) * Math.PI * 2 + hash(index, 5, 5) * 6;
          const reach = radius * (0.65 + hash(index, 10 + corner, 5) * 0.6);
          context.lineTo(cx + dx + Math.cos(angle) * reach, cy + dy + Math.sin(angle) * reach);
        }
        context.fill();
      }
    }
  }

  return canvas;
}

export function drawFinish(finish: Finish, size: number): HTMLCanvasElement {
  const base = toRgb(finish.color);
  const { pattern } = finish;

  switch (pattern.type) {
    case 'wood': {
      const dark = toRgb(pattern.dark);
      return paint(size, size * 2, (u, v) => {
        const bend = layered(u, v, 3, 2, 3, 11) * 2.6;
        const ring = 0.5 + 0.5 * Math.sin((u * pattern.rings + bend) * Math.PI * 2);
        const fibre = layered(u, v, 90, 5, 2, 23);
        const pores = noise(u, v, 220, 14, 31) > 0.8 ? 0.16 : 0;
        const drift = layered(u, v, 4, 1, 2, 41) - 0.5;
        return mix(base, dark, clamp01((ring ** 2 * 0.42 + (fibre - 0.35) * 0.65 + pores + drift * 0.4) * pattern.contrast));
      });
    }
    case 'marble': {
      const vein = toRgb(pattern.vein);
      const accent = toRgb(pattern.accent ?? pattern.vein);
      return paint(size, size, (u, v) => {
        const shiftU = (layered(u, v, 3, 3, 4, 7) - 0.5) * 0.55;
        const shiftV = (layered(u, v, 3, 3, 4, 17) - 0.5) * 0.55;
        // Veins run diagonally: whole-number multiples of u and v keep the pattern seamless.
        const main = Math.abs(wrap(u * pattern.density + v + shiftU * 1.5, 1) - 0.5);
        const fine = Math.abs(wrap(u * (pattern.density + 2) - v * 2 + shiftV * 2.4, 1) - 0.5);
        const patchy = layered(u, v, 3, 3, 3, 51);
        const mainVein = clamp01(1 - main / (0.008 + patchy * 0.03)) ** 1.3 * clamp01(patchy * 2.2 - 0.5);
        const halo = clamp01(1 - main / 0.2) ** 2 * 0.2;
        const fineVein = clamp01(1 - fine / 0.012) * clamp01(patchy * 2.6 - 0.8) * 0.8;
        const cloud = (layered(u, v, 4, 4, 4, 61) - 0.5) * 0.22;
        return mix(mix(base, vein, clamp01((mainVein + halo + cloud) * pattern.strength)), accent, fineVein * pattern.strength);
      });
    }
    case 'travertine': {
      const dark = toRgb(pattern.dark);
      return paint(size, size, (u, v) => {
        const bend = layered(u, v, 2, 2, 3, 13) * 0.12;
        const bands = layered(u, v + bend, 3, 13, 4, 19);
        const pit = noise(u, v + bend, 90, 150, 29) > 0.93 ? 0.35 : 0;
        return mix(base, dark, clamp01((bands - 0.38) * 0.75 + pit));
      });
    }
    case 'mineral': {
      const dark = toRgb(pattern.dark);
      return paint(size, size, (u, v) => mix(base, dark, clamp01((layered(u, v, 3, 3, 6, 71) - 0.3) * 0.9)));
    }
    case 'terrazzo':
      return drawTerrazzo(finish, pattern.chips, size);
    default: {
      const canvas = createCanvas(4, 4);
      const context = canvas.getContext('2d')!;
      context.fillStyle = finish.color;
      context.fillRect(0, 0, 4, 4);
      return canvas;
    }
  }
}

/** Woven cloth as a grey height map: multiplied by a colour it becomes linen, wool or velvet. */
export function drawWeave(size = 256) {
  return paint(size, size, (u, v) => {
    const warp = Math.sin(u * Math.PI * 2 * 64);
    const weft = Math.sin(v * Math.PI * 2 * 64);
    const thread = (warp * weft + 1) / 2;
    const value = 188 + thread * 44 + noise(u, v, 48, 48, 5) * 22;
    return [value, value, value];
  });
}

export type FloorPattern = 'plank' | 'herringbone' | 'slab';

function drawBoard(
  context: CanvasRenderingContext2D,
  source: HTMLImageElement,
  [x, y, width, height]: [number, number, number, number],
  seed: number,
) {
  const along = Math.max(width, height);
  const across = Math.min(width, height);
  const sourceX = hash(seed, 1, 3) * (source.width - across);
  const sourceY = hash(seed, 2, 3) * Math.max(0, source.height - along);

  context.save();
  context.translate(x, y);
  if (width > height) {
    context.translate(0, height);
    context.rotate(-Math.PI / 2);
  }
  context.drawImage(source, sourceX, sourceY, across, Math.min(along, source.height), 0, 0, across, along);
  context.fillStyle = hash(seed, 3, 3) > 0.5 ? 'rgba(255,240,215,1)' : 'rgba(25,12,0,1)';
  context.globalAlpha = hash(seed, 4, 3) * 0.14;
  context.fillRect(0, 0, across, along);
  context.globalAlpha = 0.5;
  context.strokeStyle = 'rgba(25,15,5,1)';
  context.lineWidth = 1.5;
  context.strokeRect(0, 0, across, along);
  context.restore();
}

/** Lays boards or slabs of a finish into one repeating floor tile. */
export function drawFloor(source: HTMLImageElement, layout: FloorPattern, size = 1024) {
  const canvas = createCanvas(size, size);
  const context = canvas.getContext('2d')!;

  if (layout === 'slab') {
    const half = size / 2;
    for (let index = 0; index < 4; index += 1) {
      const x = (index % 2) * half;
      const y = Math.floor(index / 2) * half;
      context.save();
      context.translate(x + half / 2, y + half / 2);
      context.rotate((index * Math.PI) / 2);
      context.drawImage(source, 0, 0, source.width, source.width, -half / 2, -half / 2, half, half);
      context.restore();
      context.strokeStyle = 'rgba(60,50,40,0.35)';
      context.lineWidth = 2;
      context.strokeRect(x, y, half, half);
    }
    return canvas;
  }

  if (layout === 'plank') {
    const columns = 6;
    const width = size / columns;
    for (let column = 0; column < columns; column += 1) {
      const shift = hash(column, 9, 9) * size;
      for (let row = -1; row < 2; row += 1) {
        drawBoard(context, source, [column * width, row * size + shift, width, size], column);
      }
    }
    return canvas;
  }

  // Herringbone repeats every two board lengths when the length is a whole multiple of the width.
  const ratio = 5;
  const board = size / (ratio * 2);
  const length = board * ratio;
  for (let diagonal = -3; diagonal <= 3; diagonal += 1) {
    for (let step = -ratio * 4; step <= ratio * 4; step += 1) {
      const x = step * board + diagonal * length;
      const y = step * board - diagonal * length;
      // Boards one full tile apart must look identical or the repeat shows, so the seed wraps as well.
      const seedX = Math.round(wrap(x, size) / board) % (ratio * 2);
      const seedY = Math.round(wrap(y, size) / board) % (ratio * 2);
      const seed = seedX * 31 + seedY * 7;
      drawBoard(context, source, [x, y, length, board], seed);
      drawBoard(context, source, [x, y + board, board, length], seed + 500);
    }
  }
  return canvas;
}

export type TilePattern = 'metro' | 'stacked' | 'square';

export function drawTiles(finish: Finish, layout: TilePattern, size = 1024) {
  const canvas = createCanvas(size, size);
  const context = canvas.getContext('2d')!;
  const [columns, rows] = layout === 'metro' ? [4, 8] : layout === 'stacked' ? [10, 4] : [6, 6];
  const width = size / columns;
  const height = size / rows;
  const grout = 5;
  const [r, g, b] = toRgb(finish.color);
  context.fillStyle = '#cfc8bc';
  context.fillRect(0, 0, size, size);

  for (let row = 0; row < rows; row += 1) {
    const offset = layout === 'metro' && row % 2 ? width / 2 : 0;
    for (let column = -1; column < columns; column += 1) {
      const shade = 0.88 + hash(wrap(column, columns), row, 77) * 0.2;
      context.fillStyle = `rgb(${Math.min(255, r * shade)}, ${Math.min(255, g * shade)}, ${Math.min(255, b * shade)})`;
      context.beginPath();
      context.roundRect(column * width + offset + grout / 2, row * height + grout / 2, width - grout, height - grout, 4);
      context.fill();
    }
  }
  return canvas;
}

export type RugPattern = 'border' | 'arches' | 'lines';

export function drawRug(ground: Finish, layout: RugPattern) {
  const width = 1024;
  const height = 700;
  const canvas = createCanvas(width, height);
  const context = canvas.getContext('2d')!;
  context.fillStyle = ground.color;
  context.fillRect(0, 0, width, height);
  const [r, g, b] = toRgb(ground.color);
  const isDark = r * 0.3 + g * 0.6 + b * 0.1 < 120;
  context.strokeStyle = isDark ? '#d8c39a' : '#7a6245';

  if (layout === 'border') {
    context.lineWidth = 12;
    context.strokeRect(48, 48, width - 96, height - 96);
    context.lineWidth = 3;
    context.strokeRect(76, 76, width - 152, height - 152);
  } else if (layout === 'arches') {
    context.lineWidth = 4;
    const radius = 64;
    for (let row = 0; row * radius < height + radius; row += 1) {
      for (let column = 0; column * radius * 2 < width + radius * 2; column += 1) {
        for (const ring of [1, 0.7, 0.4]) {
          context.beginPath();
          context.arc(column * radius * 2 + (row % 2) * radius, row * radius + radius, radius * ring, Math.PI, 0);
          context.stroke();
        }
      }
    }
  } else {
    context.lineWidth = 5;
    context.globalAlpha = 0.75;
    for (let line = 0; line < 9; line += 1) {
      context.beginPath();
      for (let x = -20; x <= width + 20; x += 16) {
        const y = 50 + line * 78 + Math.sin(x / 150 + line * 0.55) * 24 * Math.sin(line * 1.7 + 1);
        context.lineTo(x, y);
      }
      context.stroke();
    }
    context.globalAlpha = 1;
  }

  // Pile: short random strokes break up the flat colour so it reads as wool.
  for (let index = 0; index < 26000; index += 1) {
    context.fillStyle = index % 2 ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.08)';
    context.fillRect(hash(index, 1, 8) * width, hash(index, 2, 8) * height, 2, 5);
  }
  return canvas;
}

export function drawArtwork(variant: number, ground: Finish) {
  const canvas = createCanvas(512, 700);
  const context = canvas.getContext('2d')!;
  context.fillStyle = '#efe7d8';
  context.fillRect(0, 0, 512, 700);

  if (variant === 0) {
    context.fillStyle = '#c39a56';
    context.beginPath();
    context.arc(256, 240, 105, 0, Math.PI * 2);
    context.fill();
    [ground.color, '#5f6f63', '#1f3a32'].forEach((color, index) => {
      context.fillStyle = color;
      context.beginPath();
      context.moveTo(0, 700);
      for (let x = 0; x <= 512; x += 8) {
        context.lineTo(x, 390 + index * 82 + Math.sin(x / (95 - index * 14) + index * 2) * 44);
      }
      context.lineTo(512, 700);
      context.fill();
    });
  } else {
    const shapes: [string, number, number, number][] = [
      ['#1f3a32', 185, 265, 135],
      [ground.color, 325, 390, 115],
      ['#c39a56', 225, 510, 80],
    ];
    shapes.forEach(([color, x, y, radius]) => {
      context.fillStyle = color;
      context.globalAlpha = 0.92;
      context.beginPath();
      context.ellipse(x, y, radius, radius * 0.78, 0.6, 0, Math.PI * 2);
      context.fill();
    });
    context.globalAlpha = 1;
    context.strokeStyle = '#2a2622';
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(110, 610);
    context.bezierCurveTo(260, 420, 120, 260, 400, 110);
    context.stroke();
  }
  return canvas;
}
