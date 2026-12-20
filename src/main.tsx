/// <reference types="vite-plugin-pwa/client" />
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { getRuntimeKind } from './platform/runtime';
import { initStorage } from './platform/storage';

// Hydrate the storage layer (Capacitor Preferences -> in-memory cache,
// with the localStorage migration) before the first render: every
// storage read during startup must already see the persisted data.
// initStorage never rejects — every failure degrades to the sync
// localStorage layer — but render on either outcome so a storage
// surprise can never block the app from starting.
const renderApp = (): void => {
  ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  );
};
initStorage().then(renderApp, renderApp);

// Service worker: web runtime only. A protocol check is not a native gate —
// Capacitor serves its bundle over https://localhost, so the worker also
// registered inside the Android shell and, after an APK update, the first
// launch booted the previous version's precached shell until the app was
// fully closed (caught by the 1.2.0 device protocol on the A059). Native
// shells load the bundle from the installed package; instead of registering,
// they remove any worker and caches an earlier build left behind.
const runtime = getRuntimeKind();
if (runtime === 'web') {
  import('virtual:pwa-register')
    .then(({ registerSW }) => {
      registerSW({ immediate: true });
    })
    .catch(() => {
      // Offline support is an enhancement on web; never block startup on it.
    });
} else if (runtime === 'capacitor' || runtime === 'tauri') {
  if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
    navigator.serviceWorker
      .getRegistrations()
      .then((registrations) =>
        registrations.forEach((registration) => {
          registration.unregister();
        }),
      )
      .catch(() => {});
  }
  if (typeof window !== 'undefined' && 'caches' in window) {
    window.caches
      .keys()
      .then((keys) =>
        keys.forEach((key) => {
          window.caches.delete(key);
        }),
      )
      .catch(() => {});
  }
}
