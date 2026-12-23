import * as THREE from 'three';

import {
  drawArtwork,
  drawFinish,
  drawFloor,
  drawRug,
  drawTiles,
  drawWeave,
  type FloorPattern,
  type RugPattern,
  type TilePattern,
} from '../materials/draw';
import { getFinish } from '../materials/finishes';

const cache = new Map<string, THREE.Texture>();

function cachedTexture(key: string, draw: () => HTMLCanvasElement, tile?: [number, number], rotation = 0) {
  let texture = cache.get(key);

  if (!texture) {
    texture = new THREE.CanvasTexture(draw());
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    if (tile) {
      texture.wrapS = THREE.RepeatWrapping;
      texture.wrapT = THREE.RepeatWrapping;
      texture.repeat.set(1 / tile[0], 1 / tile[1]);
      texture.rotation = rotation;
    }
    cache.set(key, texture);
  }

  return texture;
}

export function finishTexture(id: string) {
  const finish = getFinish(id);
  return finish.pattern.type === 'plain'
    ? null
    : cachedTexture(`finish:${id}`, () => drawFinish(finish, finish.family === 'wood' ? 512 : 1024), finish.tile);
}

export const weaveTexture = () => cachedTexture('weave', () => drawWeave(), [0.22, 0.22]);

export function floorTexture(id: string, pattern: FloorPattern) {
  const tile = pattern === 'plank' ? 1.1 : pattern === 'herringbone' ? 0.95 : 1.8;
  return cachedTexture(
    `floor:${id}:${pattern}`,
    () => drawFloor(getFinish(id), pattern),
    [tile, tile],
    pattern === 'herringbone' ? Math.PI / 4 : 0,
  );
}

export function tileTexture(id: string, pattern: TilePattern) {
  const tile: [number, number] = pattern === 'metro' ? [0.8, 0.6] : [0.6, 0.6];
  return cachedTexture(`tile:${id}:${pattern}`, () => drawTiles(getFinish(id), pattern), tile);
}

export const rugTexture = (id: string, pattern: RugPattern) =>
  cachedTexture(`rug:${id}:${pattern}`, () => drawRug(getFinish(id), pattern));

export const artTexture = (variant: number, id: string) =>
  cachedTexture(`art:${variant}:${id}`, () => drawArtwork(variant, getFinish(id)));
