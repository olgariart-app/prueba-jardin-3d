// Disposición del jardín: solo datos, sin nada de 3D.
// La escena los dibuja y la navegación los usa para saber por dónde se puede andar.

export type Vec2 = { x: number; z: number };

export const WORLD_SIZE = 14; // el suelo va de -7 a 7 en x y en z
export const WALK_LIMIT = 6.4; // el personaje no sale de este cuadrado
export const CHARACTER_RADIUS = 0.3;

export type RectObstacle = { kind: 'rect'; id: string; center: Vec2; w: number; d: number };
export type CircleObstacle = { kind: 'circle'; id: string; center: Vec2; r: number };
export type Obstacle = RectObstacle | CircleObstacle;

export const HOUSE = { center: { x: -3.6, z: -3.6 }, w: 3.2, d: 3, height: 1.9 };

export const PLOTS = [
  { id: 'parcela-1', center: { x: 0.4, z: 3.4 }, size: 1.4 },
  { id: 'parcela-2', center: { x: 2.4, z: 3.4 }, size: 1.4 },
  { id: 'parcela-3', center: { x: 4.4, z: 3.4 }, size: 1.4 },
] as const;

export type PlantKind = 'arbol' | 'arbusto' | 'flor';
export type Plant = { kind: PlantKind; center: Vec2; scale: number; tint: number };

// 4 árboles, 8 arbustos y 10 grupos de flores (22 plantas).
export const PLANTS: Plant[] = [
  { kind: 'arbol', center: { x: 4.6, z: -4.4 }, scale: 1.1, tint: 0 },
  { kind: 'arbol', center: { x: 5.6, z: -1.4 }, scale: 0.9, tint: 1 },
  { kind: 'arbol', center: { x: -5.6, z: 3.4 }, scale: 1.0, tint: 2 },
  { kind: 'arbol', center: { x: 1.2, z: -5.6 }, scale: 0.95, tint: 1 },
  { kind: 'arbusto', center: { x: -1.4, z: -5.8 }, scale: 1, tint: 0 },
  { kind: 'arbusto', center: { x: -6.0, z: -0.6 }, scale: 0.9, tint: 1 },
  { kind: 'arbusto', center: { x: -4.2, z: 5.8 }, scale: 1.1, tint: 2 },
  { kind: 'arbusto', center: { x: 6.0, z: 1.2 }, scale: 0.8, tint: 0 },
  { kind: 'arbusto', center: { x: 2.8, z: -2.6 }, scale: 0.9, tint: 2 },
  { kind: 'arbusto', center: { x: -1.6, z: 5.6 }, scale: 0.8, tint: 1 },
  { kind: 'arbusto', center: { x: 6.0, z: 5.8 }, scale: 1, tint: 0 },
  { kind: 'arbusto', center: { x: -1.6, z: -1.6 }, scale: 0.7, tint: 1 },
  { kind: 'flor', center: { x: -1.8, z: -3.4 }, scale: 1, tint: 0 },
  { kind: 'flor', center: { x: -5.6, z: -5.8 }, scale: 1, tint: 1 },
  { kind: 'flor', center: { x: 0.6, z: 1.6 }, scale: 1, tint: 2 },
  { kind: 'flor', center: { x: 3.6, z: 1.6 }, scale: 1, tint: 0 },
  { kind: 'flor', center: { x: 5.8, z: 3.4 }, scale: 1, tint: 1 },
  { kind: 'flor', center: { x: -3.2, z: 1.2 }, scale: 1, tint: 2 },
  { kind: 'flor', center: { x: 4.0, z: -0.4 }, scale: 1, tint: 1 },
  { kind: 'flor', center: { x: -6.0, z: 1.8 }, scale: 1, tint: 0 },
  { kind: 'flor', center: { x: 1.0, z: 5.8 }, scale: 1, tint: 2 },
  { kind: 'flor', center: { x: -0.2, z: -3.0 }, scale: 1, tint: 0 },
];

// Camino de tierra (solo visual): de la puerta de la casa a las parcelas.
export const PATH_SEGMENTS: { from: Vec2; to: Vec2 }[] = [
  { from: { x: -3.6, z: -2.0 }, to: { x: -3.6, z: 1.9 } },
  { from: { x: -3.6, z: 1.9 }, to: { x: 5.2, z: 1.9 } },
];

export const START_POSITION: Vec2 = { x: -2.2, z: 0.6 };

export const OBSTACLES: Obstacle[] = [
  { kind: 'rect', id: 'casa', center: HOUSE.center, w: HOUSE.w, d: HOUSE.d },
  ...PLOTS.map((p): Obstacle => ({ kind: 'rect', id: p.id, center: p.center, w: p.size, d: p.size })),
  ...PLANTS.filter((p) => p.kind !== 'flor').map(
    (p, i): Obstacle => ({
      kind: 'circle',
      id: `planta-${i}`,
      center: p.center,
      r: (p.kind === 'arbol' ? 0.55 : 0.4) * p.scale,
    }),
  ),
];
