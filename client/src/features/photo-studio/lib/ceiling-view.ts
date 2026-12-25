import * as THREE from 'three';

import { lensFrom35mm, type Point, type Quad } from './perspective';

/**
 * Where a photo was taken from, worked out from its ceiling. Everything is in metres.
 * Room space: x runs along the far wall from its left end, y is up from the slab, z comes from the far wall towards you.
 */
export interface CeilingView {
  /** Position of the far left corner as the camera sees it, and the three room directions. */
  origin: THREE.Vector3;
  right: THREE.Vector3;
  up: THREE.Vector3;
  near: THREE.Vector3;
  lens: number;
  aspect: number;
  /** Best guess of the room's length and height, since neither is ever fully in the photo. */
  length: number;
  height: number;
}

const PHONE_HEIGHT = 1.5;

/**
 * A ceiling's near corners are above or behind the camera, so four true corners are never visible.
 * Instead this uses three lines: the far edge and the two sides. The lower dots are the far corners;
 * the upper dots may sit anywhere along the sides.
 */
export function readCeiling([nearLeft, nearRight, farRight, farLeft]: Quad, aspect: number, width: number, lens35: number | null): CeilingView | null {
  const lens = lensFrom35mm(lens35, aspect);
  // The direction from the camera through a point of the photo.
  const ray = ({ x, y }: Point) => new THREE.Vector3(((x * 2 - 1) * aspect) / lens, (1 - y * 2) / lens, -1);
  const [a, b, c, d] = [ray(farLeft), ray(farRight), ray(nearLeft), ray(nearRight)];

  // The camera and a line in the photo make a flat sheet. Where the two side sheets cross is the room's length direction.
  const leftSheet = a.clone().cross(c);
  const rightSheet = b.clone().cross(d);
  const farSheet = a.clone().cross(b);
  const near = leftSheet.clone().cross(rightSheet);
  if (near.length() < 1e-6 || farSheet.length() < 1e-4) return null;
  near.normalize();
  if (leftSheet.dot(a.clone().cross(near)) < 0) near.negate();

  // The far wall meets the sides at a right angle and lies in its own sheet, which leaves one possible direction.
  const right = farSheet.clone().cross(near).normalize();
  if (right.dot(b.clone().sub(a)) < 0) right.negate();
  const up = near.clone().cross(right);

  // Slide the far edge away from the camera until it is exactly as wide as the room.
  const distance = (-width * right.clone().cross(b).dot(farSheet)) / farSheet.lengthSq();
  const origin = a.clone().multiplyScalar(distance);
  const below = origin.dot(up);
  const sidesAgree = rightSheet.dot(b.clone().cross(near)) > 0;
  if (!sidesAgree || distance <= 0 || up.y < 0.25 || below < width * 0.02) return null;

  // People stand against the opposite wall to fit more in.
  return { origin, right, up, near, lens, aspect, length: 0.4 - origin.dot(near), height: below + PHONE_HEIGHT };
}

/** The room's rectangle at height `y`, as corners in the photo. Cut short of the camera, where nothing can be drawn. */
export function outlineAt({ aspect, lens, near, origin, right, up }: CeilingView, width: number, length: number, y: number): Quad {
  const at = (x: number, z: number) => origin.clone().addScaledVector(right, x).addScaledVector(up, y).addScaledVector(near, z);
  const reach = (x: number) => {
    const depth = -at(x, 0).z;
    return near.z > 0 ? Math.min(length, (depth * 0.88) / near.z) : length;
  };
  const project = (point: THREE.Vector3): Point => ({ x: ((point.x / -point.z) * lens) / aspect / 2 + 0.5, y: 0.5 - ((point.y / -point.z) * lens) / 2 });
  return [project(at(0, reach(0))), project(at(width, reach(width))), project(at(width, 0)), project(at(0, 0))];
}

/** Gives the 3D camera the photographer's position and lens. */
export function matchCeilingCamera(camera: THREE.Camera, { aspect, lens, near, origin, right, up }: CeilingView) {
  camera.matrixAutoUpdate = false;
  camera.matrix.makeBasis(right, up, near).setPosition(origin).invert();
  camera.matrix.decompose(camera.position, camera.quaternion, camera.scale);
  camera.updateMatrixWorld(true);
  const [front, back] = [0.05, 60];
  camera.projectionMatrix.set(lens / aspect, 0, 0, 0, 0, lens, 0, 0, 0, 0, -(back + front) / (back - front), (-2 * back * front) / (back - front), 0, 0, -1, 0);
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
}
