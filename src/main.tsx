/// <reference types="vite-plugin-pwa/client" />
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// Service worker registration (Block 4, audit finding 14): web only. The
// packaged apps load the bundle from local files (Capacitor serves over a
// local scheme, Tauri over its internal protocol), where a service worker is useless
// and registering one could fail noisily — so registration is gated on the
// page being served over http/https, and the virtual module is imported
// lazily only in that case.
if (
  typeof window !== 'undefined' &&
  (window.location.protocol === 'http:' || window.location.protocol === 'https:')
) {
  import('virtual:pwa-register')
    .then(({ registerSW }) => {
      registerSW({ immediate: true });
    })
    .catch(() => {
      // Offline support is an enhancement on web; never block startup on it.
    });
}
