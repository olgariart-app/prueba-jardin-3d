// Escena 3D completa: cámara fija, luces, jardín, personaje y tap-to-move.
import { Suspense, useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { Ground, House, Plants, Plots } from './Garden';
import { CharacterModel } from './Character';
import { PLOTS, START_POSITION, type Vec2 } from './layout';
import { findPath, isWalkable, nearestWalkable } from './navigation';
import { getState, setState, useAppState } from '../state';
import { save } from '../storage';

const SPEED = 2.2; // unidades por segundo

/** Cámara fija en tres cuartos, sin rotación. Ajusta el zoom para ver todo el jardín. */
function FixedCamera() {
  const { camera, size } = useThree();
  useEffect(() => {
    const cam = camera as THREE.OrthographicCamera;
    cam.position.set(14, 15, 14);
    cam.lookAt(0, 0, 0.6);
    cam.zoom = Math.min(size.width / 20.6, size.height / 15);
    cam.updateProjectionMatrix();
  }, [camera, size]);
  return null;
}

/** Mide fotogramas por segundo y coste de dibujo para el panel de diagnóstico. */
function Stats() {
  const gl = useThree((s) => s.gl);
  const acc = useRef({ frames: 0, time: 0, worst: 0 });
  useFrame((_, dt) => {
    const a = acc.current;
    a.frames++;
    a.time += dt;
    a.worst = Math.max(a.worst, dt);
    if (a.time >= 1) {
      setState({
        fps: Math.round(a.frames / a.time),
        fpsMin: Math.round(1 / a.worst),
        drawCalls: gl.info.render.calls,
        triangles: gl.info.render.triangles,
        dpr: gl.getPixelRatio(),
      });
      a.frames = 0;
      a.time = 0;
      a.worst = 0;
    }
  });
  return null;
}

function TapMarker({ at, stamp }: { at: Vec2 | null; stamp: number }) {
  const ref = useRef<THREE.Mesh>(null);
  const t = useRef(0);
  useEffect(() => {
    t.current = 0;
  }, [stamp]);
  useFrame((_, dt) => {
    const m = ref.current;
    if (!m || !at) return;
    t.current += dt;
    const k = Math.min(1, t.current / 0.6);
    m.scale.setScalar(0.6 + k * 0.6);
    (m.material as THREE.MeshBasicMaterial).opacity = 0.8 * (1 - k);
  });
  if (!at) return null;
  return (
    <mesh ref={ref} position={[at.x, 0.02, at.z]} rotation-x={-Math.PI / 2}>
      <ringGeometry args={[0.22, 0.3, 32]} />
      <meshBasicMaterial color="#fff6e5" transparent opacity={0.8} depthWrite={false} />
    </mesh>
  );
}

type Walk = { points: Vec2[]; onArrive?: () => void };

function Player({ initial, walk }: { initial: Vec2; walk: Walk | null }) {
  const ref = useRef<THREE.Group>(null);
  const pos = useRef(new THREE.Vector3(initial.x, 0, initial.z));
  const queue = useRef<Vec2[]>([]);
  const arrive = useRef<(() => void) | undefined>(undefined);
  const heading = useRef(0);
  const phase = useRef(0);

  useEffect(() => {
    pos.current.set(initial.x, 0, initial.z);
  }, [initial]);

  useEffect(() => {
    if (!walk) return;
    queue.current = [...walk.points];
    arrive.current = walk.onArrive;
  }, [walk]);

  useFrame((_, rawDt) => {
    const g = ref.current;
    if (!g) return;
    const dt = Math.min(rawDt, 0.1);
    let moving = false;
    const next = queue.current[0];
    if (next) {
      const dx = next.x - pos.current.x;
      const dz = next.z - pos.current.z;
      const dist = Math.hypot(dx, dz);
      const step = SPEED * dt;
      if (dist <= step) {
        pos.current.set(next.x, 0, next.z);
        queue.current.shift();
        if (!queue.current.length) {
          const cb = arrive.current;
          arrive.current = undefined;
          const p = { x: pos.current.x, z: pos.current.z };
          setState({ restoredFrom: null });
          cb?.(); // primero la interacción (si la hay), después se guarda todo junto
          void save({ position: p, interactions: getState().interactions, savedAt: new Date().toISOString() })
            .then(() => setState({ savedAt: new Date().toLocaleTimeString('es-ES') }))
            .catch(() => setState({ savedAt: 'error al guardar' }));
        }
      } else {
        pos.current.x += (dx / dist) * step;
        pos.current.z += (dz / dist) * step;
      }
      if (dist > 0.001) {
        const target = Math.atan2(dx, dz);
        let diff = target - heading.current;
        diff = Math.atan2(Math.sin(diff), Math.cos(diff));
        heading.current += diff * Math.min(1, dt * 12);
      }
      moving = true;
    }
    phase.current += dt * (moving ? 14 : 3);
    const bob = moving ? Math.abs(Math.sin(phase.current)) * 0.07 : Math.sin(phase.current) * 0.01;
    g.position.set(pos.current.x, bob, pos.current.z);
    g.rotation.set(0, heading.current, moving ? Math.sin(phase.current) * 0.06 : 0);
  });

  return (
    <group ref={ref}>
      <CharacterModel />
      {/* Sombra de contacto suave */}
      <mesh position={[0, 0.011, 0]} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[0.28, 24]} />
        <meshBasicMaterial color="#3b3326" transparent opacity={0.25} depthWrite={false} />
      </mesh>
    </group>
  );
}

