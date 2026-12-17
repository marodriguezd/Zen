import { describe, it } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { readProjectFile } from '../helpers/test-utils.js';

// M-02 sanitation (14 Dec 2026): every test in this file previously
// simulated its subject locally (a hand-rolled keep-awake cascade, a
// local safe-parse, a local quota handler, a copied streak algorithm)
// and asserted on the simulation — the file never touched production
// code. The surviving tests pin the real platform code or execute it
// (computeStoreStreak, via the same transpile harness as Tier 5).
// Deleted: T2.R4.4 — its subject (protected history persistence under
// quota pressure) is already pinned against the real native history
// modules in T4.S11 (audit V-02 block: persist helpers, retry, warn, no
// unguarded setItem), so the local simulation only duplicated it.

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, '..', '..');

// --- Transpile the real sources to CJS in a temp dir (Tier 5 pattern) --
const { execFileSync } = require('node:child_process');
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
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'zen-t2r4-test-'));
for (const rel of ['src/platform/storage.ts', 'src/services/streak.ts', 'src/services/zenStore.ts']) {
  const source = fs.readFileSync(path.join(PROJECT_ROOT, rel), 'utf8');
  const outputText = transpileToCjs(source, path.basename(rel));
  const outPath = path.join(tmpDir, rel.replace(/^src\//, '').replace(/\.ts$/, '.js'));
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, outputText);
}
const storage = require(path.join(tmpDir, 'platform', 'storage.js'));
const storeModule = require(path.join(tmpDir, 'services', 'zenStore.js'));

// --- Minimal localStorage mock ------------------------------------------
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
function freshStorage() {
  globalThis.localStorage = new MockStorage();
  storage.__resetStorageBackend();
  return globalThis.localStorage;
}

describe('Tier 2: Boundary & Corner Cases - R4 Platform & Service Boundaries', () => {
  it('T2.R4.1: KeepAwake native failure gracefully falls back to Web Wake Lock API', () => {
    // The real cascade lives in src/platform/keepAwake.ts, in this exact
    // order: Tauri command bridge, Capacitor plugin, Web WakeLock. Each
    // native stage is wrapped so its failure falls through to the next.
    const src = readProjectFile('src/platform/keepAwake.ts') || '';
    assert.ok(src.length > 0, 'src/platform/keepAwake.ts must exist');

    const tauriIdx = src.indexOf('tauriBridge.setKeepAwake(true)');
    const capacitorIdx = src.indexOf('KeepAwake.keepAwake()');
    const wakeLockIdx = src.indexOf("wakeLock.request('screen')");
    assert.ok(tauriIdx >= 0, 'keepAwake must try the Tauri setKeepAwake command first');
    assert.ok(capacitorIdx > tauriIdx, 'keepAwake must try the Capacitor plugin after the Tauri bridge');
    assert.ok(wakeLockIdx > capacitorIdx, 'keepAwake must fall back to the Web WakeLock API last');

    assert.match(
      src,
      /await KeepAwake\.keepAwake\(\);[\s\S]*?\} catch \{\s*\/\/ Fall through to Web WakeLock/,
      'A Capacitor failure must be caught and fall through to the Web WakeLock fallback',
    );
    assert.match(
      src,
      /await tauriBridge\.setKeepAwake\(true\);[\s\S]*?\} catch \(err\) \{\s*console\.warn\('Tauri setKeepAwake failed:', err\);/,
      'A Tauri bridge failure must be caught (and warned) so the cascade continues',
    );
  });

  it('T2.R4.2: KeepAwake completes without unhandled rejection when all wake lock mechanisms fail', () => {
    // enableKeepAwake must resolve, never reject: every await in its
    // body sits inside a try/catch, including the final WakeLock request
    // (whose failure is warned, not thrown), so a session is never
    // aborted by a wake-lock problem. Pin that structure in the real
    // function body.
    const src = readProjectFile('src/platform/keepAwake.ts') || '';
    const start = src.indexOf('export async function enableKeepAwake');
    const end = src.indexOf('export async function disableKeepAwake');
    assert.ok(start >= 0 && end > start, 'keepAwake.ts must define enableKeepAwake before disableKeepAwake');
    const body = src.slice(start, end);

    assert.match(
      body,
      /catch \(e\) \{\s*console\.warn\('Screen WakeLock request failed:', e\);/,
      'A failed WakeLock request must be caught and warned inside enableKeepAwake, never rethrown',
    );
    assert.ok(
      (body.match(/try \{/g) || []).length >= 3,
      'Every stage of enableKeepAwake (Tauri, Capacitor, WakeLock) must be guarded by try/catch',
    );
    assert.match(
      src,
      /export async function disableKeepAwake[\s\S]*?await wakeLockSentinel\.release\(\);[\s\S]*?\} catch \{/,
      'disableKeepAwake must also swallow release failures',
    );
  });

  it('T2.R4.3: Corrupted LocalStorage JSON configurations must be caught and defaulted safely', () => {
    // The real protected load now lives in the storage layer both native
    // config loaders share: storageGetJson parses inside try/catch and
    // any failure returns the caller's fallback instead of crashing, and
    // each loader builds its full defaults field by field from that
    // fallback. Pin the shared shape and both call sites.
    const storage = readProjectFile('src/platform/storage.ts') || '';
    assert.match(
      storage,
      /return JSON\.parse\(raw\) as T;\s*\} catch \{\s*return fallback;/,
      'storageGetJson must catch parse failures and return the fallback',
    );
    assert.match(
      storage,
      /console\.warn\('Storage quota exceeded for key:', key\)/,
      'storageSetItem must warn (not throw) when the quota is exceeded',
    );
    for (const file of ['src/components/breathing/config.ts', 'src/components/hydro/config.ts']) {
      const src = readProjectFile(file) || '';
      assert.ok(src.length > 0, `${file} must exist`);
      assert.match(
        src,
        /platformStorage\.getJson<Partial<\w+Config>>\(\w+_CONFIG_KEY, \{\}\)/,
        `${file} must load its persisted config through the protected storageGetJson`,
      );
    }
  });

  it('T2.R4.5: Extreme streak and stats boundary values must compute accurately without NaN or overflow', () => {
    // Execute the REAL computeStoreStreak from src/services/zenStore.ts
    // (transpiled above) instead of a copied algorithm.
    freshStorage();
    const { computeStoreStreak } = storeModule;
    const empty = { breathingHistory: [], coldHistory: [], pushUpHistory: [] };

    // Sub-boundary 1: Empty history
    assert.strictEqual(computeStoreStreak(empty), 0);

    // Sub-boundary 2: Corrupted entries (unparseable / missing dates are
    // filtered by the real implementation, never counted, never NaN)
    assert.strictEqual(
      computeStoreStreak({
        breathingHistory: [{ date: 'not-a-date' }, {}, { date: Number.NaN }],
        coldHistory: [],
        pushUpHistory: [],
      }),
      0,
    );

    // Sub-boundary 3: Single day today (walk from local noon to stay
    // clear of DST edges)
    const day = new Date();
    day.setHours(12, 0, 0, 0);
    assert.strictEqual(
      computeStoreStreak({ breathingHistory: [{ date: day.getTime() }], coldHistory: [], pushUpHistory: [] }),
      1,
    );

    // Sub-boundary 4: 10,000 consecutive civil days generated via setDate
    const hugeHistory = [];
    const walkDate = new Date();
    walkDate.setHours(12, 0, 0, 0);
    for (let d = 0; d < 10000; d++) {
      hugeHistory.push({ date: walkDate.getTime() });
      walkDate.setDate(walkDate.getDate() - 1);
    }
    assert.strictEqual(
      computeStoreStreak({ breathingHistory: hugeHistory, coldHistory: [], pushUpHistory: [] }),
      10000,
      'Real streak computation handles 10,000 consecutive days without overflow',
    );
  });
});
