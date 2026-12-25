import type { Quad } from './perspective';
import type { Pixels } from './wall-mask';

function toCanvas(width: number, height: number, data: Uint8ClampedArray<ArrayBuffer>) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  canvas.getContext('2d')!.putImageData(new ImageData(data, width, height), 0, 0);
  return canvas;
}

/** The furniture, cut out of the photo, to lay back on top of the new wall. */
export function drawCutout(target: HTMLCanvasElement, photo: HTMLCanvasElement, wall: Uint8Array, { height, width }: Pixels) {
  const alpha = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      // Average each pixel with its neighbours for a soft edge, then pull that edge in so no old wall colour shows around it.
      let kept = 0;
      let total = 0;
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          const [px, py] = [x + dx, y + dy];
          if (px < 0 || py < 0 || px >= width || py >= height) continue;
          total += 1;
          kept += 1 - wall[py * width + px];
        }
      }
      alpha[(y * width + x) * 4 + 3] = Math.max(0, Math.min(1, (kept / total - 0.42) / 0.5)) * 255;
    }
  }

  target.width = photo.width;
  target.height = photo.height;
  const context = target.getContext('2d')!;
  context.imageSmoothingQuality = 'high';
  context.drawImage(toCanvas(width, height, alpha), 0, 0, photo.width, photo.height);
  context.globalCompositeOperation = 'source-in';
  context.drawImage(photo, 0, 0);
}

/** Turns a daylight photo into the same room after dark, lit warmly from the ceiling edge at height `top`. */
export function drawEvening(target: HTMLCanvasElement, photo: HTMLCanvasElement, top: number, glow: boolean) {
  target.width = photo.width;
  target.height = photo.height;
  const context = target.getContext('2d')!;
  context.drawImage(photo, 0, 0);
  const start = Math.min(0.9, Math.max(0, top)) * photo.height;
  const light = context.createLinearGradient(0, start, 0, start + photo.height * 0.6);
  light.addColorStop(0, glow ? '#e6c4a0' : '#8f8074');
  light.addColorStop(0.35, glow ? '#a38a74' : '#7a6d63');
  light.addColorStop(1, '#5a5049');
  context.globalCompositeOperation = 'multiply';
  context.fillStyle = light;
  context.fillRect(0, 0, photo.width, photo.height);
}

/**
 * The light and shadow of the real wall, as a grey layer to multiply over the new one.
 * This is what makes the panel look as if it is standing in that room.
 */
export function drawShading(target: HTMLCanvasElement, wall: Uint8Array, inside: Uint8Array, regions: Quad[], { height, rgb, width }: Pixels) {
  const size = width * height;
  const values = new Float32Array(size);
  const weights = new Float32Array(size);
  const samples: number[] = [];
  const tint = [0, 0, 0];

  for (let index = 0; index < size; index += 1) {
    if (!wall[index] || !inside[index]) continue;
    const [r, g, b] = [rgb[index * 4], rgb[index * 4 + 1], rgb[index * 4 + 2]];
    values[index] = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    weights[index] = 1;
    if (index % 5 === 0) {
      samples.push(values[index]);
      tint[0] += r;
      tint[1] += g;
      tint[2] += b;
    }
  }

  samples.sort((a, b) => a - b);
  const bright = samples[Math.floor(samples.length * 0.85)] ?? 0.85;
  const peak = Math.max(...tint, 1);
  // A nearly white wall shows the colour of the light itself. A painted wall doesn't, so then stay neutral.
  const nearWhite = Math.min(...tint) / peak > 0.8;
  const cast = tint.map((value) => (nearWhite ? 1 - (1 - value / peak) * 0.7 : 1));
  const exposure = Math.min(1, Math.max(0.6, bright / 0.8));

  // A small blur keeps soft shadows but drops dirt. Wallpaper needs a bigger one, or its pattern reads as shadow.
  const patterned = roughness(values, weights, width, height) > 0.012;
  const radius = patterned ? 16 : 3;
  const [near, nearWeight] = [blur(values, width, height, radius), blur(weights, width, height, radius)];
  // The wider two fill in behind the furniture.
  const [mid, midWeight] = [blur(values, width, height, 14), blur(weights, width, height, 14)];
  const [wide, wideWeight] = [blur(values, width, height, 40), blur(weights, width, height, 40)];
  const data = new Uint8ClampedArray(size * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const index = y * width + x;
      const light = nearWeight[index] > 0.25 ? near[index] / nearWeight[index] : midWeight[index] > 0.05 ? mid[index] / midWeight[index] : wideWeight[index] > 0.01 ? wide[index] / wideWeight[index] : bright;
      const shade = Math.min(1.06, Math.max(0.25, light / bright)) * exposure;
      cast.forEach((channel, offset) => {
        data[index * 4 + offset] = shade * channel * 255;
      });
      data[index * 4 + 3] = 255;
    }
  }

  target.width = width;
  target.height = height;
  const context = target.getContext('2d')!;
  context.beginPath();
  for (const [start, ...rest] of regions) {
    context.moveTo(start.x * width, start.y * height);
    rest.forEach((corner) => context.lineTo(corner.x * width, corner.y * height));
    context.closePath();
  }
  context.clip();
  context.drawImage(toCanvas(width, height, data), 0, 0);
}

