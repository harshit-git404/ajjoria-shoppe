import { useMemo } from 'react';
import * as THREE from 'three';

import type { FloorChoice } from './floor-choice';
import { applyMetricUv, curtainGeometry } from './geometry';
import { Box, Cylinder, Fabric, Floor, Glow, Surface, Turned, type Vec3 } from './parts';
import { artTexture, rugTexture } from './textures';
import type { RugPattern } from '../materials/draw';
import type { Mood } from './stage';

type Placed = { position?: Vec3; rotation?: Vec3 };

export const warmLight = '#ffdab0';

export function Room({
  ceiling = true,
  depth = 5.5,
  floor,
  height,
  wall,
  width,
}: {
  width: number;
  height: number;
  depth?: number;
  floor: FloorChoice;
  wall: string;
  ceiling?: boolean;
}) {
  return (
    <group>
      <Floor choice={floor} width={width + 0.4} depth={depth} z={depth / 2} />
      <Box size={[width + 0.4, height, 0.1]} position={[0, height / 2, -0.05]} finish={wall} gloss="matte" radius={0} />
      <Box castShadow={false} size={[0.1, height, depth]} position={[-width / 2 - 0.05, height / 2, depth / 2]} finish={wall} gloss="matte" radius={0} />
      <Box castShadow={false} size={[0.1, height, depth]} position={[width / 2 + 0.05, height / 2, depth / 2]} finish={wall} gloss="matte" radius={0} />
      {ceiling ? (
        <Box castShadow={false} size={[width + 0.4, 0.1, depth]} position={[0, height + 0.05, depth / 2]} radius={0}>
          <meshStandardMaterial color="#f3eee5" roughness={0.95} />
        </Box>
      ) : null}
      <Box size={[0.015, 0.09, depth]} position={[-width / 2 + 0.008, 0.045, depth / 2]} finish="ivory" />
      <Box size={[0.015, 0.09, depth]} position={[width / 2 - 0.008, 0.045, depth / 2]} finish="ivory" />
    </group>
  );
}

export function Rug({ color, pattern = 'border', position = [0, 0, 0], size }: Placed & { size: [number, number]; color: string; pattern?: RugPattern }) {
  return (
    <mesh receiveShadow position={[position[0], position[1] + 0.012, position[2]]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={size} />
      <meshStandardMaterial map={rugTexture(color, pattern)} roughness={1} />
    </mesh>
  );
}

function Cushion({ color, position, rotation = [0, 0, 0], size = 0.46 }: Placed & { color: string; size?: number }) {
  return (
    <Box size={[size, size, 0.15]} radius={0.072} position={position} rotation={rotation}>
      <Fabric color={color} />
    </Box>
  );
}

export function Sofa({ accent = 'clay', color, position, rotation, width = 2.3 }: Placed & { color: string; accent?: string; width?: number }) {
  const inner = width - 0.4;
  const seat = inner / 2;
  return (
    <group position={position} rotation={rotation}>
      {[-1, 1].flatMap((x) =>
        [-1, 1].map((z) => <Cylinder key={`${x}${z}`} radius={0.018} bottom={0.012} height={0.14} position={[x * (width / 2 - 0.12), 0.07, z * 0.34]} finish="brass" />),
      )}
      <Box size={[width, 0.18, 0.92]} radius={0.05} position={[0, 0.23, 0]}><Fabric color={color} /></Box>
      <Box size={[width, 0.56, 0.22]} radius={0.09} position={[0, 0.5, -0.36]}><Fabric color={color} /></Box>
      {[-1, 1].map((side) => (
        <group key={side}>
          <Box size={[0.2, 0.44, 0.92]} radius={0.08} position={[side * (width / 2 - 0.1), 0.4, 0]}><Fabric color={color} /></Box>
          <Box size={[seat - 0.01, 0.17, 0.7]} radius={0.06} position={[(side * seat) / 2, 0.4, 0.1]}><Fabric color={color} /></Box>
          <Box size={[seat - 0.03, 0.4, 0.17]} radius={0.075} position={[(side * seat) / 2, 0.66, -0.2]} rotation={[-0.16, 0, 0]}><Fabric color={color} /></Box>
        </group>
      ))}
      <Cushion color={accent} position={[-inner / 2 + 0.24, 0.7, 0]} rotation={[-0.3, 0.22, 0.1]} />
      <Cushion color="ivory" position={[inner / 2 - 0.24, 0.69, 0]} rotation={[-0.3, -0.22, -0.08]} size={0.42} />
    </group>
  );
}

const chairShell = (() => {
  // A thick C-shape seen from above, extruded upwards: one solid piece that wraps the seat.
  const opening = 0.5;
  const shape = new THREE.Shape();
  shape.absarc(0, 0, 0.44, -opening, Math.PI + opening, false);
  shape.absarc(0, 0, 0.33, Math.PI + opening, -opening, true);
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: 0.46, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.04, bevelSegments: 6, curveSegments: 40 });
  geometry.rotateX(-Math.PI / 2);
  return applyMetricUv(geometry);
})();

