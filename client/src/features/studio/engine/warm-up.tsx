import { useThree } from '@react-three/fiber';
import type { EffectComposer } from 'postprocessing';
import { useEffect, useEffectEvent, type RefObject } from 'react';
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

/**
 * The graphics driver must translate every material into its own machine code before first use. three.js normally
 * waits for each one in turn, which froze the page for about 7 seconds on a first visit. Here they are all
 * started at once in the background, and the first frame is drawn only when they are ready.
 */
export function WarmUp({ composer, onReady }: { composer: RefObject<EffectComposer | null>; onReady: () => void }) {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const camera = useThree((state) => state.camera);
  const advance = useThree((state) => state.advance);
  const finish = useEffectEvent(() => {
    advance(performance.now());
    onReady();
  });

  useEffect(() => {
    let cancelled = false;
    // The scene is drawn into this kind of buffer, not straight to the screen, and the machine code differs between the two.
    const buffer = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
    const screenQuad = new THREE.PlaneGeometry(2, 2);
    // The effects' own quads have no normals. With them, three.js would prepare a version nobody uses.
    screenQuad.deleteAttribute('normal');

    const quads = (materials: Iterable<THREE.Material>) => {
      const group = new THREE.Scene();
      for (const material of materials) {
        group.add(new THREE.Mesh(screenQuad, material));
      }
      return group;
    };
    const compile = (target: THREE.WebGLRenderTarget | null, root: THREE.Object3D) => {
      gl.setRenderTarget(target);
      const done = gl.compileAsync(root, camera);
      gl.setRenderTarget(null);
      return done;
    };

    async function run() {
      // A surface with its texture needs different code from a plain one, so let the textures arrive first.
      await Promise.race([bakedSettled(), pause(4000)]);
      await pause(50);
      if (cancelled) {
        return;
      }
      const passes = composer.current?.passes ?? [];
      await Promise.all([compile(buffer, scene), compile(buffer, quads(findMaterials(passes)))]);
      const last = passes.at(-1)?.fullscreenMaterial;
      if (last && !cancelled) {
        await compile(null, quads([last]));
      }
    }

    // Warming up only saves time. If it fails or gets stuck, draw anyway.
    void Promise.race([run(), pause(15000)])
      .catch(() => {})
      .then(() => {
        if (!cancelled) {
          finish();
        }
        buffer.dispose();
        screenQuad.dispose();
      });
    return () => {
      cancelled = true;
    };
  }, [camera, composer, gl, scene]);

  return null;
}
