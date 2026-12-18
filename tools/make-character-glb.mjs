// Genera public/models/personaje.glb: un personaje chibi provisional
// (cabeza grande, cuerpo pequeño) hecho con formas simples.
// Sirve para comprobar que la app carga modelos 3D desde archivo,
// igual que cargará los modelos definitivos más adelante.
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { mkdirSync, writeFileSync } from 'node:fs';

// GLTFExporter usa FileReader para el formato binario; Node no lo trae.
globalThis.FileReader = class {
  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then((buf) => {
      this.result = buf;
      this.onloadend?.();
    });
  }
  readAsDataURL(blob) {
    blob.arrayBuffer().then((buf) => {
      this.result = `data:${blob.type};base64,${Buffer.from(buf).toString('base64')}`;
      this.onloadend?.();
    });
  }
};

const mat = (color, roughness = 0.8) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness: 0 });

const skin = mat('#f2c9a5');
const shirt = mat('#c8714e'); // terracota
const pants = mat('#6b7f5e'); // salvia oscuro
const hair = mat('#5a3a28');
const eye = mat('#2b211c', 0.4);
const cheek = mat('#e8a08a');

const root = new THREE.Group();
root.name = 'Personaje';

// Piernas
for (const x of [-0.09, 0.09]) {
  const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.22, 12), pants);
  leg.position.set(x, 0.11, 0);
  leg.name = 'Pierna';
  root.add(leg);
}

// Cuerpo
const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.16, 6, 16), shirt);
body.position.set(0, 0.42, 0);
body.name = 'Cuerpo';
root.add(body);

// Brazos
for (const x of [-0.22, 0.22]) {
  const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.14, 4, 10), shirt);
  arm.position.set(x, 0.42, 0);
  arm.rotation.z = x > 0 ? 0.25 : -0.25;
  arm.name = 'Brazo';
  root.add(arm);
}

// Cabeza grande
const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 32, 24), skin);
head.position.set(0, 0.86, 0);
head.name = 'Cabeza';
root.add(head);

// Pelo (casquete)
const hairMesh = new THREE.Mesh(
  new THREE.SphereGeometry(0.315, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.55),
  hair,
);
hairMesh.position.copy(head.position);
hairMesh.rotation.x = -0.25;
hairMesh.name = 'Pelo';
root.add(hairMesh);

// Ojos y mejillas (mirando hacia +Z)
for (const x of [-0.1, 0.1]) {
  const e = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8), eye);
  e.position.set(x, 0.86, 0.275);
  e.name = 'Ojo';
  root.add(e);
  const c = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 8), cheek);
  c.position.set(x * 1.6, 0.8, 0.245);
  c.scale.set(1, 0.6, 0.4);
  c.name = 'Mejilla';
  root.add(c);
}

const exporter = new GLTFExporter();
const glb = await exporter.parseAsync(root, { binary: true });
mkdirSync('public/models', { recursive: true });
writeFileSync('public/models/personaje.glb', Buffer.from(glb));
console.log('personaje.glb', Buffer.from(glb).length, 'bytes');
