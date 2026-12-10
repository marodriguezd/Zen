import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import path from 'path';

export default defineConfig({
  base: './',
  plugins: [
    react(),
    // Real PWA for the web build (Block 4, audit finding 14): precache every
    // built asset (JS/CSS/HTML, fonts, icons and the soundscape MP3s — the
    // size cap is raised to 6 MiB so the 4.8 MiB whitenoise track is not
    // silently skipped) and auto-update on new releases. The web manifest
    // stays the hand-written public/manifest.json (manifest: false), and
    // the service worker is registered manually in src/main.tsx, only on
    // http(s) — Capacitor and Electron load local files and never register.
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
      'react': path.resolve(__dirname, './node_modules/react'),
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
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom'],
          'vendor-icons': ['lucide-react'],
        },
      },
    },
  },
});