/** Ganchos para las pruebas automáticas (solo lectura; no afectan al uso normal). */
function TestHooks() {
  const { camera, size } = useThree();
  useEffect(() => {
    (window as unknown as { __prueba: unknown }).__prueba = {
      player: () => getPlayerPosition(),
      isWalkable,
      toScreen: (x: number, z: number) => {
        const v = new THREE.Vector3(x, 0, z).project(camera);
        return { x: ((v.x + 1) / 2) * size.width, y: ((1 - v.y) / 2) * size.height };
      },
    };
  }, [camera, size]);
  return null;
}

function Scene({ initial }: { initial: Vec2 }) {
  const [walk, setWalk] = useState<Walk | null>(null);
  const [marker, setMarker] = useState<{ at: Vec2 | null; stamp: number }>({ at: null, stamp: 0 });
  const goTo = (target: Vec2, onArrive?: () => void) => {
    const from = getPlayerPosition() ?? initial;
    const points = findPath(from, target);
    if (!points.length) return;
    const end = points[points.length - 1];
    setMarker((m) => ({ at: end, stamp: m.stamp + 1 }));
    setWalk({ points, onArrive });
  };

  const onTapGround = (e: ThreeEvent<MouseEvent>) => {
    setState({ activePlot: null });
    goTo({ x: e.point.x, z: e.point.z });
  };

  const onTapPlot = (id: string) => {
    const plot = PLOTS.find((p) => p.id === id);
    if (!plot) return;
    const from = getPlayerPosition() ?? initial;
    const spot = nearestWalkable(plot.center, from);
    if (!spot) return;
    setState({ activePlot: null });
    goTo(spot, () => {
      setState({ activePlot: id, interactions: getState().interactions + 1 });
    });
  };

  return (
    <>
      <FixedCamera />
      <Stats />
      <TestHooks />
      <hemisphereLight args={['#fff3dc', '#7d8f62', 0.9]} />
      <directionalLight
        position={[6, 12, 4]}
        intensity={1.6}
        color="#ffe2b8"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-10}
        shadow-camera-right={10}
        shadow-camera-top={10}
        shadow-camera-bottom={-10}
        shadow-bias={-0.0005}
      />
      <Ground onTap={onTapGround} />
      <House />
      <Plants />
      <Plots active={useActivePlot()} onTapPlot={onTapPlot} />
      <TapMarker at={marker.at} stamp={marker.stamp} />
      <Suspense fallback={null}>
        <PlayerTracker initial={initial} walk={walk} />
      </Suspense>
    </>
  );
}

// --- Seguimiento de la posición del personaje para calcular rutas nuevas ---
let playerObject: THREE.Object3D | null = null;
function getPlayerPosition(): Vec2 | null {
  return playerObject ? { x: playerObject.position.x, z: playerObject.position.z } : null;
}
function PlayerTracker(props: { initial: Vec2; walk: Walk | null }) {
  const holder = useRef<THREE.Group>(null);
  useFrame(() => {
    playerObject = holder.current?.children[0] ?? null;
  });
  return (
    <group ref={holder}>
      <Player {...props} />
    </group>
  );
}

function useActivePlot() {
  return useAppState().activePlot;
}

export function World({ initial }: { initial: Vec2 | null }) {
  return (
    <Canvas
      orthographic
      shadows
      dpr={[1, 2]}
      camera={{ near: 0.1, far: 100, position: [14, 15, 14] }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        gl.setClearColor('#f3ece0');
        const canvas = gl.domElement;
        canvas.addEventListener('webglcontextlost', () =>
          setState({ contextLost: getState().contextLost + 1 }),
        );
      }}
      style={{ touchAction: 'none' }}
    >
      <Scene initial={initial ?? START_POSITION} />
    </Canvas>
  );
}
