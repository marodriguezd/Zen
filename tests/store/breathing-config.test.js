/**
 * Tier 5: breathing config parity between the vendored Bubble-Breathing
 * SettingsContext and the native src/components/breathing/config.ts.
 * Both persist `bubbleBreathingConfig`; these tests transpile the real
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

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'zen-bb-config-test-'));
for (const rel of ['src/platform/storage.ts', 'src/translations.ts', 'src/components/breathing/config.ts']) {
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
const breathing = require(path.join(tmpDir, 'components', 'breathing', 'config.js'));

function freshStorage() {
  mock = new MockStorage();
  globalThis.localStorage = mock;
  storage.__resetStorageBackend();
  return mock;
}

const CONFIG_KEY = 'bubbleBreathingConfig';

// The exact object the vendored SettingsContext persists for a user who
// changed every field away from the defaults.
const VENDORED_SAVED = {
  speed: 'custom',
  customTime: 4.2,
  rounds: 5,
  breaths: 40,
  volume: 0.8,
  soundscape: 'ocean',
  language: 'de',
  theme: 'light',
  targetRetentionSec: 90,
  recoveryDurationSec: 20,
};

describe('Tier 5: breathing config parity (vendored <-> native)', () => {
  beforeEach(() => freshStorage());

  it('T5.C1: a config persisted by the vendored app loads field-for-field in the native loader', () => {
    mock.setItem(CONFIG_KEY, JSON.stringify(VENDORED_SAVED));
    assert.deepStrictEqual(breathing.loadBreathingConfig(), VENDORED_SAVED);
  });

  it('T5.C2: the native save writes the same key and the same JSON shape the vendored app writes', () => {
    breathing.saveBreathingConfig(VENDORED_SAVED);
    const raw = mock.getItem(CONFIG_KEY);
    assert.ok(raw, 'config key must be written');
    assert.deepStrictEqual(JSON.parse(raw), VENDORED_SAVED);
    assert.deepStrictEqual(breathing.loadBreathingConfig(), VENDORED_SAVED);
  });

  it('T5.C3: empty storage yields the vendored defaults, with language/theme from the shell keys', () => {
    assert.deepStrictEqual(breathing.loadBreathingConfig(), breathing.DEFAULT_BREATHING_CONFIG);
    mock.setItem('zen_language', 'fr');
    mock.setItem('zen_theme', 'light');
    const loaded = breathing.loadBreathingConfig();
    assert.strictEqual(loaded.language, 'fr');
    assert.strictEqual(loaded.theme, 'light');
    assert.strictEqual(loaded.speed, 'standard');
    assert.strictEqual(loaded.recoveryDurationSec, 15);
  });

  it('T5.C4: partial and edge values default exactly like the vendored loader', () => {
    mock.setItem(
      CONFIG_KEY,
      JSON.stringify({ rounds: 5, volume: 0, customTime: 0, recoveryDurationSec: 0, language: 'pt' }),
    );
    const loaded = breathing.loadBreathingConfig();
    assert.strictEqual(loaded.rounds, 5);
    assert.strictEqual(loaded.volume, 0);
    assert.strictEqual(loaded.customTime, 3.0);
    assert.strictEqual(loaded.recoveryDurationSec, 0);
    assert.strictEqual(loaded.language, 'en');
    assert.strictEqual(loaded.breaths, 30);
  });
});
