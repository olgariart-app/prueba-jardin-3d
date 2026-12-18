import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import pkg from './package.json' with { type: 'json' };

// base './' permite publicar la prueba en cualquier subcarpeta
// (por ejemplo https://usuario.github.io/prueba-jardin-3d/).
export default defineConfig({
  base: './',
  define: {
    __APP_VERSION__: JSON.stringify(
      `${pkg.version} · ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC`,
    ),
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      includeAssets: ['icons/apple-touch-icon.png'],
      manifest: {
        name: 'Jardín · prueba técnica',
        short_name: 'Jardín prueba',
        description: 'Prueba técnica desechable del jardín 3D',
        lang: 'es',
        display: 'standalone',
        orientation: 'portrait',
        start_url: './',
        scope: './',
        background_color: '#f3ece0',
        theme_color: '#f3ece0',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Todo lo necesario para funcionar sin conexión, incluido el modelo 3D.
        globPatterns: ['**/*.{js,css,html,png,svg,glb,webmanifest}'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
      },
    }),
  ],
});
