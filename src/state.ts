// Estado compartido mínimo entre la escena 3D y los paneles 2D.
import { useSyncExternalStore } from 'react';
import type { Vec2 } from './world/layout';

export type AppState = {
  fps: number;
  fpsMin: number;
  drawCalls: number;
  triangles: number;
  dpr: number;
  contextLost: number;
  modelLoaded: boolean;
  persisted: boolean | null;
  savedAt: string | null;
  restoredFrom: Vec2 | null;
  interactions: number;
  activePlot: string | null;
  online: boolean;
  viewZoomed: boolean;
  resetViewTick: number;
};

let state: AppState = {
  fps: 0,
  fpsMin: 0,
  drawCalls: 0,
  triangles: 0,
  dpr: 1,
  contextLost: 0,
  modelLoaded: false,
  persisted: null,
  savedAt: null,
  restoredFrom: null,
  interactions: 0,
  activePlot: null,
  online: typeof navigator === 'undefined' ? true : navigator.onLine,
  viewZoomed: false,
  resetViewTick: 0,
};

const listeners = new Set<() => void>();

export function setState(patch: Partial<AppState>): void {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

export function getState(): AppState {
  return state;
}

export function useAppState(): AppState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
  );
}
