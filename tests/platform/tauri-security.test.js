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
    // Tauri auto-creates every window listed in `app.windows`, so the
    // config must define none: the single main window is built once in
    // the Rust setup, the only place the navigation handler can be
    // attached. Defining it in both places crashed the published v1.1.4
    // desktop builds at startup ("a webview with label `main` already
    // exists"); this pin keeps the two from ever coexisting again.
    const windows = conf?.app?.windows ?? [];
    assert.strictEqual(
      windows.length,
      0,
      'tauri.conf.json must not define windows: Tauri auto-creates them and setup builds the window itself',
    );
    assert.match(
      lib,
      /WebviewWindowBuilder::new\(\s*app,\s*"main",\s*tauri::WebviewUrl::App\("index\.html"\.into\(\)\)\s*,?\s*\)/,
      'the main window must be built once, in setup, with the bundled app as its URL',
    );
    assert.doesNotMatch(lib, /from_config/, 'building from the config duplicates the auto-created window');
    assert.strictEqual([...lib.matchAll(/WebviewWindowBuilder::/g)].length, 1, 'exactly one window may be built');
    assert.match(lib, /\.title\("Zen"\)/, 'window title must stay Zen');
    assert.match(lib, /\.inner_size\(1200\.0, 800\.0\)/, 'window size must stay 1200x800');
    assert.match(lib, /\.min_inner_size\(768\.0, 520\.0\)/, 'window minimum size must stay 768x520');
    assert.match(lib, /\.on_navigation\(/, 'the navigation lockdown must stay attached to the builder');
    // Release builds are compiled without the devtools feature, so the
    // webview inspector cannot be opened in production (the Electron
    // shell gated devtools on unpackaged runs to the same effect).
    assert.doesNotMatch(cargo, /devtools/, 'Cargo.toml must not enable the Tauri devtools feature');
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
