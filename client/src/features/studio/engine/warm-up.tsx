import { useThree } from '@react-three/fiber';
import type { EffectComposer } from 'postprocessing';
import { useEffect, useEffectEvent, useLayoutEffect, useRef, type RefObject } from 'react';
import * as THREE from 'three';

import { bakedSettled } from '../materials/baked';

const NOT_EFFECTS = [THREE.Object3D, THREE.WebGLRenderer, THREE.Texture, THREE.RenderTarget, ArrayBuffer, Node];

const pause = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Effects keep their materials in private fields several levels deep, so look through everything they hold. */
function findMaterials(root: unknown) {
  const found: THREE.Material[] = [];
  const seen = new Set<unknown>([root]);
  // A Set also visits items added while looping, so this walks outward from the root one level at a time.
  for (const item of seen) {
    if (item instanceof THREE.Material) {
      found.push(item);
    } else if (item instanceof THREE.Mesh) {
      seen.add(item.material);
    } else if (item && typeof item === 'object' && !NOT_EFFECTS.some((type) => item instanceof type)) {
      for (const [key, value] of item instanceof Map ? item : Object.entries(item)) {
        // React's own bookkeeping leads back to the furniture, which is handled separately.
        if (key !== '__r3f') {
          seen.add(value);
        }
      }
    }
  }
  return found;
}

const countLights = (scene: THREE.Scene) => {
  const types: string[] = [];
  scene.traverseVisible((object) => {
    if (object instanceof THREE.Light) {
      types.push(object.type);
    }
  });
  return types.sort().join();
};

/** Drawing goes through the composer, so giving it an empty `render` leaves the last picture on screen. */
const hold = (composer: EffectComposer | null) => composer && Object.assign(composer, { render: () => {} });
const release = (composer: EffectComposer | null) => composer && Reflect.deleteProperty(composer, 'render');

/** One stand-in for each different surface in the room. Parts that share a material and shadow setting share its code. */
function surfaces(scene: THREE.Scene) {
  const unique = new Map<string, THREE.Mesh>();
  scene.traverse((object) => {
    if (object instanceof THREE.Mesh && object.material instanceof THREE.Material) {
      const key = `${object.material.uuid} ${object.receiveShadow} ${Object.keys(object.geometry.attributes).join()}`;
      if (!unique.has(key)) {
        // A copy without children, so that only this one surface is prepared.
        unique.set(key, object.clone(false));
      }
    }
  });
  return [...unique.values()];
}

/**
 * The graphics driver must translate every material into its own machine code before first use. three.js normally
 * stops the page until each one is done, which froze it for about 7 seconds on a first visit. Here the driver works
 * in the background, the page stays usable, and the first frame is drawn when everything is ready.
 */
export function WarmUp({ composer, onReady }: { composer: RefObject<EffectComposer | null>; onReady: () => void }) {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const camera = useThree((state) => state.camera);
  const advance = useThree((state) => state.advance);
  const prepared = useRef(new Set<string>());
  const current = useRef({ lights: '', cancel: () => {} });

  const finish = useEffectEvent((lights: string) => {
    const first = prepared.current.size === 0;
    prepared.current.add(lights);
    release(composer.current);
    advance(performance.now());
    if (first) {
      onReady();
    }
  });

  const prepare = useEffectEvent((lights: string) => {
    let cancelled = false;
    current.current = { lights, cancel: () => (cancelled = true) };
    // The scene is drawn into this kind of buffer, not straight to the screen, and the machine code differs between the two.
    const buffer = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
    const screenQuad = new THREE.PlaneGeometry(2, 2);
    // The effects' own quads have no normals. With them, three.js would prepare a version nobody uses.
    screenQuad.deleteAttribute('normal');
    // Effects ignore the room's lights, which would also change their code.
    const unlit = new THREE.Scene();
    // three.js draws shadows with a material of its own, so prepare an identical one.
    const box = new THREE.BoxGeometry();
    const shadow = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });

    const compile = (target: THREE.WebGLRenderTarget | null, mesh: THREE.Mesh, room: THREE.Scene) => {
      gl.setRenderTarget(target);
      const done = gl.compileAsync(mesh, camera, room);
      gl.setRenderTarget(null);
      return done;
    };

    async function run() {
      // A surface with its texture needs different code from a plain one, so let the textures arrive first.
      // The pauses give the surfaces time to ask for their textures, and then to put them on.
      await pause(50);
      await Promise.race([bakedSettled(), pause(4000)]);
      await pause(50);

      const passes = composer.current?.passes ?? [];
      const last = passes.at(-1)?.fullscreenMaterial;
      const effects = findMaterials(passes).filter((material) => material !== last);
      const jobs = [
        ...surfaces(scene).map((mesh) => () => compile(buffer, mesh, scene)),
        () => compile(buffer, new THREE.Mesh(box, shadow), scene),
        ...effects.map((material) => () => compile(buffer, new THREE.Mesh(screenQuad, material), unlit)),
        () => (last ? compile(null, new THREE.Mesh(screenQuad, last), unlit) : null),
      ];

      // A few at a time. Sending them all together fills the driver's queue, and then the page has to wait for it again.
      const work = async () => {
        for (let job = jobs.shift(); job && !cancelled; job = jobs.shift()) {
          await job();
        }
      };
      await Promise.all([work(), work(), work()]);
      // On a busy computer a texture can still land late. Whatever is already prepared passes straight through here.
      jobs.push(...surfaces(scene).map((mesh) => () => compile(buffer, mesh, scene)));
      await work();
    }

    // Warming up only saves time. If it fails or gets stuck, draw anyway.
    void Promise.race([run(), pause(30000)])
      .catch(() => {})
      .then(() => {
        if (!cancelled) {
          finish(lights);
        }
        buffer.dispose();
        screenQuad.dispose();
        box.dispose();
      });
  });

  // The number of lamps is written into the code of every surface, so a layout with more lamps needs all of it again.
  // Until that is ready, hold the last picture instead of freezing the page. This checks after every change.
  useLayoutEffect(() => {
    const lights = countLights(scene);
    if (lights === current.current.lights) {
      return;
    }
    current.current.cancel();
    if (prepared.current.has(lights)) {
      current.current = { lights, cancel: () => {} };
      release(composer.current);
    } else {
      hold(composer.current);
      prepare(lights);
    }
  });

  useEffect(
    () => () => {
      // Forget the lamp count too, so that a remount starts again.
      current.current.cancel();
      current.current = { lights: '', cancel: () => {} };
    },
    [],
  );

  return null;
}
