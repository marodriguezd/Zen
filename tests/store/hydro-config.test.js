/**
 * Tier 5: hydro config parity between the vendored Hydrocicle
 * SettingsContext and the native src/components/hydro/config.ts.
 * Both persist `hydrocicleConfig`; these tests transpile the real
 * native sources and execute them against a mock localStorage to prove
 * a config written by one implementation loads identically in the other.
 */
import assert from 'node:assert';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { beforeEach, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, '..', '..');
const tscBin = path.join(PROJECT_ROOT, 'node_modules', '.bin', 'tsc');

function transpileToCjs(source, fileName) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'zen-tsc-'));
  const inFile = path.join(dir, fileName);
  fs.writeFileSync(inFile, source);
  execFileSync(
    tscBin,
    [
      inFile,
      '--module',
      'commonjs',
      '--target',
      'es2020',
      '--esModuleInterop',
      '--skipLibCheck',
      '--noCheck',
      '--ignoreConfig',
      '--outDir',
      dir,
    ],
    { stdio: 'pipe' },
  );
  return fs.readFileSync(path.join(dir, fileName.replace(/\.ts$/, '.js')), 'utf8');
}

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'zen-hydro-config-test-'));
for (const rel of ['src/platform/storage.ts', 'src/translations.ts', 'src/components/hydro/config.ts']) {
  const source = fs.readFileSync(path.join(PROJECT_ROOT, rel), 'utf8');
  const outputText = transpileToCjs(source, path.basename(rel));
  const outPath = path.join(tmpDir, rel.replace(/^src\//, '').replace(/\.ts$/, '.js'));
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, outputText);
}

class MockStorage {
  constructor() {
    this.map = new Map();
  }
  getItem(key) {
    return this.map.has(key) ? this.map.get(key) : null;
  }
  setItem(key, value) {
    this.map.set(String(key), String(value));
  }
  removeItem(key) {
    this.map.delete(key);
  }
  clear() {
    this.map.clear();
  }
  key(index) {
    return Array.from(this.map.keys())[index] ?? null;
  }
  get length() {
    return this.map.size;
  }
}

let mock;
globalThis.localStorage = new MockStorage();
const storage = require(path.join(tmpDir, 'platform', 'storage.js'));
const hydro = require(path.join(tmpDir, 'components', 'hydro', 'config.js'));

function freshStorage() {
  mock = new MockStorage();
  globalThis.localStorage = mock;
  storage.__resetStorageBackend();
  return mock;
}

const CONFIG_KEY = 'hydrocicleConfig';

// The exact object the vendored SettingsContext persists for a user who
// changed every field away from the defaults. It still carries the
// soundscape field the cold module retired in 1.2.3 (Miguel's call: no
// ambient track there); the native loader ignores it on load.
const VENDORED_SAVED = {
  hotDuration: 300,
  coldDuration: 90,
  rounds: 4,
  volume: 0.8,
  soundscape: 'rain',
  language: 'de',
  theme: 'light',
  preset: 'custom',
};

// The native shape since 1.2.3: every field of VENDORED_SAVED except
// the retired soundscape.
const NATIVE_SAVED = {
  hotDuration: 300,
  coldDuration: 90,
  rounds: 4,
  volume: 0.8,
  language: 'de',
  theme: 'light',
  preset: 'custom',
};

describe('Tier 5: hydro config parity (vendored <-> native)', () => {
  beforeEach(() => freshStorage());

  it('T5.Y1: a config persisted by the vendored app loads field-for-field in the native loader, minus the retired soundscape', () => {
    mock.setItem(CONFIG_KEY, JSON.stringify(VENDORED_SAVED));
    assert.deepStrictEqual(hydro.loadHydroConfig(), NATIVE_SAVED);
  });

  it('T5.Y2: the native save writes the same key and the current JSON shape (no retired soundscape)', () => {
    hydro.saveHydroConfig(NATIVE_SAVED);
    const raw = mock.getItem(CONFIG_KEY);
    assert.ok(raw, 'config key must be written');
    assert.deepStrictEqual(JSON.parse(raw), NATIVE_SAVED);
    assert.deepStrictEqual(hydro.loadHydroConfig(), NATIVE_SAVED);
  });

  it('T5.Y3: empty storage yields the vendored defaults, with language/theme from the shell keys', () => {
    assert.deepStrictEqual(hydro.loadHydroConfig(), hydro.DEFAULT_HYDRO_CONFIG);
    mock.setItem('zen_language', 'fr');
    mock.setItem('zen_theme', 'light');
    const loaded = hydro.loadHydroConfig();
    assert.strictEqual(loaded.language, 'fr');
    assert.strictEqual(loaded.theme, 'light');
    assert.strictEqual(loaded.hotDuration, 120);
    assert.strictEqual(loaded.preset, 'standard');
  });

  it('T5.Y4: partial and edge values default exactly like the vendored loader', () => {
    mock.setItem(CONFIG_KEY, JSON.stringify({ rounds: 0, volume: 0, hotDuration: 0, language: 'pt' }));
    const loaded = hydro.loadHydroConfig();
    assert.strictEqual(loaded.rounds, 1);
    assert.strictEqual(loaded.volume, 0);
    // hotDuration 0 is the coldshock preset: the vendored loader keeps
    // it because it defaults on `!== undefined`, not on falsiness.
    assert.strictEqual(loaded.hotDuration, 0);
    assert.strictEqual(loaded.language, 'en');
    assert.strictEqual(loaded.coldDuration, 60);
  });
});
