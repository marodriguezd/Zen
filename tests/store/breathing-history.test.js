/**
 * Tier 5: breathing session history parity between the vendored
 * Bubble-Breathing HistoryContext and the native
 * src/components/breathing/history.ts. Both persist the legacy
 * `bubbleBreathingHistory` key and announce changes with the same
 * `subapp-sync` / `zen-sync` events the hub consumes; these tests
 * transpile the real native sources and execute them against a mock
 * localStorage to prove the channel is identical.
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

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'zen-bb-history-test-'));
for (const rel of [
  'src/platform/storage.ts',
  'src/platform/historyStore.ts',
  'src/services/streak.ts',
  'src/services/zenStore.ts',
  'src/components/breathing/history.ts',
  'src/components/breathing/text.ts',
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
const storage = require(path.join(tmpDir, 'platform', 'storage.js'));
const history = require(path.join(tmpDir, 'components', 'breathing', 'history.js'));
const text = require(path.join(tmpDir, 'components', 'breathing', 'text.js'));

function freshStorage() {
  mock = new MockStorage();
  events = [];
  globalThis.localStorage = mock;
  storage.__resetStorageBackend();
  return mock;
}

const HISTORY_KEY = 'bubbleBreathingHistory';
const FINISHED_SESSION = {
  retentionSeconds: 100,
  retentionTimes: [42, 58],
  rounds: 2,
  speed: 'custom-3.6',
  sensations: [],
};

describe('Tier 5: breathing history parity (vendored <-> native)', () => {
  beforeEach(() => freshStorage());

  it('T5.H1: a finished session lands on the legacy key with the vendored record shape and sync events', () => {
    const id = history.addBreathingSession(FINISHED_SESSION);
    assert.match(id, /^\d+$/);
    const stored = JSON.parse(mock.getItem(HISTORY_KEY));
    assert.strictEqual(stored.length, 1);
    const { date, ...rest } = stored[0];
    assert.deepStrictEqual(rest, { ...FINISHED_SESSION, id });
    assert.ok(Number.isFinite(Date.parse(date)), 'date must be an ISO timestamp');
    const sync = events.filter((e) => e.type === 'subapp-sync');
    assert.strictEqual(sync.length, 1);
    assert.deepStrictEqual(sync[0].detail, { type: 'history', app: 'bubble' });
    assert.strictEqual(events.filter((e) => e.type === 'zen-sync').length, 1);
  });

  it('T5.H2: newest session is first and the history is capped at 500 entries', () => {
    const seed = Array.from({ length: 500 }, (_, i) => ({
      id: `seed-${i}`,
      date: new Date(Date.now() - i * 1000).toISOString(),
      retentionSeconds: i,
      rounds: 1,
      speed: 'fast',
      sensations: [],
    }));
    mock.setItem(HISTORY_KEY, JSON.stringify(seed));
    const id = history.addBreathingSession(FINISHED_SESSION);
    const stored = history.loadBreathingHistory();
    assert.strictEqual(stored.length, 500);
    assert.strictEqual(stored[0].id, id);
  });

  it('T5.H3: update, remove and clear rewrite the legacy list and re-dispatch the sync events', () => {
    const id = history.addBreathingSession(FINISHED_SESSION);
    history.updateBreathingSession(id, { sensations: ['calm', 'heat'] });
    assert.deepStrictEqual(history.loadBreathingHistory()[0].sensations, ['calm', 'heat']);
    history.removeBreathingSession(id);
    assert.deepStrictEqual(history.loadBreathingHistory(), []);
    history.addBreathingSession(FINISHED_SESSION);
    history.clearBreathingHistory();
    assert.deepStrictEqual(history.loadBreathingHistory(), []);
    assert.strictEqual(events.filter((e) => e.type === 'subapp-sync').length, 5);
  });

  it('T5.H4: a corrupt legacy payload loads as empty and is quarantined verbatim', () => {
    mock.setItem(HISTORY_KEY, 'not-json{');
    assert.deepStrictEqual(history.loadBreathingHistory(), []);
    assert.strictEqual(mock.getItem(`${HISTORY_KEY}_quarantine`), 'not-json{');
  });

  it('T5.H5: streaks are computed from the legacy dates with the shared streak service', () => {
    const today = new Date();
    const yesterday = new Date(Date.now() - 86_400_000);
    const entries = [today, yesterday].map((d, i) => ({
      id: `s${i}`,
      date: d.toISOString(),
      retentionSeconds: 30,
      rounds: 1,
      speed: 'fast',
      sensations: [],
    }));
    assert.deepStrictEqual(history.breathingStreaks(entries), { currentStreak: 2, longestStreak: 2 });
    assert.deepStrictEqual(history.breathingStreaks([]), { currentStreak: 0, longestStreak: 0 });
  });

  it('T5.H6: the historical best reads per-round times from the hub store and totals from the legacy list', () => {
    mock.setItem(
      'zen_wimhof_store',
      JSON.stringify({
        breathingHistory: [
          {
            id: 'a',
            date: new Date().toISOString(),
            retentionSeconds: 105,
            retentionTimes: [30, 75],
            rounds: 2,
            speed: 'fast',
          },
        ],
      }),
    );
    mock.setItem(
      HISTORY_KEY,
      JSON.stringify([
        { id: 'b', date: new Date().toISOString(), retentionSeconds: 80, rounds: 1, speed: 'fast', sensations: [] },
      ]),
    );
    assert.strictEqual(history.historicalBestRetention(), 80);
    // The hub store absorbs legacy records on load, so the store-only path
    // is checked against a fresh storage without the legacy list.
    freshStorage();
    mock.setItem(
      'zen_wimhof_store',
      JSON.stringify({
        breathingHistory: [
          {
            id: 'a',
            date: new Date().toISOString(),
            retentionSeconds: 105,
            retentionTimes: [30, 75],
            rounds: 2,
            speed: 'fast',
          },
        ],
      }),
    );
    assert.strictEqual(history.historicalBestRetention(), 75);
  });

  it('T5.H7: time formatting and placeholder substitution match the vendored helpers verbatim', () => {
    assert.strictEqual(text.formatTime(45), '45s');
    assert.strictEqual(text.formatTime(60), '60s (1m)');
    assert.strictEqual(text.formatTime(75), '75s (1m 15s)');
    assert.strictEqual(text.formatTime(600), '600s (10m)');
    assert.strictEqual(text.formatTimeDigital(0), '00:00');
    assert.strictEqual(text.formatTimeDigital(65), '01:05');
    assert.strictEqual(text.formatTimeDigital(600), '10:00');
    const dict = { roundInfo: 'Ronda {current} de {total}' };
    assert.strictEqual(text.tr(dict, 'roundInfo', { current: 2, total: 5 }), 'Ronda 2 de 5');
    assert.strictEqual(text.tr(dict, 'missingKey'), 'missingKey');
  });
});
