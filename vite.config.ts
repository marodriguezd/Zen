import { readFileSync } from 'node:fs';
import path from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// The version has ONE source of truth — package.json — and reaches the
// frontend as the compile-time constant __APP_VERSION__ (consumed via
// src/version.ts). The About panel used to hardcode «v1.0.0» and drifted
// two releases behind; release test R50 pins this wiring.
const pkgVersion = JSON.parse(readFileSync(path.resolve(__dirname, './package.json'), 'utf8')).version as string;

export default defineConfig({
  base: './',
  define: {
    __APP_VERSION__: JSON.stringify(pkgVersion),
  },
  plugins: [
    react(),
    tailwindcss(),
    // Real PWA for the web build (Block 4, audit finding 14): precache every
    // built asset (JS/CSS/HTML, fonts, icons and the soundscape MP3s — the
    // size cap is raised to 6 MiB so the 4.8 MiB whitenoise track is not
    // silently skipped) and auto-update on new releases. The web manifest
    // stays the hand-written public/manifest.json (manifest: false), and
    // the service worker is registered manually in src/main.tsx, only on
    // http(s) — Capacitor and Tauri load local files and never register.
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false,
      manifest: false,
      devOptions: { enabled: false },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,mp3,json}'],
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
        cleanupOutdatedCaches: true,
        navigateFallback: 'index.html',
      },
    }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@bubble': path.resolve(__dirname, './Bubble-Breathing/src'),
      '@hydro': path.resolve(__dirname, './Hydrocicle/src'),
      react: path.resolve(__dirname, './node_modules/react'),
      'react-dom': path.resolve(__dirname, './node_modules/react-dom'),
      'lucide-react': path.resolve(__dirname, './node_modules/lucide-react'),
    },
  },
  server: {
    host: true,
    port: 5173,
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    // Vite 8 (Rolldown): the object form of `manualChunks` was removed —
    // Rolldown only accepts the function form, and its native replacement
    // is `advancedChunks` groups. Same split as before: react/react-dom
    // (plus their scheduler dep) in vendor-react, lucide-react in
    // vendor-icons.
    rolldownOptions: {
      output: {
        advancedChunks: {
          groups: [
            {
              name: 'vendor-react',
              test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/,
            },
            {
              name: 'vendor-icons',
              test: /node_modules[\\/]lucide-react[\\/]/,
            },
          ],
        },
      },
    },
  },
});
