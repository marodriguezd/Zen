import { describe, it } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { readProjectFile, fileExists, PROJECT_ROOT } from '../helpers/test-utils.js';

describe('Packaging configuration (Tauri + Capacitor + scripts)', () => {
  const conf = JSON.parse(readProjectFile('src-tauri/tauri.conf.json') || '{}');
  const pkg = JSON.parse(readProjectFile('package.json') || '{}');

  it('P11. Tauri bundles DMG, MSI and AppImage with the stable identifier', () => {
    assert.strictEqual(conf?.identifier, 'com.marodriguezd.zen');
    assert.strictEqual(conf?.productName, 'Zen');
    assert.strictEqual(
      conf?.version,
      pkg?.version,
      'tauri.conf.json version must match package.json (single source of truth)',
    );
    const targets = conf?.bundle?.targets ?? [];
    for (const t of ['dmg', 'msi', 'appimage']) {
      assert.ok(targets.includes(t), `bundle targets must include ${t}`);
    }
    // Canonical artifact names (Zen-${version}.<ext>) are produced by the
    // desktop workflow's rename step from release-meta's artifact map;
    // R3/R4 in the release suite pin that derivation.
  });

  it('P12. Maintainable npm scripts exist for every platform flow', () => {
    for (const s of [
      'dev',
      'build',
      'validate',
      'tauri:dev',
      'tauri:build',
      'desktop:dev',
      'desktop:build',
      'dist:all',
      'dist:mac',
      'dist:win',
      'dist:linux',
      'android:sync',
      'android:build',
    ]) {
      assert.ok(pkg?.scripts?.[s], `script "${s}" must exist`);
    }
    // Local distribution scripts go through the Tauri CLI only; publishing
    // happens exclusively via the allowlisted release-desktop payload job.
    for (const s of ['dist:mac', 'dist:win', 'dist:linux', 'dist:all']) {
      assert.match(pkg?.scripts?.[s] ?? '', /tauri build/, `"${s}" must build via the Tauri CLI`);
      assert.doesNotMatch(pkg?.scripts?.[s] ?? '', /electron-builder/, `"${s}" must not invoke electron-builder`);
    }
    // Desktop signing continuity: the workflow maps the EXISTING signing
    // secrets onto Tauri's environment instead of the removed CSC_* env.
    const desktop = readProjectFile('.github/workflows/desktop.yml') || '';
    assert.match(
      desktop,
      /APPLE_CERTIFICATE:\s*\$\{\{ secrets\.MAC_CSC_LINK \}\}/,
      'mac signing must reuse the existing MAC_CSC_LINK secret as APPLE_CERTIFICATE',
    );
    assert.match(desktop, /secrets\.WIN_CSC_LINK/, 'win signing must reuse the existing WIN_CSC_LINK secret');
    assert.doesNotMatch(desktop, /electron-builder/, 'desktop workflow must not reference electron-builder');
  });

  it('P13. Capacitor Android config and manifest cover release APK needs', () => {
    const cap = readProjectFile('capacitor.config.ts') || '';
    assert.match(cap, /appId:\s*['"]com\.marodriguezd\.zen['"]/, 'appId must be stable');
    assert.match(cap, /webDir:\s*['"]dist['"]/, 'webDir must be dist');
    const manifest = readProjectFile('android/app/src/main/AndroidManifest.xml') || '';
    for (const perm of ['WAKE_LOCK', 'VIBRATE']) {
      assert.ok(manifest.includes(perm), `manifest must declare ${perm}`);
    }
    // INTERNET is intentionally absent (audit finding 7): the app is 100%
    // offline at runtime. P21 in android-privacy.test.js pins this.
  });

  it('P14. Icons, Vite base and validator script are present', () => {
    assert.ok(fileExists('src-tauri/icons/icon.icns'), 'src-tauri/icons/icon.icns must exist for the macOS bundle');
    assert.ok(fileExists('src-tauri/icons/icon.ico'), 'src-tauri/icons/icon.ico must exist for the Windows bundle');
    assert.ok(
      fileExists('src-tauri/icons/128x128.png'),
      'src-tauri/icons/128x128.png must exist for the Linux bundles',
    );
    const vite = readProjectFile('vite.config.ts') || '';
    assert.match(vite, /base:\s*['"]\.\/['"]/, 'vite base must be "./" for locally-served bundles');
    assert.ok(fileExists('scripts/validate-build.mjs'), 'scripts/validate-build.mjs must exist');
  });

  it('P15. Electron packaging is fully removed from package.json', () => {
    // A developer must never be able to resurrect the old stack by
    // accident: no builder config block, no Electron entry point, no
    // electron/electron-builder dependencies anywhere in the manifest.
    assert.strictEqual(pkg?.build, undefined, 'the electron-builder "build" block must be gone');
    assert.strictEqual(pkg?.main, undefined, 'the Electron "main" entry must be gone');
    const allDeps = { ...(pkg?.dependencies ?? {}), ...(pkg?.devDependencies ?? {}) };
    for (const dep of ['electron', 'electron-builder']) {
      assert.ok(!(dep in allDeps), `${dep} must not be a dependency anymore`);
    }
    assert.ok(allDeps['@tauri-apps/cli'], '@tauri-apps/cli must be a devDependency');
    assert.ok(allDeps['@tauri-apps/api'], '@tauri-apps/api must be a dependency');
  });

  it('P16. production web build does not require mixed content', () => {
    const cap = readProjectFile('capacitor.config.ts') || '';
    assert.doesNotMatch(cap, /allowMixedContent/, 'capacitor config must not enable mixed content');
    assert.match(cap, /androidScheme:\s*['"]https['"]/, 'android web content must load over https');
    const manifest = readProjectFile('android/app/src/main/AndroidManifest.xml') || '';
    assert.doesNotMatch(
      manifest,
      /usesCleartextTraffic\s*=\s*["']true["']/,
      'manifest must not opt into cleartext traffic',
    );
  });

  it('P26. native modules carry no standalone entry point and never register a service worker', () => {
    // Audit V-12: the former vendored trees once shipped their own
    // standalone scaffolding (src/main.tsx + index.html + vite.config.ts
    // with VitePWA), and that main.tsx registered a second service
    // worker next to the hub's single one. The trees and their
    // scaffolding are gone in 1.2.0; the breathing and hydro modules are
    // native components under src/components/, so the guard now scans
    // them: no standalone entry point and no service-worker registration
    // may regrow there — the hub's src/main.tsx stays the only entry.
    for (const mod of ['breathing', 'hydro']) {
      const dir = `src/components/${mod}`;
      for (const entry of ['main.tsx', 'index.html', 'vite.config.ts']) {
        assert.ok(!fileExists(`${dir}/${entry}`), `${dir}/${entry} must not exist (standalone entry point)`);
      }
      const files = [];
      const walk = (rel) => {
        for (const name of fs.readdirSync(path.join(PROJECT_ROOT, rel))) {
          const full = path.join(rel, name);
          if (fs.statSync(path.join(PROJECT_ROOT, full)).isDirectory()) walk(full);
          else if (/\.(ts|tsx|js|jsx|html)$/.test(name)) files.push(full);
        }
      };
      walk(dir);
      assert.ok(files.length > 0, `${dir} sources must be scanned`);
      for (const file of files) {
        const code = fs.readFileSync(path.join(PROJECT_ROOT, file), 'utf8');
        assert.doesNotMatch(
          code,
          /serviceWorker\s*\.\s*register|pwa-register|registerSW\s*\(/,
          `${file} must not register a service worker`,
        );
      }
    }
  });

  it('P27. the service worker registers only on the web runtime; native shells unregister it', () => {
    // The 1.2.0 device protocol (A059) caught the old protocol gate in
    // src/main.tsx registering the worker inside the Android shell:
    // Capacitor serves https://localhost, so after an APK update the first
    // launch booted the previous version's precached shell. Registration
    // must be gated on the runtime kind, never on the protocol, and the
    // native branch must remove any worker an earlier build left behind.
    const main = readProjectFile('src/main.tsx') || '';
    assert.match(main, /getRuntimeKind\(\)/, 'main.tsx must detect the runtime kind');
    assert.match(
      main,
      /runtime === 'web'[\s\S]*?import\('virtual:pwa-register'\)/,
      'the pwa-register import must sit behind the web-runtime branch',
    );
    assert.doesNotMatch(main, /location\.protocol/, 'a protocol check is not a native gate');
    assert.match(main, /getRegistrations\(\)/, 'native shells must enumerate registered service workers');
    assert.match(main, /\.unregister\(\)/, 'native shells must unregister leftover service workers');
  });
});