export function Armchair({ color, position, rotation }: Placed & { color: string }) {
  return (
    <group position={position} rotation={rotation}>
      <Cylinder radius={0.27} bottom={0.24} height={0.12} position={[0, 0.06, 0]} finish="walnut" />
      <mesh castShadow receiveShadow geometry={chairShell} position={[0, 0.2, 0]}>
        <Fabric color={color} />
      </mesh>
      <Cylinder radius={0.38} height={0.16} position={[0, 0.22, 0]}><Fabric color={color} /></Cylinder>
      <Cylinder radius={0.34} height={0.14} position={[0, 0.36, 0.03]}><Fabric color={color} /></Cylinder>
    </group>
  );
}

export function CoffeeTable({ metal = 'brass', position, top }: Placed & { top: string; metal?: string }) {
  return (
    <group position={position}>
      <Cylinder radius={0.44} height={0.035} position={[0, 0.36, 0]} finish={top} segments={64} />
      <Cylinder radius={0.15} bottom={0.2} height={0.34} position={[0, 0.17, 0]} finish={metal} segments={48} />
      <Cylinder radius={0.28} height={0.03} position={[0.56, 0.27, 0.16]} finish={top} segments={64} />
      <Cylinder radius={0.03} height={0.26} position={[0.56, 0.13, 0.16]} finish={metal} />
      <Cylinder radius={0.16} height={0.012} position={[0.56, 0.006, 0.16]} finish={metal} />
      <Books position={[-0.12, 0.378, 0.06]} />
      <Vase position={[0.14, 0.378, -0.08]} scale={0.55} color="forest" />
    </group>
  );
}

export function Books({ position }: Placed) {
  return (
    <group position={position}>
      <Box size={[0.26, 0.03, 0.19]} position={[0, 0.015, 0]} finish="forest" gloss="matte" />
      <Box size={[0.23, 0.026, 0.17]} position={[0.01, 0.043, 0]} rotation={[0, 0.2, 0]} finish="sand" gloss="matte" />
    </group>
  );
}

const vaseOutline: [number, number][] = [[0.001, 0], [0.07, 0], [0.12, 0.1], [0.125, 0.18], [0.07, 0.29], [0.042, 0.34], [0.055, 0.38]];

export function Vase({ color, position, scale = 1, stems = false }: Placed & { color: string; scale?: number; stems?: boolean }) {
  return (
    <group position={position} scale={scale}>
      <Turned points={vaseOutline}><Surface finish={color} gloss="satin" /></Turned>
      {stems ? <Pampas /> : null}
    </group>
  );
}

