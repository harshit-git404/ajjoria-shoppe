import type { StudioConfig } from '../data/types';
import { Vase } from '../engine/furniture';
import { Box, Cylinder, Fabric, Glow, Surface, Turned, type Vec3 } from '../engine/parts';
import Stage, { type Mood } from '../engine/stage';
import { getFinish } from '../materials/finishes';

const [w, h, d] = [0.44, 0.17, 0.32];

function RibbonSurface({ finish }: { finish: string }) {
  return finish === 'brass' ? <Surface finish="brass" /> : <Fabric color={finish} sheen={1} />;
}

function Bow({ finish, position }: { finish: string; position: Vec3 }) {
  return (
    <group position={position}>
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh castShadow position={[side * 0.055, 0.022, 0]} rotation={[0, 0, side * 0.35]} scale={[1.5, 0.75, 1]}>
            <cylinderGeometry args={[0.034, 0.034, 0.034, 32, 1, true]} />
            <RibbonSurface finish={finish} />
          </mesh>
          <Box size={[0.13, 0.002, 0.026]} position={[side * 0.075, 0.006, 0.04]} rotation={[0, side * -0.6, side * -0.03]} radius={0}><RibbonSurface finish={finish} /></Box>
        </group>
      ))}
      <Box size={[0.034, 0.03, 0.036]} position={[0, 0.016, 0]} radius={0.012}><RibbonSurface finish={finish} /></Box>
    </group>
  );
}

/** Crinkled paper strips. A fixed formula scatters them, so the box looks the same on every visit. */
function Filler({ finish }: { finish: string }) {
  return Array.from({ length: 150 }, (_, index) => {
    const x = (((index * 0.618) % 1) - 0.5) * (w - 0.07);
    const z = (((index * 0.382 + index * index * 0.013) % 1) - 0.5) * (d - 0.07);
    return (
      <Box key={index} size={[0.055, 0.0015, 0.006]} radius={0} position={[x, h - 0.055 + ((index * 7) % 10) * 0.0016, z]} rotation={[((index % 5) - 2) * 0.13, index * 1.3, ((index % 7) - 3) * 0.1]}>
        <meshStandardMaterial color={getFinish(finish).color} roughness={0.9} />
      </Box>
    );
  });
}

function Candle({ color, mood, position }: { position: Vec3; color: string; mood: Mood }) {
  return (
    <group position={position}>
      <Cylinder radius={0.042} height={0.085} position={[0, 0.042, 0]} finish={color}><Surface finish={color} gloss="satin" /></Cylinder>
      <Cylinder radius={0.037} height={0.004} position={[0, 0.086, 0]} finish="ivory" />
      <Cylinder radius={0.001} height={0.014} position={[0, 0.094, 0]} finish="black" segments={6} />
      <mesh position={[0, 0.108, 0]} scale={[0.6, 1.5, 0.6]}><sphereGeometry args={[0.007, 16, 16]} /><Glow color="#ffb558" strength={3} /></mesh>
      <pointLight color="#ffb566" intensity={mood === 'evening' ? 0.35 : 0.04} distance={1.4} position={[0, 0.15, 0]} />
    </group>
  );
}

function Cup({ color, position }: { position: Vec3; color: string }) {
  return (
    <group position={position}>
      <Cylinder radius={0.052} height={0.006} position={[0, 0.003, 0]} finish={color} />
      <Turned position={[0, 0.006, 0]} points={[[0.001, 0.001], [0.024, 0.002], [0.036, 0.03], [0.038, 0.056], [0.035, 0.056], [0.032, 0.03], [0.001, 0.008]]}><Surface finish={color} gloss="satin" /></Turned>
      <mesh castShadow position={[0.043, 0.036, 0]}><torusGeometry args={[0.013, 0.0032, 10, 24]} /><Surface finish={color} gloss="satin" /></mesh>
    </group>
  );
}

