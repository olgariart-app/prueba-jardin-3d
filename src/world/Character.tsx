// Personaje provisional cargado desde un archivo GLB.
// Cambiar el personaje por el definitivo = cambiar MODEL_URL.
import { forwardRef, useEffect, useMemo } from 'react';
import { useLoader } from '@react-three/fiber';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { Group, Mesh } from 'three';
import { setState } from '../state';

export const MODEL_URL = `${import.meta.env.BASE_URL}models/personaje.glb`;

export const CharacterModel = forwardRef<Group>(function CharacterModel(_, ref) {
  const gltf = useLoader(GLTFLoader, MODEL_URL);
  const scene = useMemo(() => {
    const s = gltf.scene.clone(true);
    s.traverse((o) => {
      const m = o as Mesh;
      if (m.isMesh) m.castShadow = true;
    });
    return s;
  }, [gltf]);

  useEffect(() => {
    setState({ modelLoaded: true });
  }, []);

  return (
    <group ref={ref}>
      <primitive object={scene} />
    </group>
  );
});
