import { describe, it } from 'node:test';
import assert from 'node:assert';
import { readProjectFile, fileExists } from '../helpers/test-utils.js';

// Tauri migration: production hardening checks that used to pin the
// Electron main/preload now pin the Tauri shell equivalents.
describe('Release hardening — Tauri production security', () => {
  const conf = JSON.parse(readProjectFile('src-tauri/tauri.conf.json') || '{}');
  const lib = readProjectFile('src-tauri/src/lib.rs') || '';
  const bridge = readProjectFile('src/platform/tauri.ts') || '';

  it('R5. Tauri shell keeps secure defaults and no Node leakage', () => {
    // There is no Node in the webview at all under Tauri; the equivalents
    // of the Electron webPreferences lockdown are: a strict CSP in the
    // shell config, a minimal capability set, and no extra plugins.
    const csp = conf?.app?.security?.csp ?? '';
    assert.match(csp, /script-src 'self'/, 'packaged CSP must keep script-src self-only');
    assert.match(csp, /object-src 'none'/, 'packaged CSP must disable objects/plugins');
    const caps = JSON.parse(readProjectFile('src-tauri/capabilities/default.json') || '{}');
    assert.deepStrictEqual(
      [...(caps?.permissions ?? [])].sort(),
      ['core:default', 'os:default'],
      'the webview capability set must stay minimal',
    );
    assert.ok(fileExists('src-tauri/src/lib.rs'), 'shell entry (lib.rs) must exist');
    assert.ok(!fileExists('electron/main.cjs'), 'the Electron main process must be gone');
    assert.ok(!fileExists('electron/preload.cjs'), 'the Electron preload must be gone');
  });

  it('R6. Bridge stays allowlisted with strict boolean validation', () => {
    assert.match(lib, /set_keep_awake/, 'the single canonical command must be defined');
    assert.match(lib, /enable: bool/, 'the Rust command must reject non-boolean payloads by typing');
    assert.match(bridge, /typeof enable !== 'boolean'/, 'the frontend bridge must validate booleans');
    const handlers = lib.match(/generate_handler!\[([^\]]*)\]/);
    assert.ok(handlers, 'invoke_handler must be registered');
    assert.deepStrictEqual(
      handlers[1]
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      ['set_keep_awake'],
      'set_keep_awake must be the ONLY registered application command',
    );
  });

  it('R7. navigation is locked to the bundled app', () => {
    assert.match(lib, /on_navigation/, 'navigation must be intercepted');
    assert.match(lib, /is_allowed_navigation/, 'navigation must go through the allowlist');
    assert.match(lib, /tauri:\/\/localhost/, 'the bundled app origin must be allowlisted');
    assert.match(lib, /open_url/, 'external https must open in the OS browser');
    assert.match(lib, /^\s*false\s*$/m, 'non-allowlisted navigation must be denied');
  });

  it('R8. no dev-server URL can leak into packaged production', () => {
    // Tauri serves the packaged app from frontendDist; the Vite dev URL
    // exists only in the build.devUrl field, which release builds ignore.
    assert.strictEqual(conf?.build?.frontendDist, '../dist', 'production must load the bundled dist/');
    assert.match(conf?.build?.devUrl ?? '', /^http:\/\/localhost:5173$/, 'devUrl is the dev-only Vite server');
    assert.doesNotMatch(lib, /localhost:5173/, 'the Rust shell must not hardcode the dev server');
    assert.doesNotMatch(lib, /loadURL|loadFile/, 'no Electron-style manual loading remains');
  });
});
