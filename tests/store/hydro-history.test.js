/**
 * Tier 5: hydro session history parity between the vendored Hydrocicle
 * HistoryContext and the native src/components/hydro/history.ts. Both
 * persist the legacy `hydrocicleHistory` key and announce changes with
 * the same `subapp-sync` / `zen-sync` events the hub consumes; these
 * tests transpile the real native sources and execute them against a
 * mock localStorage to prove the channel is identical.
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

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'zen-hydro-history-test-'));
for (const rel of [
  'src/platform/storage.ts',
  'src/platform/historyStore.ts',
  'src/translations.ts',
  'src/services/streak.ts',
  'src/components/hydro/history.ts',
  'src/components/hydro/text.ts',
]) {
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
let events;
globalThis.localStorage = new MockStorage();
globalThis.window = {
  dispatchEvent(event) {
    events.push(event);
    return true;
  },
};
class MockCustomEvent {
  constructor(type, init) {
    this.type = type;
    this.detail = init?.detail;
  }
}
globalThis.CustomEvent = MockCustomEvent;

const storage = require(path.join(tmpDir, 'platform', 'storage.js'));
const history = require(path.join(tmpDir, 'components', 'hydro', 'history.js'));
const text = require(path.join(tmpDir, 'components', 'hydro', 'text.js'));

function freshStorage() {
  mock = new MockStorage();
  events = [];
  globalThis.localStorage = mock;
  storage.__resetStorageBackend();
  return mock;
}

const HISTORY_KEY = 'hydrocicleHistory';
const FINISHED_SESSION = {
  rounds: 2,
  hotDuration: 120,
  coldDuration: 60,
  totalColdTime: 120,
  totalTime: 360,
  waterTemp: undefined,
  tempUnit: 'C',
  sensations: [],
};

describe('Tier 5: hydro history parity (vendored <-> native)', () => {
  beforeEach(() => freshStorage());

  it('T5.Z1: a finished session lands on the legacy key with the vendored record shape and sync events', () => {
    const id = history.addHydroSession(FINISHED_SESSION);
    assert.match(id, /^\d+$/);
    const stored = JSON.parse(mock.getItem(HISTORY_KEY));
    assert.strictEqual(stored.length, 1);
    const { date, ...rest } = stored[0];
    const { waterTemp, ...expected } = FINISHED_SESSION;
    assert.deepStrictEqual(rest, { ...expected, id });
    assert.ok(Number.isFinite(Date.parse(date)), 'date must be an ISO timestamp');
    const sync = events.filter((e) => e.type === 'subapp-sync');
    assert.strictEqual(sync.length, 1);
    assert.deepStrictEqual(sync[0].detail, { type: 'history', app: 'hydro' });
    assert.strictEqual(events.filter((e) => e.type === 'zen-sync').length, 1);
  });

  it('T5.Z2: newest session is first and the history is capped at 500 entries', () => {
    const seed = Array.from({ length: 500 }, (_, i) => ({
      id: String(1000 + i),
      date: new Date(Date.UTC(2026, 0, 1, 0, i % 60)).toISOString(),
      rounds: 1,
      hotDuration: 0,
      coldDuration: 60,
      totalColdTime: 60,
      totalTime: 60,
      tempUnit: 'C',
      sensations: [],
    }));
    mock.setItem(HISTORY_KEY, JSON.stringify(seed));
    const id = history.addHydroSession(FINISHED_SESSION);
    const stored = JSON.parse(mock.getItem(HISTORY_KEY));
    assert.strictEqual(stored.length, 500);
    assert.strictEqual(stored[0].id, id);
    assert.strictEqual(stored[1].id, '1000');
  });

  it('T5.Z3: update, remove and clear rewrite the legacy list and re-dispatch the sync events', () => {
    const id = history.addHydroSession(FINISHED_SESSION);
    events = [];
    history.updateHydroSession(id, { waterTemp: 11, sensations: ['energized'] });
    let stored = JSON.parse(mock.getItem(HISTORY_KEY));
    assert.strictEqual(stored[0].waterTemp, 11);
    assert.deepStrictEqual(stored[0].sensations, ['energized']);
    history.removeHydroSession(id);
    stored = JSON.parse(mock.getItem(HISTORY_KEY));
    assert.strictEqual(stored.length, 0);
    history.addHydroSession(FINISHED_SESSION);
    history.clearHydroHistory();
    stored = JSON.parse(mock.getItem(HISTORY_KEY));
    assert.strictEqual(stored.length, 0);
    const syncs = events.filter((e) => e.type === 'subapp-sync');
    assert.strictEqual(syncs.length, 4);
    assert.ok(syncs.every((e) => e.detail?.app === 'hydro'));
  });

  it('T5.Z4: a corrupt legacy payload loads as empty and is quarantined verbatim', () => {
    mock.setItem(HISTORY_KEY, '{"not":"an array"');
    assert.deepStrictEqual(history.loadHydroHistory(), []);
    assert.strictEqual(mock.getItem(`${HISTORY_KEY}_quarantine`), '{"not":"an array"');
    mock.setItem(HISTORY_KEY, '{"also":"bad"');
    assert.deepStrictEqual(history.loadHydroHistory(), []);
    assert.strictEqual(mock.getItem(`${HISTORY_KEY}_quarantine`), '{"not":"an array"');
  });

  it('T5.Z5: streaks are computed from the legacy dates with the shared streak service', () => {
    const day = 24 * 60 * 60 * 1000;
    const today = new Date();
    today.setHours(12, 0, 0, 0);
    const mk = (offsetDays) => ({
      id: String(offsetDays),
      date: new Date(today.getTime() - offsetDays * day).toISOString(),
      rounds: 1,
      hotDuration: 0,
      coldDuration: 60,
      totalColdTime: 60,
      totalTime: 60,
      tempUnit: 'C',
      sensations: [],
    });
    const streaks = history.hydroStreaks([mk(0), mk(1), mk(2), mk(5), mk(6)]);
    assert.strictEqual(streaks.currentStreak, 3);
    assert.strictEqual(streaks.longestStreak, 3);
  });

  it('T5.Z6: time formatting and placeholder substitution match the house helpers', () => {
    assert.strictEqual(text.formatTime(45), '45s');
    assert.strictEqual(text.formatTime(120), '120s (2m)');
    assert.strictEqual(text.formatTime(150), '150s (2m 30s)');
    // Neon parity pass (29 Dec 2026): hydro clocks pad the minutes too
    // (mm:ss), as the approved preview draws them and as the breathing
    // formatter already did — no longer the vendored unpadded form.
    assert.strictEqual(text.formatTimeDigital(60), '01:00');
    assert.strictEqual(text.formatTimeDigital(605), '10:05');
    assert.strictEqual(text.formatTimeDigital(9), '00:09');
    assert.strictEqual(
      text.tr({ hydroRoundInfo: 'Ronda {current} / {total}' }, 'hydroRoundInfo', { current: 2, total: 3 }),
      'Ronda 2 / 3',
    );
    assert.strictEqual(text.tr({}, 'missingKey'), 'missingKey');
  });
});
