import * as THREE from 'three';

/** A point as a share of the photo: 0,0 is the top left, 1,1 the bottom right. */
export interface Point {
  x: number;
  y: number;
}

/** Wall corners in the order top left, top right, bottom right, bottom left. */
export type Quad = [Point, Point, Point, Point];

type Vec = [number, number, number];

/** Solves a small system of equations by elimination, the way you would on paper. */
function solve(rows: number[][]): number[] | null {
  const size = rows.length;
  for (let column = 0; column < size; column += 1) {
    let pivot = column;
    for (let row = column + 1; row < size; row += 1) {
      if (Math.abs(rows[row][column]) > Math.abs(rows[pivot][column])) pivot = row;
    }
    if (Math.abs(rows[pivot][column]) < 1e-10) return null;
    [rows[column], rows[pivot]] = [rows[pivot], rows[column]];
    for (let row = 0; row < size; row += 1) {
      if (row !== column) {
        const factor = rows[row][column] / rows[column][column];
        for (let index = column; index <= size; index += 1) rows[row][index] -= factor * rows[column][index];
      }
    }
  }
  return rows.map((row, index) => row[size] / row[index]);
}

/**
 * A homography: the 3x3 grid of numbers that carries every point of a flat wall to its place in a photo.
 * Four matching corners are exactly enough to work it out. Returned as columns, for a wall 1 wide and 1 tall.
 */
function homography(quad: Quad, aspect: number): [Vec, Vec, Vec] | null {
  const wall = [[0, 1], [1, 1], [1, 0], [0, 0]];
  const rows = quad.flatMap((corner, index) => {
    const [x, y] = wall[index];
    // Photo units: the height is 2, the middle is 0,0 and up is positive, as in 3D.
    const u = (corner.x * 2 - 1) * aspect;
    const v = 1 - corner.y * 2;
    return [
      [x, y, 1, 0, 0, 0, -u * x, -u * y, u],
      [0, 0, 0, x, y, 1, -v * x, -v * y, v],
    ];
  });
  const h = solve(rows);
  return h && h.every(Number.isFinite) ? [[h[0], h[3], h[6]], [h[1], h[4], h[7]], [h[2], h[5], 1]] : null;
}

/** Phones write the lens into the photo, as its 35mm film equivalent. Without it, assume a normal phone camera. */
export function lensFrom35mm(lens: number | null, aspect: number) {
  // 35mm film is 43.27mm corner to corner. Photo units: the picture is 2 tall.
  return lens ? (lens / 43.27) * 2 * Math.hypot(1, aspect) : Math.max(aspect, 1) * 2 * 0.76;
}

/**
 * The lens, worked out from how strongly the wall tapers. A wall seen straight on gives no clue,
 * so then assume a normal phone camera.
 */
function focalLength([a, b]: [Vec, Vec, Vec], aspect: number, lens: number | null) {
  if (lens) return lensFrom35mm(lens, aspect);
  const longSide = Math.max(aspect, 1) * 2;
  const clue = a[2] * b[2];
  const squared = -(a[0] * b[0] + a[1] * b[1]) / clue;
  const reliable = Math.abs(clue) > 0.02 && squared > (longSide * 0.45) ** 2 && squared < (longSide * 1.6) ** 2;
  return reliable ? Math.sqrt(squared) : lensFrom35mm(null, aspect);
}

/** The corners must form a simple, un-crossed shape that is not almost a line. */
export function isUsable(quad: Quad) {
  return quad.every((corner, index) => {
    const next = quad[(index + 1) % 4];
    const after = quad[(index + 2) % 4];
    return (next.x - corner.x) * (after.y - next.y) - (next.y - corner.y) * (after.x - next.x) > 0.002;
  });
}

/** How wide the wall really is compared with its height, with the slant of the photo removed. */
export function wallProportion(quad: Quad, aspect: number, lens: number | null) {
  const h = homography(quad, aspect);
  if (!h) return null;
  const f = focalLength(h, aspect, lens);
  const length = ([x, y, w]: Vec) => Math.hypot(x / f, y / f, w);
  return length(h[0]) / length(h[1]);
}

/**
 * Finds where the photographer stood, and gives the 3D camera the same position and lens.
 * Wall space is in metres: x along the wall from its middle, y up from its foot, z into the room.
 */
export function matchCamera(camera: THREE.Camera, quad: Quad, aspect: number, width: number, height: number, lens: number | null) {
  const unit = homography(quad, aspect);
  if (!unit) return false;

  const a = unit[0].map((value) => value / width) as Vec;
  const b = unit[1].map((value) => value / height) as Vec;
  const c = unit[2].map((value, index) => value + unit[0][index] / 2) as Vec;
  const f = focalLength(unit, aspect, lens);
  const toView = ([x, y, w]: Vec) => new THREE.Vector3(x / f, y / f, -w);

  const right = toView(a);
  const up = toView(b);
  const scale = 2 / (right.length() + up.length());
  const origin = toView(c).multiplyScalar(scale);
  const depth = right.clone().cross(up).normalize();
  const x = right.clone().normalize();
  const y = depth.clone().cross(x);
  const view = new THREE.Matrix4().makeBasis(x, y, depth).setPosition(origin);

  // Corners are placed by hand, so they never fit a perfect camera exactly. Keep the wall plane glued to them
  // and use the estimated camera only for what sticks out of the wall.
  const out: Vec = [(f * depth.x) / scale, (f * depth.y) / scale, -depth.z / scale];
  const near = 0.05;
  const far = 60;
  const sum = (far + near) / (far - near);
  const w = [a[2], b[2], out[2], c[2]].map((value) => value * scale);
  const row = (index: 0 | 1, divide: number) => [a[index], b[index], out[index], c[index]].map((value) => (value * scale) / divide);
  const [cx, cy] = [row(0, aspect), row(1, 1)];
  const clip = new THREE.Matrix4().set(
    cx[0], cx[1], cx[2], cx[3],
    cy[0], cy[1], cy[2], cy[3],
    w[0] * sum, w[1] * sum, w[2] * sum, w[3] * sum - (2 * far * near) / (far - near),
    w[0], w[1], w[2], w[3],
  );

  const world = view.clone().invert();
  const projection = clip.multiply(world);
  // three.js recognises a perspective camera by an exact -1 in this slot.
  projection.multiplyScalar(-1 / projection.elements[11]);
  projection.elements[11] = -1;

  camera.matrixAutoUpdate = false;
  camera.matrix.copy(world);
  camera.matrix.decompose(camera.position, camera.quaternion, camera.scale);
  camera.updateMatrixWorld(true);
  camera.projectionMatrix.copy(projection);
  camera.projectionMatrixInverse.copy(projection).invert();
  return true;
}