function Pampas() {
  return (
    <group position={[0, 0.34, 0]}>
      {[-0.34, -0.16, 0.02, 0.2, 0.36].map((lean, index) => (
        <group key={lean} rotation={[(index % 2 ? 1 : -1) * 0.12, 0, lean]}>
          <Cylinder radius={0.003} height={0.42} position={[0, 0.2, 0]} segments={6} finish="oak" />
          <mesh castShadow position={[0, 0.52, 0]} scale={[0.034, 0.19, 0.034]}>
            <sphereGeometry args={[1, 12, 12]} />
            <Fabric color="sand" sheen={1} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

const leafShape = (() => {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(0.13, 0.08, 0.13, 0.3, 0, 0.46);
  shape.bezierCurveTo(-0.13, 0.3, -0.13, 0.08, 0, 0);
  const geometry = new THREE.ShapeGeometry(shape, 14);
  const position = geometry.getAttribute('position');
  for (let index = 0; index < position.count; index += 1) {
    const x = position.getX(index);
    const y = position.getY(index);
    position.setZ(index, -y * y * 0.75 + Math.abs(x) * 0.35);
  }
  geometry.computeVertexNormals();
  return geometry;
})();

export function Plant({ pot = 'ivory', position, scale = 1 }: Placed & { scale?: number; pot?: string }) {
  const leaves = useMemo(
    () =>
      Array.from({ length: 17 }, (_, index) => ({
        turn: index * 2.4,
        height: 0.42 + (index / 17) * 0.72,
        tilt: 1.05 - (index / 17) * 0.75,
        size: 0.8 + ((index * 7) % 5) * 0.09,
        color: ['#3d5a41', '#2f4c37', '#4e6b48'][index % 3],
      })),
    [],
  );

  return (
    <group position={position} scale={scale}>
      <Cylinder radius={0.19} bottom={0.14} height={0.34} position={[0, 0.17, 0]}><Surface finish={pot} gloss="matte" /></Cylinder>
      <Cylinder radius={0.175} height={0.01} position={[0, 0.342, 0]} finish="smoked" />
      <Cylinder radius={0.014} height={0.85} position={[0, 0.7, 0]} finish="walnut" />
      {leaves.map((leaf) => (
        <group key={leaf.turn} position={[0, leaf.height, 0]} rotation={[0, leaf.turn, 0]}>
          <mesh castShadow receiveShadow geometry={leafShape} rotation={[leaf.tilt, 0, 0]} scale={leaf.size}>
            <meshStandardMaterial color={leaf.color} roughness={0.5} side={THREE.DoubleSide} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function LampGlow({ mood, position, power = 1 }: { mood: Mood; position: Vec3; power?: number }) {
  return <pointLight color={warmLight} intensity={(mood === 'evening' ? 2.6 : 0.5) * power} distance={4.5} decay={2} position={position} />;
}

function Shade({ bottom, height, mood, position, top }: { top: number; bottom: number; height: number; position: Vec3; mood: Mood }) {
  const lit = mood === 'evening';
  return (
    <mesh position={position}>
      <cylinderGeometry args={[top, bottom, height, 40, 1, true]} />
      <meshStandardMaterial color="#f1e6d2" emissive="#ffbf78" emissiveIntensity={lit ? 1.3 : 0.12} roughness={0.9} side={THREE.DoubleSide} />
    </mesh>
  );
}

export function TableLamp({ base = 'forest', mood, position }: Placed & { mood: Mood; base?: string }) {
  return (
    <group position={position}>
      <Turned points={[[0.001, 0], [0.075, 0.005], [0.1, 0.09], [0.06, 0.2], [0.014, 0.26], [0.012, 0.33]]}><Surface finish={base} gloss="satin" /></Turned>
      <Shade top={0.11} bottom={0.17} height={0.21} position={[0, 0.42, 0]} mood={mood} />
      <LampGlow mood={mood} position={[0, 0.42, 0.05]} />
    </group>
  );
}

export function FloorLamp({ metal = 'brass', mood, position }: Placed & { mood: Mood; metal?: string }) {
  return (
    <group position={position}>
      <Cylinder radius={0.14} height={0.02} position={[0, 0.01, 0]} finish={metal} />
      <Cylinder radius={0.01} height={1.45} position={[0, 0.73, 0]} finish={metal} />
      <Shade top={0.15} bottom={0.22} height={0.28} position={[0, 1.5, 0]} mood={mood} />
      <LampGlow mood={mood} position={[0, 1.45, 0.1]} power={1.4} />
    </group>
  );
}

export function Pendant({ drop, metal = 'brass', mood, position, shape = 'globe' }: Placed & { drop: number; mood: Mood; metal?: string; shape?: 'globe' | 'cone' }) {
  return (
    <group position={position}>
      <Cylinder radius={0.045} height={0.02} position={[0, -0.01, 0]} finish={metal} />
      <Cylinder radius={0.004} height={drop} position={[0, -drop / 2, 0]} finish={metal} segments={8} />
      {shape === 'globe' ? (
        <mesh position={[0, -drop - 0.09, 0]}>
          <sphereGeometry args={[0.1, 32, 24]} />
          <Glow color="#ffdcae" strength={mood === 'evening' ? 1.7 : 1.05} />
        </mesh>
      ) : (
        <>
          <mesh castShadow position={[0, -drop - 0.07, 0]}>
            <cylinderGeometry args={[0.035, 0.15, 0.16, 40, 1, true]} />
            <Surface finish={metal} />
          </mesh>
          <mesh position={[0, -drop - 0.1, 0]}>
            <sphereGeometry args={[0.04, 20, 16]} />
            <Glow color="#ffdcae" strength={2} />
          </mesh>
        </>
      )}
      <LampGlow mood={mood} position={[0, -drop - 0.26, 0]} power={0.7} />
    </group>
  );
}

export function Artwork({ color, frame = 'brass', position, size, variant }: Placed & { size: [number, number]; variant: number; color: string; frame?: string }) {
  return (
    <group position={position}>
      <Box size={[size[0] + 0.03, size[1] + 0.03, 0.025]} finish={frame} />
      <mesh position={[0, 0, 0.0135]}>
        <planeGeometry args={size} />
        <meshStandardMaterial map={artTexture(variant, color)} roughness={0.85} />
      </mesh>
    </group>
  );
}

export function MirrorGlass() {
  return <meshPhysicalMaterial color="#cfd3d1" metalness={1} roughness={0.12} envMapIntensity={2.4} />;
}

export function Mirror({ frame = 'brass', position, radius = 0.42, shape = 'round' }: Placed & { radius?: number; frame?: string; shape?: 'round' | 'arch' }) {
  const arch = useMemo(() => {
    const outline = (r: number) => {
      const path = new THREE.Shape();
      path.moveTo(-r, -r * 1.5);
      path.lineTo(r, -r * 1.5);
      path.lineTo(r, r * 0.6);
      path.absarc(0, r * 0.6, r, 0, Math.PI, false);
      path.closePath();
      return path;
    };
    return { frame: outline(radius), glass: outline(radius - 0.022) };
  }, [radius]);

  return (
    <group position={position}>
      {shape === 'round' ? (
        <>
          <Cylinder radius={radius} height={0.03} rotation={[Math.PI / 2, 0, 0]} finish={frame} segments={72} />
          <mesh position={[0, 0, 0.017]}>
            <circleGeometry args={[radius - 0.02, 72]} />
            <MirrorGlass />
          </mesh>
        </>
      ) : (
        <>
          <mesh castShadow>
            <extrudeGeometry args={[arch.frame, { depth: 0.025, bevelEnabled: false, curveSegments: 40 }]} />
            <Surface finish={frame} />
          </mesh>
          <mesh position={[0, 0, 0.027]}>
            <shapeGeometry args={[arch.glass, 40]} />
            <MirrorGlass />
          </mesh>
        </>
      )}
    </group>
  );
}

export function Curtain({ color, height, position, rotation, width }: Placed & { width: number; height: number; color: string }) {
  return (
    <mesh castShadow receiveShadow geometry={curtainGeometry(width, height)} position={position} rotation={rotation}>
      <Fabric color={color} sheen={0.25} />
    </mesh>
  );
}

/** A window on a wall that faces +z; rotate the group for side walls. */
export function Window({ height, mood, position, rotation, width }: Placed & { width: number; height: number; mood: Mood }) {
  const day = mood === 'day';
  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0, 0, 0.004]}>
        <planeGeometry args={[width, height]} />
        <Glow color={day ? '#f4f3ea' : '#2c3440'} strength={day ? 1.25 : 0.8} />
      </mesh>
      {[-1, 0, 1].map((x) => <Box key={x} size={[0.045, height, 0.05]} position={[(x * width) / 2, 0, 0.02]} finish="black" />)}
      {[-1, 1].map((y) => <Box key={y} size={[width + 0.045, 0.045, 0.05]} position={[0, (y * height) / 2, 0.02]} finish="black" />)}
      {day ? <rectAreaLight color="#fff4e2" intensity={2.4} width={width} height={height} position={[0, 0, 0.1]} rotation={[0, Math.PI, 0]} /> : null}
    </group>
  );
}

export function Console({ finish, metal = 'brass', position, width }: Placed & { width: number; finish: string; metal?: string }) {
  const doors = Math.max(2, Math.round(width / 0.55));
  const door = width / doors;
  return (
    <group position={position}>
      <Box size={[width, 0.42, 0.4]} position={[0, 0.39, 0]} finish={finish} grain="horizontal" radius={0.008} />
      {Array.from({ length: doors }, (_, index) => {
        const x = -width / 2 + door * (index + 0.5);
        return (
          <group key={index}>
            <Box size={[door - 0.012, 0.37, 0.016]} position={[x, 0.39, 0.205]} finish={finish} grain="horizontal" offset={[0, index * 0.37]} />
            <Cylinder radius={0.012} height={0.02} rotation={[Math.PI / 2, 0, 0]} position={[x + (index % 2 ? -1 : 1) * (door / 2 - 0.06), 0.4, 0.222]} finish={metal} />
          </group>
        );
      })}
      {[-1, 1].flatMap((x) => [-1, 1].map((z) => <Cylinder key={`${x}${z}`} radius={0.014} height={0.18} position={[x * (width / 2 - 0.08), 0.09, z * 0.14]} finish={metal} />))}
    </group>
  );
}

export function Bed({ color, position }: Placed & { color: string }) {
  return (
    <group position={position}>
      <Box size={[1.9, 0.3, 2.05]} position={[0, 0.2, 1.05]} radius={0.04}><Fabric color={color} /></Box>
      <Box size={[1.9, 1.02, 0.12]} position={[0, 0.56, 0.05]} radius={0.05}><Fabric color={color} /></Box>
      <Box size={[1.8, 0.24, 1.95]} position={[0, 0.46, 1.08]} radius={0.09}><Fabric color="ivory" /></Box>
      <Box size={[1.9, 0.12, 1.25]} position={[0, 0.55, 1.45]} radius={0.055}><Fabric color="sand" /></Box>
      {[-1, 1].map((side) => (
        <group key={side}>
          <Box size={[0.68, 0.17, 0.42]} position={[side * 0.44, 0.67, 0.32]} rotation={[-0.45, 0, 0]} radius={0.08}><Fabric color="ivory" /></Box>
          <Box size={[0.55, 0.15, 0.36]} position={[side * 0.42, 0.7, 0.52]} rotation={[-0.55, 0, 0]} radius={0.07}><Fabric color={color} /></Box>
        </group>
      ))}
    </group>
  );
}

export function Bedside({ mood, position, wood }: Placed & { mood: Mood; wood: string }) {
  return (
    <group position={position}>
      <Box size={[0.48, 0.36, 0.4]} position={[0, 0.3, 0.22]} finish={wood} grain="horizontal" radius={0.008} />
      <Box size={[0.46, 0.005, 0.01]} position={[0, 0.3, 0.42]} finish="black" />
      <TableLamp position={[0, 0.48, 0.2]} mood={mood} base="ivory" />
    </group>
  );
}

export function Television({ position, width }: Placed & { width: number }) {
  return (
    <Box size={[width, width * 0.565, 0.03]} position={position} radius={0.006}>
      <meshPhysicalMaterial color="#0b0c0d" roughness={0.12} metalness={0.2} />
    </Box>
  );
}
