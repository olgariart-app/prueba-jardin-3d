// Navegación tap-to-move: cuadrícula de casillas libres/bloqueadas + búsqueda A*.
// Lógica pura: no depende de React ni de Three.js.
import { CHARACTER_RADIUS, OBSTACLES, WALK_LIMIT, WORLD_SIZE, type Obstacle, type Vec2 } from './layout';

const CELL = 0.25;
const HALF = WORLD_SIZE / 2;
const N = Math.round(WORLD_SIZE / CELL);

function cellCenter(i: number): number {
  return -HALF + (i + 0.5) * CELL;
}
function toCell(v: number): number {
  return Math.min(N - 1, Math.max(0, Math.floor((v + HALF) / CELL)));
}

function hits(o: Obstacle, x: number, z: number, pad: number): boolean {
  if (o.kind === 'circle') {
    const dx = x - o.center.x;
    const dz = z - o.center.z;
    return dx * dx + dz * dz < (o.r + pad) * (o.r + pad);
  }
  return Math.abs(x - o.center.x) < o.w / 2 + pad && Math.abs(z - o.center.z) < o.d / 2 + pad;
}

// true = bloqueada
const blocked = new Uint8Array(N * N);
for (let ix = 0; ix < N; ix++) {
  for (let iz = 0; iz < N; iz++) {
    const x = cellCenter(ix);
    const z = cellCenter(iz);
    const outside = Math.abs(x) > WALK_LIMIT || Math.abs(z) > WALK_LIMIT;
    blocked[ix * N + iz] = outside || OBSTACLES.some((o) => hits(o, x, z, CHARACTER_RADIUS)) ? 1 : 0;
  }
}

export function isWalkable(p: Vec2): boolean {
  return blocked[toCell(p.x) * N + toCell(p.z)] === 0;
}

/** Casilla libre más cercana a un punto (por si se toca dentro de un obstáculo). */
export function nearestWalkable(p: Vec2, from?: Vec2): Vec2 | null {
  const cx = toCell(p.x);
  const cz = toCell(p.z);
  let best: Vec2 | null = null;
  let bestScore = Infinity;
  for (let r = 0; r < N; r++) {
    for (let ix = cx - r; ix <= cx + r; ix++) {
      for (let iz = cz - r; iz <= cz + r; iz++) {
        if (Math.max(Math.abs(ix - cx), Math.abs(iz - cz)) !== r) continue;
        if (ix < 0 || iz < 0 || ix >= N || iz >= N || blocked[ix * N + iz]) continue;
        const q = { x: cellCenter(ix), z: cellCenter(iz) };
        // Entre casillas igual de cercanas al objetivo, preferir la más cercana al personaje.
        const dTarget = Math.hypot(q.x - p.x, q.z - p.z);
        const dFrom = from ? Math.hypot(q.x - from.x, q.z - from.z) : 0;
        const score = dTarget * 10 + dFrom * 0.01;
        if (score < bestScore) {
          bestScore = score;
          best = q;
        }
      }
    }
    if (best) return best;
  }
  return null;
}

function lineIsClear(a: Vec2, b: Vec2): boolean {
  const steps = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / (CELL / 3));
  for (let s = 0; s <= steps; s++) {
    const t = steps === 0 ? 0 : s / steps;
    if (!isWalkable({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t })) return false;
  }
  return true;
}

/**
 * Devuelve los puntos por los que debe pasar el personaje para ir de `from` a `to`,
 * rodeando obstáculos. Lista vacía si no hay camino.
 */
export function findPath(from: Vec2, to: Vec2): Vec2[] {
  const goal = isWalkable(to) ? to : nearestWalkable(to, from);
  if (!goal) return [];
  const start = isWalkable(from) ? from : nearestWalkable(from);
  if (!start) return [];
  if (lineIsClear(start, goal)) return [goal];

  const sIdx = toCell(start.x) * N + toCell(start.z);
  const gIdx = toCell(goal.x) * N + toCell(goal.z);
  const g = new Float32Array(N * N).fill(Infinity);
  const came = new Int32Array(N * N).fill(-1);
  const closed = new Uint8Array(N * N);
  const open: number[] = [sIdx];
  const f = new Float32Array(N * N).fill(Infinity);
  const h = (i: number) => {
    const dx = Math.abs(Math.floor(i / N) - Math.floor(gIdx / N));
    const dz = Math.abs((i % N) - (gIdx % N));
    return Math.max(dx, dz) + (Math.SQRT2 - 1) * Math.min(dx, dz);
  };
  g[sIdx] = 0;
  f[sIdx] = h(sIdx);

  while (open.length) {
    let bi = 0;
    for (let k = 1; k < open.length; k++) if (f[open[k]] < f[open[bi]]) bi = k;
    const cur = open.splice(bi, 1)[0];
    if (cur === gIdx) break;
    closed[cur] = 1;
    const cx = Math.floor(cur / N);
    const cz = cur % N;
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        if (!dx && !dz) continue;
        const nx = cx + dx;
        const nz = cz + dz;
        if (nx < 0 || nz < 0 || nx >= N || nz >= N) continue;
        const ni = nx * N + nz;
        if (blocked[ni] || closed[ni]) continue;
        // Sin atajos por las esquinas de los obstáculos.
        if (dx && dz && (blocked[nx * N + cz] || blocked[cx * N + nz])) continue;
        const cost = g[cur] + (dx && dz ? Math.SQRT2 : 1);
        if (cost < g[ni]) {
          g[ni] = cost;
          f[ni] = cost + h(ni);
          came[ni] = cur;
          if (!open.includes(ni)) open.push(ni);
        }
      }
    }
  }
  if (came[gIdx] === -1) return [];

  const cells: Vec2[] = [];
  for (let i = gIdx; i !== sIdx && i !== -1; i = came[i]) {
    cells.push({ x: cellCenter(Math.floor(i / N)), z: cellCenter(i % N) });
  }
  cells.reverse();
  cells[cells.length - 1] = goal;

  // Suavizado: saltar puntos intermedios cuando hay línea recta libre.
  const out: Vec2[] = [];
  let anchor = start;
  let k = 0;
  while (k < cells.length) {
    let far = k;
    for (let j = cells.length - 1; j > k; j--) {
      if (lineIsClear(anchor, cells[j])) {
        far = j;
        break;
      }
    }
    out.push(cells[far]);
    anchor = cells[far];
    k = far + 1;
  }
  return out;
}
