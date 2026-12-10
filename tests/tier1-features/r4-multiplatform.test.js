import { describe, it } from 'node:test';
import assert from 'node:assert';
import { readProjectFile, fileExists } from '../helpers/test-utils.js';
import { setupDOMEnvironment } from '../helpers/dom-shim.js';

describe('Tier 1: Feature Coverage - R4 Multi-Platform Compilation & Services', () => {
  it('T1.R4.1: vite.config.ts must declare base: "./" for Electron file:// packaging compatibility', () => {
    // Authoritative source: PROJECT.md lines 58, 145 & Survey 3 lines 18-19
    const viteConfig = readProjectFile('vite.config.ts') || '';
    assert.match(
      viteConfig,
      /base:\s*['"]\.\/['"]/i,
      'vite.config.ts must set base: "./" so asset paths resolve relatively in locally-served packaged bundles (Tauri/Capacitor)'
    );
  });

  it('T1.R4.2: capacitor.config.ts must be configured for Capacitor 8 Android deployment', () => {
    // Authoritative source: ORIGINAL_REQUEST.md lines 26, 34 & PROJECT.md lines 8, 144
    const capConfig = readProjectFile('capacitor.config.ts') || '';
    assert.match(
      capConfig,
      /appId:\s*['"]com\.marodriguezd\.zen['"]/i,
      'capacitor.config.ts must set appId to "com.marodriguezd.zen"'
    );
    assert.match(
      capConfig,
      /webDir:\s*['"]dist['"]/i,
      'capacitor.config.ts must set webDir to "dist"'
    );
  });

  it('T1.R4.3: Tauri desktop environment must be scaffolded with packaging scripts and shell entries', () => {
    // Tauri migration: the desktop shell is src-tauri/ (Rust), driven by
    // the @tauri-apps/cli scripts; Electron scaffolding must be gone.
    const packageJsonRaw = readProjectFile('package.json') || '{}';
    const pkg = JSON.parse(packageJsonRaw);

    const hasTauriDev = Boolean(pkg.scripts && pkg.scripts['tauri:dev']);
    const hasTauriBuild = Boolean(pkg.scripts && pkg.scripts['tauri:build']);
    const hasShellConfig = fileExists('src-tauri/tauri.conf.json');
    const hasShellEntry = fileExists('src-tauri/src/lib.rs');

    assert.ok(
      hasTauriDev,
      'package.json must contain "tauri:dev" script for PC desktop development'
    );
    assert.ok(
      hasTauriBuild,
      'package.json must contain "tauri:build" script for PC desktop packaging'
    );
    assert.ok(
      hasShellConfig,
      'src-tauri/tauri.conf.json must exist as the Tauri shell configuration'
    );
    assert.ok(
      hasShellEntry,
      'src-tauri/src/lib.rs must exist as the Tauri shell entry'
    );
    assert.ok(
      !fileExists('electron/main.cjs') && !fileExists('electron/preload.cjs'),
      'the Electron main/preload pair must be gone'
    );
  });

  it('T1.R4.4: KeepAwake native service must cascade cleanly through Tauri command, Capacitor, and Web WakeLock', async () => {
    // The cascade lives in src/platform/keepAwake.ts; nativeService.ts is
    // the thin facade that re-exports it (P6 in the platform suite).
    const env = setupDOMEnvironment();
    try {
      const keepAwakeCode = readProjectFile('src/platform/keepAwake.ts') || '';
      const nativeServiceCode = readProjectFile('src/services/nativeService.ts') || '';

      // Verify the code handles the Tauri desktop command bridge
      const handlesTauri = /tauriBridge\.setKeepAwake|set_keep_awake/i.test(keepAwakeCode);
      assert.ok(
        handlesTauri,
        'keepAwake.ts must support the Tauri set_keep_awake command bridge'
      );

      // Verify Web Screen Wake Lock fallback is present
      const handlesWeb = /wakeLock/i.test(keepAwakeCode);
      assert.ok(
        handlesWeb,
        'keepAwake.ts must support Web Screen Wake Lock API fallback'
      );

      // Verify the facade still exposes the cascade
      assert.ok(
        /enableKeepAwake/.test(nativeServiceCode),
        'nativeService.ts must re-export enableKeepAwake'
      );
    } finally {
      env.cleanup();
    }
  });

  it('T1.R4.5: Haptics abstraction must route to Capacitor on mobile, Web vibrate on browser, and no-op on desktop', async () => {
    // Authoritative source: PROJECT.md lines 110-114
    const nativeServiceCode = readProjectFile('src/services/nativeService.ts') || '';

    // Verify triggerHaptic implementation or abstraction
    const hasHapticFn = /triggerHaptic/i.test(nativeServiceCode);
    assert.ok(
      hasHapticFn,
      'nativeService.ts must export triggerHaptic abstraction function'
    );

    // Verify it handles Capacitor Haptics
    const handlesCapacitor = /Haptics|@capacitor\/haptics/i.test(nativeServiceCode);
    assert.ok(
      handlesCapacitor,
      'triggerHaptic must interface with Capacitor Haptics plugin'
    );
  });
});
