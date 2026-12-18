// Cámara en tres cuartos con ángulo fijo (sin rotación).
// Un dedo: tocar = caminar; arrastrar = desplazar la vista.
// Dos dedos: pellizcar para acercar o alejar, y arrastrar para desplazar la vista.
// En el ordenador: rueda del ratón para el zoom.
import { useEffect, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { setState, useAppState } from '../state';

const VIEW_DIR = new THREE.Vector3(14, 15, 14); // dirección y distancia fijas de la cámara
const HOME = new THREE.Vector3(0, 0, 0.6); // punto al que mira la vista general
const MAX_ZOOM_FACTOR = 3.5; // hasta 3,5 veces más cerca que la vista general
const PAN_LIMIT = 6; // el centro de la vista no sale del jardín

let gestureUntil = 0;
/** true mientras dura un gesto de dos dedos (y un instante después): los toques se ignoran. */
export function isGesturing(): boolean {
  return performance.now() < gestureUntil;
}

export function CameraRig() {
  const { camera, size, gl } = useThree();
  const { resetViewTick } = useAppState();
  const target = useRef(HOME.clone());
  const baseZoom = useRef(1);

  const apply = () => {
    const cam = camera as THREE.OrthographicCamera;
    target.current.x = THREE.MathUtils.clamp(target.current.x, -PAN_LIMIT, PAN_LIMIT);
    target.current.z = THREE.MathUtils.clamp(target.current.z, -PAN_LIMIT, PAN_LIMIT);
    cam.position.copy(target.current).add(VIEW_DIR);
    cam.lookAt(target.current);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    setState({
      viewZoomed: cam.zoom > baseZoom.current * 1.05 || target.current.distanceTo(HOME) > 0.2,
    });
  };

  // Vista general: todo el jardín cabe en pantalla.
  useEffect(() => {
    const cam = camera as THREE.OrthographicCamera;
    baseZoom.current = Math.min(size.width / 20.6, size.height / 15);
    cam.zoom = baseZoom.current;
    target.current.copy(HOME);
    apply();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [camera, size, resetViewTick]);

  useEffect(() => {
    const el = gl.domElement;
    const cam = camera as THREE.OrthographicCamera;
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const ray = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const hit = new THREE.Vector3();

    // Punto del suelo que hay bajo una posición de la pantalla.
    const groundAt = (clientX: number, clientY: number) => {
      const r = el.getBoundingClientRect();
      ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, cam);
      return ray.ray.intersectPlane(plane, hit) ? hit.clone() : null;
    };

    // Cambia el zoom manteniendo fijo el punto del suelo bajo (x, y).
    const zoomAround = (newZoom: number, x: number, y: number) => {
      const before = groundAt(x, y);
      cam.zoom = THREE.MathUtils.clamp(newZoom, baseZoom.current, baseZoom.current * MAX_ZOOM_FACTOR);
      apply();
      const after = groundAt(x, y);
      if (before && after) {
        target.current.add(before.sub(after));
        apply();
      }
    };

    const pts = new Map<number, { x: number; y: number }>();
    let last: { dist: number; mx: number; my: number } | null = null;

    const pinchState = () => {
      const [a, b] = [...pts.values()];
      return { dist: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
    };

    // Arrastre con un dedo (o con el ratón): a partir de 8 px deja de ser un toque.
    let drag: { id: number; sx: number; sy: number; x: number; y: number; active: boolean } | null = null;
    const DRAG_THRESHOLD = 8;

    const down = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 1) {
        drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, x: e.clientX, y: e.clientY, active: false };
      } else if (pts.size === 2) {
        drag = null;
        last = pinchState();
        gestureUntil = Infinity;
      }
    };
    const move = (e: PointerEvent) => {
      if (!pts.has(e.pointerId)) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 1 && drag && drag.id === e.pointerId) {
        if (!drag.active && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > DRAG_THRESHOLD) {
          drag.active = true;
          gestureUntil = Infinity;
        }
        if (drag.active) {
          const from = groundAt(drag.x, drag.y);
          const to = groundAt(e.clientX, e.clientY);
          if (from && to) {
            target.current.add(from.sub(to));
            apply();
          }
        }
        drag.x = e.clientX;
        drag.y = e.clientY;
        return;
      }
      if (pts.size !== 2 || !last) return;
      const now = pinchState();
      // Desplazar: el punto del suelo bajo los dedos acompaña al movimiento.
      const from = groundAt(last.mx, last.my);
      const to = groundAt(now.mx, now.my);
      if (from && to) {
        target.current.add(from.sub(to));
        apply();
      }
      // Acercar o alejar alrededor del punto medio entre los dedos.
      if (last.dist > 0) zoomAround(cam.zoom * (now.dist / last.dist), now.mx, now.my);
      last = now;
    };
    const up = (e: PointerEvent) => {
      if (!pts.delete(e.pointerId)) return;
      if (pts.size < 2) last = null;
      if (drag && drag.id === e.pointerId) drag = null;
      if (pts.size === 0 && gestureUntil === Infinity) gestureUntil = performance.now() + 250;
    };
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      zoomAround(cam.zoom * Math.exp(-e.deltaY * 0.0015), e.clientX, e.clientY);
    };

    el.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    el.addEventListener('wheel', wheel, { passive: false });
    return () => {
      el.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      el.removeEventListener('wheel', wheel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [camera, gl]);

  return null;
}
