// App version exposed to the frontend. The value is injected at build
// time by vite.config.ts from package.json — the single source of truth
// for the version — so no component ever hardcodes a version literal
// (the About panel's stale «v1.0.0» badge is the failure this prevents;
// release test R50 pins the wiring).
declare const __APP_VERSION__: string;

export const APP_VERSION: string = __APP_VERSION__;
