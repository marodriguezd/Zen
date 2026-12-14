#!/usr/bin/env node
/**
 * Zen build/packaging validator.
 * Fails (exit 1) when any required production target or config is missing.
 * Run: pnpm run validate
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const errors = [];
const warnings = [];

function read(rel) {
  try {
    return fs.readFileSync(path.join(ROOT, rel), 'utf8');
  } catch {
    return null;
  }
}
function exists(rel) {
  return fs.existsSync(path.join(ROOT, rel));
}
function check(cond, msg) {
  if (!cond) errors.push(msg);
}
function warn(cond, msg) {
  if (!cond) warnings.push(msg);
}

// --- package.json / Tauri shell ---
const pkgRaw = read('package.json');
check(pkgRaw, 'package.json is missing');
let pkg = {};
try {
  pkg = JSON.parse(pkgRaw ?? '{}');
} catch {
  errors.push('package.json is not valid JSON');
}
// Electron must stay gone: no builder block, no Electron entry point.
check(pkg?.build === undefined, 'package.json must not carry an electron-builder "build" block');
check(pkg?.main === undefined, 'package.json must not declare an Electron "main" entry');
const allDeps = { ...(pkg?.dependencies ?? {}), ...(pkg?.devDependencies ?? {}) };
check(!('electron' in allDeps), 'electron must not be a dependency');
check(!('electron-builder' in allDeps), 'electron-builder must not be a dependency');
check(Boolean(allDeps['@tauri-apps/cli']), '@tauri-apps/cli must be a devDependency');
check(Boolean(allDeps['@tauri-apps/api']), '@tauri-apps/api must be a dependency');
for (const s of [
  'dist:mac',
  'dist:win',
  'dist:linux',
  'tauri:dev',
  'tauri:build',
  'desktop:build',
  'android:sync',
  'android:build',
  'validate',
  'icons',
  'release:meta',
  'checksums',
  'test:platform',
  'test:release',
]) {
  check(pkg?.scripts?.[s], `package.json script "${s}" is missing`);
}
// Tauri shell config: identifier, product, targets, frontend dist.
const confRaw = read('src-tauri/tauri.conf.json');
check(confRaw, 'src-tauri/tauri.conf.json is missing');
let conf = {};
try {
  conf = JSON.parse(confRaw ?? '{}');
} catch {
  errors.push('src-tauri/tauri.conf.json is not valid JSON');
}
check(conf?.identifier === 'com.marodriguezd.zen', 'Tauri identifier must be com.marodriguezd.zen');
check(conf?.productName === 'Zen', 'Tauri productName must be Zen');
check(conf?.version === pkg?.version, 'Tauri version must match package.json version');
check(conf?.build?.frontendDist === '../dist', 'Tauri frontendDist must be ../dist');
const bundleTargets = conf?.bundle?.targets ?? [];
check(bundleTargets.includes('dmg'), 'Tauri bundle targets must include dmg');
check(bundleTargets.includes('msi'), 'Tauri bundle targets must include msi');
check(bundleTargets.includes('appimage'), 'Tauri bundle targets must include appimage');
// Release metadata: repository / homepage / license / version source of truth
check(pkg?.license === 'GPL-3.0-only', 'package.json license must be GPL-3.0-only');
check(
  pkg?.repository?.url === 'https://github.com/marodriguezd/Zen.git',
  'package.json repository must point at marodriguezd/Zen',
);
check(pkg?.homepage === 'https://github.com/marodriguezd/Zen', 'package.json homepage must be set');
check(
  /^\d+\.\d+\.\d+(-[\w.]+)?$/.test(pkg?.version ?? ''),
  'package.json version must be semver (single source of truth)',
);
// Native icons per target (build/ holds the generation sources;
// src-tauri/icons/ holds the set the Tauri bundler consumes)
check(exists('build/icon.png'), 'build/icon.png is missing (authoritative 512x512 copy)');
check(exists('build/icon.icns'), 'build/icon.icns is missing for macOS (run pnpm run icons)');
check(exists('build/icon.ico'), 'build/icon.ico is missing for Windows (run pnpm run icons)');
check(exists('build/icons/512x512.png'), 'build/icons/512x512.png is missing for Linux (run pnpm run icons)');
for (const icon of [
  'icons/32x32.png',
  'icons/128x128.png',
  'icons/128x128@2x.png',
  'icons/icon.icns',
  'icons/icon.ico',
]) {
  check(exists(`src-tauri/${icon}`), `src-tauri/${icon} is missing for the Tauri bundler`);
  check((conf?.bundle?.icon ?? []).includes(icon), `Tauri bundle.icon must reference ${icon}`);
}
check(exists('src-tauri/Cargo.toml'), 'src-tauri/Cargo.toml is missing');
check(exists('src-tauri/src/lib.rs'), 'src-tauri/src/lib.rs is missing');
check(!exists('electron/main.cjs'), 'electron/main.cjs must be gone (Tauri migration)');
check(!exists('electron/preload.cjs'), 'electron/preload.cjs must be gone (Tauri migration)');

// --- Tauri shell security ---
const shellLib = read('src-tauri/src/lib.rs') ?? '';
check(/fn set_keep_awake\(enable: bool/.test(shellLib), 'Tauri shell must expose the typed set_keep_awake command');
check(/keepawake::Builder/.test(shellLib), 'Tauri shell must drive keep-awake via the keepawake crate');
check(/generate_handler!\[set_keep_awake\]/.test(shellLib), 'set_keep_awake must be the only registered command');
check(/on_navigation/.test(shellLib), 'Tauri shell must guard navigation via on_navigation');
check(/open_url/.test(shellLib), 'Tauri shell must open external https links in the OS browser');
const shellCsp = conf?.app?.security?.csp ?? '';
check(/default-src 'self'/.test(shellCsp), 'Tauri CSP must keep default-src self');
check(/script-src 'self'/.test(shellCsp), 'Tauri CSP must keep script-src self');
check(/frame-ancestors 'none'/.test(shellCsp), 'Tauri CSP must keep frame-ancestors none');
const capsRaw = read('src-tauri/capabilities/default.json');
check(capsRaw, 'src-tauri/capabilities/default.json is missing');
let caps = {};
try {
  caps = JSON.parse(capsRaw ?? '{}');
} catch {
  errors.push('src-tauri/capabilities/default.json is not valid JSON');
}
check(
  JSON.stringify([...(caps?.permissions ?? [])].sort()) === JSON.stringify(['core:default', 'os:default']),
  'Tauri capability permissions must stay minimal (core:default + os:default)',
);
const bridge = read('src/platform/tauri.ts') ?? '';
check(/invoke<boolean>\('set_keep_awake'/.test(bridge), 'frontend bridge must invoke set_keep_awake');
check(/typeof enable !== ['"]boolean['"]/.test(bridge), 'frontend bridge must validate boolean payload');

// --- Capacitor Android ---
const cap = read('capacitor.config.ts') ?? '';
check(/appId:\s*['"]com\.marodriguezd\.zen['"]/.test(cap), 'capacitor appId must be com.marodriguezd.zen');
check(/webDir:\s*['"]dist['"]/.test(cap), 'capacitor webDir must be dist');
const manifest = read('android/app/src/main/AndroidManifest.xml') ?? '';
check(/WAKE_LOCK/.test(manifest), 'AndroidManifest must declare WAKE_LOCK');
check(/VIBRATE/.test(manifest), 'AndroidManifest must declare VIBRATE');
// Offline by construction (P21): INTERNET must NOT be declared. Judge the
// XML, not the prose — strip comments first, because the manifest's own
// comment explains this policy and names the very permission it forbids;
// a raw-text match would pass or fail on that comment instead of the build.
const manifestXml = manifest.replace(/<!--[\s\S]*?-->/g, '');
check(
  !/<uses-permission[^>]*android\.permission\.INTERNET/.test(manifestXml),
  'AndroidManifest must not declare INTERNET (offline policy, see P21)',
);
// Android launcher icons at every density
for (const density of ['mdpi', 'hdpi', 'xhdpi', 'xxhdpi', 'xxxhdpi']) {
  check(
    exists(`android/app/src/main/res/mipmap-${density}/ic_launcher.png`),
    `Android mipmap-${density}/ic_launcher.png is missing`,
  );
}

// --- Platform abstraction ---
for (const f of [
  'src/platform/index.ts',
  'src/platform/types.ts',
  'src/platform/runtime.ts',
  'src/platform/storage.ts',
  'src/platform/keepAwake.ts',
  'src/platform/haptics.ts',
  'src/platform/lifecycle.ts',
]) {
  check(exists(f), `${f} is missing`);
}
const index = read('src/platform/index.ts') ?? '';
for (const sym of [
  'enableKeepAwake',
  'disableKeepAwake',
  'triggerHaptic',
  'registerBackButtonHandler',
  'platformStorage',
  'getRuntimeKind',
  'getPlatformInfo',
]) {
  check(index.includes(sym), `src/platform/index.ts must export ${sym}`);
}
const native = read('src/services/nativeService.ts') ?? '';
check(/triggerHaptic/.test(native), 'nativeService must preserve triggerHaptic export');

// --- Vite base for locally-served bundles ---
const vite = read('vite.config.ts') ?? '';
check(/base:\s*['"]\.\/['"]/.test(vite), 'vite base must be "./" for Tauri/Capacitor local bundles');

// --- dist (warning only; build may not have run yet) ---
warn(exists('dist/index.html'), 'dist/index.html not found — run pnpm run build first');

console.log('\nZen build validation');
console.log('----------------------');
if (warnings.length > 0) {
  console.log('Warnings:');
  for (const w of warnings) console.log(`  ~ ${w}`);
}
if (errors.length > 0) {
  console.log('Errors:');
  for (const e of errors) console.log(`  ✖ ${e}`);
  console.log(`\nValidation FAILED (${errors.length} error(s)).`);
  process.exit(1);
}
console.log('All required targets and configurations present. Validation PASSED.');
