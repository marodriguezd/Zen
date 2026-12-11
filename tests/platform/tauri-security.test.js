import { describe, it } from 'node:test';
import assert from 'node:assert';
import { readProjectFile } from '../helpers/test-utils.js';

// Tauri migration: the Electron main/preload pair is gone. The desktop
// shell's security posture now lives in src-tauri/tauri.conf.json (window
// + CSP), src-tauri/src/lib.rs (the single bridge command and the
// navigation lockdown) and src-tauri/capabilities/default.json (the only
// permissions the webview holds).
describe('Tauri security (shell config + Rust commands)', () => {
  const conf = JSON.parse(readProjectFile('src-tauri/tauri.conf.json') || '{}');
  const lib = readProjectFile('src-tauri/src/lib.rs') || '';
  const cargo = readProjectFile('src-tauri/Cargo.toml') || '';

  it('P8. Tauri shell keeps the stable identifier and a single locked-down window', () => {
    assert.strictEqual(conf?.identifier, 'com.marodriguezd.zen', 'identifier must stay com.marodriguezd.zen');
    assert.strictEqual(conf?.productName, 'Zen', 'productName must be Zen');
    const windows = conf?.app?.windows ?? [];
    assert.strictEqual(windows.length, 1, 'exactly one window, like the Electron shell');
    assert.strictEqual(windows[0]?.label, 'main');
    // Release builds are compiled without the devtools feature, so the
    // webview inspector cannot be opened in production (the Electron
    // shell gated devtools on unpackaged runs to the same effect).
    assert.doesNotMatch(cargo, /devtools/, 'Cargo.toml must not enable the Tauri devtools feature');
    assert.match(lib, /WebviewWindowBuilder::from_config/, 'the window must be built from tauri.conf.json, not ad-hoc');
  });

  it('P9. The keep-awake command validates its payload and drives the keepawake crate', () => {
    assert.match(
      lib,
      /fn set_keep_awake\(enable: bool/,
      'command payload must be a typed boolean (non-booleans are rejected by Tauri before dispatch)',
    );
    assert.match(lib, /keepawake::Builder/, 'keep-awake must be driven via the keepawake crate');
    assert.match(
      lib,
      /\.display\(true\)/,
      'must inhibit display sleep (powerSaveBlocker prevent-display-sleep equivalent)',
    );
    assert.match(
      lib,
      /Mutex<Option<keepawake::KeepAwake>>/,
      'the assertion handle must be held in state so enable is idempotent and disable drops it',
    );
    assert.match(lib, /generate_handler!\[set_keep_awake\]/, 'exactly one application command may be registered');
  });

  it('P10. The frontend bridge is minimal: one command, validated, no raw IPC surface', () => {
    const bridge = readProjectFile('src/platform/tauri.ts') || '';
    assert.match(bridge, /invoke<boolean>\('set_keep_awake'/, 'bridge must invoke only the set_keep_awake command');
    assert.match(
      bridge,
      /typeof enable !== 'boolean'/,
      'bridge must validate the boolean payload like the preload did',
    );
    const invokes = [...bridge.matchAll(/invoke(?:<[^>]*>)?\('([^']+)'/g)].map((m) => m[1]);
    assert.deepStrictEqual(invokes, ['set_keep_awake'], 'no other command may be invoked from the frontend');
    const caps = readProjectFile('src-tauri/capabilities/default.json') || '';
    assert.match(caps, /"core:default"/, 'capability must include core defaults');
    assert.match(caps, /"os:default"/, 'capability must include only the os plugin defaults beyond core');
    assert.doesNotMatch(
      caps,
      /"(fs|shell|http|dialog|opener):/,
      'no filesystem/shell/http/dialog/opener permission may be granted to the webview',
    );
  });
});