/** How much the wall varies over a few pixels, on average. Plain paint is close to 0. */
function roughness(values: Float32Array, weights: Float32Array, width: number, height: number) {
  const [fine, coarse, solid] = [blur(values, width, height, 1), blur(values, width, height, 8), blur(weights, width, height, 8)];
  let sum = 0;
  let count = 0;
  for (let index = 0; index < values.length; index += 3) {
    if (solid[index] > 0.999) {
      sum += Math.abs(fine[index] - coarse[index]);
      count += 1;
    }
  }
  return count > 0 ? sum / count : 0;
}

/** Running-average blur, across then down. Its cost stays the same however wide the blur is. */
function blur(source: Float32Array, width: number, height: number, radius: number) {
  const pass = (input: Float32Array, length: number, lines: number, step: number, jump: number) => {
    const output = new Float32Array(input.length);
    for (let line = 0; line < lines; line += 1) {
      const start = line * jump;
      let sum = 0;
      for (let index = -radius; index < length; index += 1) {
        if (index + radius < length) sum += input[start + (index + radius) * step];
        if (index - radius - 1 >= 0) sum -= input[start + (index - radius - 1) * step];
        if (index >= 0) output[start + index * step] = sum / (Math.min(length - 1, index + radius) - Math.max(0, index - radius) + 1);
      }
    }
    return output;
  };
  return pass(pass(source, width, height, 1, width), height, width, width, 1);
}

/** Flattens the stack of layers into one picture to share. */
export function composePicture(base: HTMLCanvasElement, panel: HTMLCanvasElement, shading: HTMLCanvasElement, cutout: HTMLCanvasElement, caption: string) {
  const canvas = document.createElement('canvas');
  canvas.width = base.width;
  canvas.height = base.height;
  const context = canvas.getContext('2d')!;
  const paint = (layer: HTMLCanvasElement) => context.drawImage(layer, 0, 0, canvas.width, canvas.height);
  context.imageSmoothingQuality = 'high';
  paint(base);
  paint(panel);
  context.globalCompositeOperation = 'multiply';
  paint(shading);
  context.globalCompositeOperation = 'source-over';
  paint(cutout);

  const unit = Math.max(canvas.width, canvas.height) / 100;
  context.fillStyle = 'rgba(19,33,29,0.88)';
  context.fillRect(0, canvas.height - unit * 5, canvas.width, unit * 5);
  context.textBaseline = 'middle';
  context.fillStyle = '#e7c185';
  context.font = `${unit * 2.4}px "Playfair Display", serif`;
  context.fillText('Ajjoria', unit * 2, canvas.height - unit * 2.4);
  context.fillStyle = '#ffffff';
  context.font = `${unit * 1.5}px Manrope, sans-serif`;
  context.textAlign = 'right';
  context.fillText(caption, canvas.width - unit * 2, canvas.height - unit * 2.4, canvas.width * 0.72);
  return new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, 'image/jpeg', 0.9);
  });
}

/** Gold over everything we think stands in front of the wall, so mistakes are easy to spot. */
export function drawKeptTint(target: HTMLCanvasElement, wall: Uint8Array, inside: Uint8Array | null, { height, width }: Pixels) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let index = 0; index < width * height; index += 1) {
    if (!wall[index] && (!inside || inside[index])) data.set([231, 193, 133, 150], index * 4);
  }
  target.width = width;
  target.height = height;
  target.getContext('2d')!.putImageData(new ImageData(data, width, height), 0, 0);
}