function Contents({ config }: { config: StudioConfig }) {
  const level = h - 0.05;
  const mood = config.mood as Mood;
  if (config.contents === 'tea') {
    return (
      <group position={[0, level, 0]}>
        <Cup color={config.object} position={[-0.14, 0, 0.06]} />
        <Cup color={config.object} position={[-0.14, 0, -0.07]} />
        <Cylinder radius={0.05} height={0.12} position={[0.01, 0.05, -0.05]} finish="brass" />
        <Cylinder radius={0.0505} height={0.05} position={[0.01, 0.045, -0.05]} finish={config.object} />
        <Box size={[0.13, 0.035, 0.22]} position={[0.13, 0.017, 0]} radius={0.012}><Fabric color="sage" /></Box>
        <Box size={[0.09, 0.003, 0.06]} position={[0.0, 0.012, 0.08]} rotation={[0.1, 0.2, 0]} finish="ivory" />
      </group>
    );
  }
  if (config.contents === 'desk') {
    return (
      <group position={[0, level, 0]}>
        <Box size={[0.16, 0.022, 0.22]} position={[-0.1, 0.012, 0]} rotation={[0, 0.06, 0]} radius={0.004} finish={config.object} gloss="matte" />
        <Box size={[0.162, 0.0235, 0.012]} position={[-0.1, 0.012, 0.03]} rotation={[0, 0.06, 0]} finish="brass" />
        <Box size={[0.15, 0.018, 0.09]} position={[0.1, 0.01, -0.07]} finish="oak" grain="horizontal" radius={0.006} />
        <Cylinder radius={0.0055} height={0.14} position={[0.1, 0.026, -0.07]} rotation={[0, 0, Math.PI / 2]} finish="brass" />
        <Candle color="ivory" mood={mood} position={[0.1, 0, 0.07]} />
      </group>
    );
  }
  return (
    <group position={[0, level, 0]}>
      <Vase color={config.object} scale={0.44} position={[-0.12, 0, -0.02]} />
      <Candle color={config.object} mood={mood} position={[0.03, 0, 0.06]} />
      <Turned position={[0.13, 0.002, -0.03]} points={[[0.001, 0.004], [0.02, 0.002], [0.055, 0.03], [0.064, 0.048], [0.059, 0.048], [0.02, 0.01], [0.001, 0.009]]}><Surface finish="brass" /></Turned>
      <Box size={[0.09, 0.003, 0.06]} position={[0.13, 0.014, 0.1]} rotation={[0.12, -0.2, 0]} finish="ivory" />
    </group>
  );
}

export default function GiftingScene({ config }: { config: StudioConfig }) {
  const open = config.lid === 'open';
  const wall = 0.012;
  const mood = config.mood as Mood;
  const lid = (
    <group>
      <Box size={[w + 0.014, 0.045, d + 0.014]} finish={config.box} gloss="matte" radius={0.004} />
      <Box size={[0.026, 0.0465, d + 0.017]} finish={config.ribbon} radius={0}><RibbonSurface finish={config.ribbon} /></Box>
      <Box size={[w + 0.017, 0.0465, 0.026]} finish={config.ribbon} radius={0}><RibbonSurface finish={config.ribbon} /></Box>
      <Bow finish={config.ribbon} position={[0, 0.0235, 0]} />
    </group>
  );

  return (
    <Stage label="3D preview of your gift box" mood={mood} span={3} view={{ target: [open ? 0.07 : 0, 0.13, 0], direction: [0.42, 0.62, 1], frame: [open ? 0.95 : 0.9, open ? 0.56 : 0.66], azimuth: 1, polar: [0.7, 1.45] }}>
      <Box size={[5, 0.06, 3]} position={[0, -0.03, 0.2]} finish="travertine" radius={0} />
      <Box size={[5, 3, 0.05]} position={[0, 1.4, -1.1]} finish="sand" gloss="matte" radius={0} />

      <group rotation={[0, -0.12, 0]}>
        <Box size={[w, wall, d]} position={[0, wall / 2, 0]} finish={config.box} gloss="matte" />
        {[-1, 1].map((side) => (
          <group key={side}>
            <Box size={[w, h, wall]} position={[0, h / 2, (side * (d - wall)) / 2]} finish={config.box} gloss="matte" />
            <Box size={[wall, h, d]} position={[(side * (w - wall)) / 2, h / 2, 0]} finish={config.box} gloss="matte" />
          </group>
        ))}
        <Box size={[w - 0.03, 0.01, d - 0.03]} position={[0, h - 0.062, 0]} finish={config.filler} gloss="matte" />
        {open ? (
          <>
            <Filler finish={config.filler} />
            <Contents config={config} />
          </>
        ) : (
          <group position={[0, h + 0.006, 0]}>{lid}</group>
        )}
      </group>
      {open ? <group position={[0.37, 0.165, -0.12]} rotation={[0.18, -0.3, -1.12]}>{lid}</group> : null}
      <Vase stems color={config.object} scale={0.95} position={[-0.47, 0, -0.4]} />
    </Stage>
  );
}
