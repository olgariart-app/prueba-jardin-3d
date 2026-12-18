# Prueba técnica: jardín 3D en Safari (iPhone)

**Código desechable.** Esta prueba solo sirve para comprobar si una aplicación web
instalable (PWA) puede mostrar el jardín 3D con fluidez en un iPhone. No forma parte
de la app de hábitos y no se reutilizará tal cual: si la PWA se aprueba, la app
definitiva se creará en un repositorio nuevo con su propia arquitectura.

## Qué incluye

- Jardín pequeño con casa, camino, 3 parcelas y 22 plantas sencillas.
- Cámara fija en tres cuartos (proyección ortográfica, sin rotación).
- Personaje provisional cargado desde `public/models/personaje.glb`.
- Tap-to-move: el personaje camina hasta el punto tocado y rodea los obstáculos (A* sobre una cuadrícula).
- Tocar una parcela: el personaje va hasta ella y se abre un panel (sin cultivos).
- Panel de diagnóstico: fotogramas por segundo, coste de dibujo, modo app, conexión,
  almacenamiento persistente, último guardado y pérdidas del contexto 3D.
- Funciona sin conexión (service worker) y guarda la posición del personaje en IndexedDB.

## Qué no incluye (a propósito)

Hábitos, cultivos, inventario y cualquier sistema de juego.

## Comandos

```bash
npm install
npm run dev       # servidor de desarrollo
npm run build     # versión publicable en dist/
npm run preview   # sirve dist/ en local
npm run make-assets  # regenera el personaje GLB y los iconos
```

La publicación en GitHub Pages es automática al subir cambios a `main`
(`.github/workflows/deploy.yml`).

## Datos y privacidad

El repositorio y la web publicada son públicos, pero solo contienen este código.
Lo que se guarda al usar la prueba (posición del personaje y un contador) se queda en el
propio iPhone y nunca se envía a ningún servidor.
