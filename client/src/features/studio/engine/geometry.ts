import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export type Grain = 'vertical' | 'horizontal';

/**
 * UVs say which point of a texture lands on which point of a shape. Here they are measured in metres,
 * so a wood grain has the same real-world size on a 40 cm drawer and on a 5 m wall.
 */
export function applyMetricUv(geometry: THREE.BufferGeometry, grain: Grain = 'vertical', offset: [number, number] = [0, 0]) {
  const position = geometry.getAttribute('position');
  const normal = geometry.getAttribute('normal');
  const uv = new Float32Array(position.count * 2);

  for (let index = 0; index < position.count; index += 1) {
    const nx = Math.abs(normal.getX(index));
    const ny = Math.abs(normal.getY(index));
    const nz = Math.abs(normal.getZ(index));
    const x = position.getX(index);
    const y = position.getY(index);
    const z = position.getZ(index);
    let u = x;
    let v = y;

    if (ny > nx && ny >= nz) {
      v = z;
    } else if (nx > nz) {
      u = z;
    }

    if (grain === 'horizontal') {
      [u, v] = [v, u];
    }

    uv[index * 2] = u + offset[0];
    uv[index * 2 + 1] = v + offset[1];
  }

  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geometry;
}

const cache = new Map<string, THREE.BufferGeometry>();

/** Sizes come from a fixed set of options, so this cache stays small and avoids rebuilding shapes on every click. */
export function cachedGeometry(key: string, build: () => THREE.BufferGeometry) {
  let geometry = cache.get(key);

  if (!geometry) {
    geometry = build();
    cache.set(key, geometry);
  }

  return geometry;
}

export function boxGeometry(size: [number, number, number], radius: number, grain: Grain, offset: [number, number]) {
  return cachedGeometry(['box', ...size.map((n) => n.toFixed(4)), radius, grain, ...offset].join(':'), () => {
    const safeRadius = Math.min(radius, Math.min(...size) / 2.01);
    const geometry =
      safeRadius > 0 ? new RoundedBoxGeometry(...size, safeRadius > 0.03 ? 5 : 2, safeRadius) : new THREE.BoxGeometry(...size);
    return applyMetricUv(geometry, grain, offset);
  });
}

/** Extrudes a zig-zag outline upwards. One mesh draws a whole fluted wall or a curtain, however many ribs it has. */
export function ribbonGeometry(points: [number, number][], height: number, smooth: boolean) {
  const positions: number[] = [];
  const uvs: number[] = [];
  let travelled = 0;

  for (let index = 0; index < points.length - 1; index += 1) {
    const [x1, z1] = points[index];
    const [x2, z2] = points[index + 1];
    const length = Math.hypot(x2 - x1, z2 - z1);
    positions.push(x1, 0, z1, x2, 0, z2, x2, height, z2, x1, 0, z1, x2, height, z2, x1, height, z1);
    const u1 = travelled;
    const u2 = travelled + length;
    uvs.push(u1, 0, u2, 0, u2, height, u1, 0, u2, height, u1, height);
    travelled = u2;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.computeVertexNormals();

  if (smooth) {
    // Average the normals where two strips meet so round ribs shade as curves, not facets.
    const normals = geometry.getAttribute('normal');
    for (let index = 0; index < points.length - 2; index += 1) {
      const right = [index * 6 + 1, index * 6 + 2, index * 6 + 4];
      const left = [(index + 1) * 6, (index + 1) * 6 + 3, (index + 1) * 6 + 5];
      const a = new THREE.Vector3().fromBufferAttribute(normals, right[0]);
      const b = new THREE.Vector3().fromBufferAttribute(normals, left[0]);
      if (a.dot(b) < 0.2) {
        continue; // A real crease, such as the valley between two flutes.
      }
      const shared = a.add(b).normalize();
      [...right, ...left].forEach((vertex) => normals.setXYZ(vertex, shared.x, shared.y, shared.z));
    }
  }

  return geometry;
}

export function curtainGeometry(width: number, height: number) {
  return cachedGeometry(`curtain:${width.toFixed(3)}:${height.toFixed(3)}`, () => {
    const steps = Math.round(width * 90);
    const points = Array.from({ length: steps + 1 }, (_, index): [number, number] => {
      const x = (index / steps) * width;
      return [x - width / 2, Math.sin(x * 48) * 0.035 + Math.sin(x * 19 + 1) * 0.012];
    });
    return ribbonGeometry(points, height, true);
  });
}
