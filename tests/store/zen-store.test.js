/**
 * Tier 5: Real behaviour tests for src/services/zenStore.ts (Block 1 —
 * safe persistence). Unlike the string-matching suites, these transpile the
 * actual TypeScript sources with the project's own `typescript` dependency
 * and execute them against a mock localStorage with fault injection.
 *
 * Covers audit findings 1 (validated, atomic import), 2 (defensive load +
 * quarantine), 5 (ISO dates and complete legacy sync) and 6 (persistence
 * failures are propagated, not silently reported as success).
 *
 * The second describe block covers the Omega -> Zen clean rename: automatic
 * `omega_*` -> `zen_*` key migration at startup and acceptance of legacy
 * backups (Omega appName, `omega_*` config spellings).
 */
import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, '..', '..');

// --- Transpile the real sources to CJS in a temp dir -----------------------
// TypeScript 7 no longer ships the JS compiler API (no ts.transpileModule),
// so transpilation goes through the project's own tsc CLI instead: same
// options as before (CommonJS, ES2020, esModuleInterop), emit-only.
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
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'zen-store-test-'));
for (const rel of ['src/platform/storage.ts', 'src/services/streak.ts', 'src/services/zenStore.ts']) {
  const source = fs.readFileSync(path.join(PROJECT_ROOT, rel), 'utf8');
  const outputText = transpileToCjs(source, path.basename(rel));
  const outPath = path.join(tmpDir, rel.replace(/^src\//, '').replace(/\.ts$/, '.js'));
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, outputText);
}
const storage = require(path.join(tmpDir, 'platform', 'storage.js'));
const store = require(path.join(tmpDir, 'services', 'zenStore.js'));

// --- Mock localStorage with fault injection --------------------------------
class MockStorage {
  constructor() {
    this.map = new Map();
    this.failKeys = new Set();
    this.failAll = false;
  }
  getItem(key) {
    return this.map.has(key) ? this.map.get(key) : null;
  }
  setItem(key, value) {
    if (this.failAll || this.failKeys.has(key)) {
      const err = new Error('Quota exceeded');
      err.name = 'QuotaExceededError';
      throw err;
    }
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
function freshStorage() {
  mock = new MockStorage();
  globalThis.localStorage = mock;
  storage.__resetStorageBackend();
  return mock;
}

const STORE_KEY = 'zen_wimhof_store';
const PREV_KEY = 'zen_wimhof_store_prev';
const BUBBLE_KEY = 'bubbleBreathingHistory';
const HYDRO_KEY = 'hydrocicleHistory';

function backupPayload(overrides = {}) {
  return JSON.stringify({
    appName: 'Zen Wim Hof Method Suite',
    exportedAt: '2024-03-01T00:00:00.000Z',
    version: 1,
    data: {
      version: 1,
      breathingHistory: [],
      coldHistory: [],
      pushUpHistory: [],
      challengeDays: [],
      badges: [],
      ...overrides,
    },
  });
}

const ISO_BREATHING = {
  id: 'b-2024-01-15',
  date: '2024-01-15T10:00:00.000Z',
  rounds: 3,
  retentionTimes: [60, 90, 95],
  totalRetentionTime: 245,
  breathsPerRound: 30,
  pace: 'fast',
};
const ISO_COLD = {
  id: 'c-2024-01-16',
  date: '2024-01-16T07:30:00.000Z',
  type: 'contrast',
  totalColdTime: 120,
  totalWarmTime: 300,
  rounds: 2,
};

describe('Tier 5: zenStore safe persistence', () => {
  beforeEach(() => {
    freshStorage();
  });

  it('T5.S1: valid backup imports and syncs complete legacy formats', () => {
    const result = store.importBackupJson(
      backupPayload({
        breathingHistory: [ISO_BREATHING],
        coldHistory: [ISO_COLD],
        pushUpHistory: [{ id: 'p-1', date: '2024-01-17T09:00:00.000Z', pushUps: 12, retentionSeconds: 45 }],
      }),
      'overwrite',
    );
    assert.strictEqual(result.success, true);

    const loaded = store.loadWimHofStore();
    assert.strictEqual(loaded.breathingHistory.length, 1);
    assert.strictEqual(loaded.breathingHistory[0].date, Date.parse('2024-01-15T10:00:00.000Z'));
    assert.strictEqual(loaded.coldHistory.length, 1);
    assert.strictEqual(loaded.pushUpHistory.length, 1);

    // Legacy Bubble record: ISO date, retentionSeconds and speed present.
    const bubbleLegacy = JSON.parse(mock.getItem(BUBBLE_KEY));
    assert.strictEqual(bubbleLegacy[0].date, '2024-01-15T10:00:00.000Z');
    assert.strictEqual(bubbleLegacy[0].retentionSeconds, 245);
    assert.strictEqual(bubbleLegacy[0].speed, 'fast');

    // Legacy Hydro record: totalColdTime plus hot/cold/total durations.
    const hydroLegacy = JSON.parse(mock.getItem(HYDRO_KEY));
    assert.strictEqual(hydroLegacy[0].totalColdTime, 120);
    assert.strictEqual(hydroLegacy[0].hotDuration, 300);
    assert.strictEqual(hydroLegacy[0].coldDuration, 120);
    assert.strictEqual(hydroLegacy[0].totalTime, 420);
  });

  it('T5.S2: foreign backup is rejected and leaves the store untouched', () => {
    store.importBackupJson(backupPayload({ breathingHistory: [ISO_BREATHING] }), 'overwrite');
    const prevBefore = mock.getItem(PREV_KEY);
    const foreign = JSON.stringify({
      appName: 'Some Other App',
      version: 1,
      data: { breathingHistory: [], coldHistory: [] },
    });
    const result = store.importBackupJson(foreign, 'overwrite');
    assert.strictEqual(result.success, false);
    const loaded = store.loadWimHofStore();
    assert.strictEqual(loaded.breathingHistory.length, 1);
    assert.strictEqual(mock.getItem(PREV_KEY), prevBefore, 'rejected import must not touch the recovery copy');
  });

  it('T5.S3: future-version and unrelated JSON are rejected', () => {
    const futurePayload = JSON.stringify({
      appName: 'Zen Wim Hof Method Suite',
      version: 999,
      data: { version: 999, breathingHistory: [], coldHistory: [], pushUpHistory: [], challengeDays: [], badges: [] },
    });
    const future = store.importBackupJson(futurePayload, 'overwrite');
    assert.strictEqual(future.success, false);

    const unrelated = store.importBackupJson(
      JSON.stringify({ breathingHistory: [], coldHistory: [], unrelated: true }),
      'overwrite',
    );
    assert.strictEqual(unrelated.success, false);

    const notJson = store.importBackupJson('{oops', 'overwrite');
    assert.strictEqual(notJson.success, false);
  });

  it('T5.S4: malformed records are dropped and counted, never persisted raw', () => {
    const result = store.importBackupJson(
      backupPayload({
        breathingHistory: [
          {
            id: 'b-bad-nums',
            date: '2024-01-15T10:00:00.000Z',
            rounds: 2,
            retentionTimes: ['abc'],
            totalRetentionTime: 'zzz',
          },
          { id: 'b-no-date', rounds: 2, retentionTimes: [30] },
          null,
        ],
        coldHistory: [{ id: 'c-bad', date: '2024-01-16T07:30:00.000Z', totalColdTime: 'zzz' }],
        pushUpHistory: [null, { id: 'p-ok', date: '2024-01-17T09:00:00.000Z', pushUps: 5, retentionSeconds: 30 }],
      }),
      'overwrite',
    );
    assert.strictEqual(result.success, true);
    assert.strictEqual(result.dropped.pushUpsDropped, 1);
    assert.strictEqual(result.dropped.breathingDropped, 2);

    // The store must load cleanly afterwards (this exact shape used to brick
    // every subsequent start) and contain only finite numbers.
    const loaded = store.loadWimHofStore();
    assert.strictEqual(loaded.breathingHistory.length, 1);
    assert.ok(loaded.breathingHistory[0].retentionTimes.every((t) => Number.isFinite(t)));
    assert.ok(Number.isFinite(loaded.breathingHistory[0].totalRetentionTime));
    assert.strictEqual(loaded.coldHistory[0].totalColdTime, 0);
    assert.strictEqual(loaded.pushUpHistory.length, 1);
    const persistedRaw = mock.getItem(STORE_KEY);
    assert.ok(!persistedRaw.includes('"date":null'), 'no NaN may be persisted as null dates');
  });

  it('T5.S5: a failing write mid-import rolls back every key', () => {
    // Seed an empty but valid live store.
    store.importBackupJson(backupPayload({}), 'overwrite');
    mock.removeItem(PREV_KEY);
    const bubbleBefore = mock.getItem(BUBBLE_KEY);

    mock.failKeys.add('zen_badges');
    const result = store.importBackupJson(
      backupPayload({
        breathingHistory: [ISO_BREATHING],
        coldHistory: [ISO_COLD],
      }),
      'overwrite',
    );
    assert.strictEqual(result.success, false);

    const loaded = store.loadWimHofStore();
    assert.strictEqual(loaded.breathingHistory.length, 0, 'rolled-back import must not leak records');
    assert.strictEqual(loaded.coldHistory.length, 0);
    assert.strictEqual(mock.getItem(PREV_KEY), null, 'recovery copy write must be rolled back too');
    assert.strictEqual(mock.getItem(BUBBLE_KEY), bubbleBefore);
  });

  it('T5.S6: restorePreviousStore swaps back the pre-import store', () => {
    store.importBackupJson(backupPayload({ breathingHistory: [ISO_BREATHING] }), 'overwrite');
    assert.strictEqual(store.loadWimHofStore().breathingHistory.length, 1);

    store.importBackupJson(
      backupPayload({
        breathingHistory: [{ ...ISO_BREATHING, id: 'b-other', date: '2024-05-05T10:00:00.000Z' }],
      }),
      'overwrite',
    );
    assert.strictEqual(store.loadWimHofStore().breathingHistory[0].id, 'b-other');

    assert.strictEqual(store.restorePreviousStore(), true);
    assert.strictEqual(store.loadWimHofStore().breathingHistory[0].id, 'b-2024-01-15');

    // Restoring is itself undoable (swap semantics).
    assert.strictEqual(store.restorePreviousStore(), true);
    assert.strictEqual(store.loadWimHofStore().breathingHistory[0].id, 'b-other');

    freshStorage();
    assert.strictEqual(store.restorePreviousStore(), false, 'no recovery copy -> false, no crash');
  });

  it('T5.S7: a partial store ({"version":1}) loads as a valid empty store', () => {
    mock.setItem(STORE_KEY, '{"version":1}');
    const loaded = store.loadWimHofStore();
    assert.deepStrictEqual(loaded.breathingHistory, []);
    assert.deepStrictEqual(loaded.coldHistory, []);
    assert.deepStrictEqual(loaded.pushUpHistory, []);
    assert.strictEqual(loaded.challengeDays.length, 20);
    assert.strictEqual(loaded.badges.length, 10);
    // And it keeps loading on the next start.
    assert.strictEqual(store.loadWimHofStore().challengeDays.length, 20);
  });

  it('T5.S8: unparseable payloads are quarantined, first copy kept', () => {
    mock.setItem(STORE_KEY, '{not json');
    mock.setItem(BUBBLE_KEY, '##bad##');
    const loaded = store.loadWimHofStore();
    assert.deepStrictEqual(loaded.breathingHistory, []);
    assert.strictEqual(mock.getItem('zen_wimhof_store_quarantine'), '{not json');
    assert.strictEqual(mock.getItem('bubbleBreathingHistory_quarantine'), '##bad##');

    // A second corruption must not overwrite the first quarantined copy.
    mock.setItem(STORE_KEY, '{second corruption');
    store.loadWimHofStore();
    assert.strictEqual(mock.getItem('zen_wimhof_store_quarantine'), '{not json');
  });

  it('T5.S9: legacy ISO dates survive migration exactly (never become "today")', () => {
    mock.setItem(
      BUBBLE_KEY,
      JSON.stringify([
        { id: 'legacy-b', date: '2024-01-15T10:00:00.000Z', retentionSeconds: 95, rounds: 3, speed: 'fast' },
      ]),
    );
    mock.setItem(
      HYDRO_KEY,
      JSON.stringify([
        {
          id: 'legacy-h',
          date: '2024-02-20T08:00:00.000Z',
          rounds: 2,
          hotDuration: 300,
          coldDuration: 60,
          totalColdTime: 60,
          totalTime: 360,
        },
      ]),
    );
    const loaded = store.loadWimHofStore();
    assert.strictEqual(loaded.breathingHistory.length, 1);
    assert.strictEqual(loaded.breathingHistory[0].date, Date.parse('2024-01-15T10:00:00.000Z'));
    assert.strictEqual(loaded.breathingHistory[0].totalRetentionTime, 95);
    assert.strictEqual(loaded.breathingHistory[0].pace, 'fast');
    assert.strictEqual(loaded.coldHistory.length, 1);
    assert.strictEqual(loaded.coldHistory[0].date, Date.parse('2024-02-20T08:00:00.000Z'));
    assert.strictEqual(loaded.coldHistory[0].totalWarmTime, 300);
    assert.strictEqual(loaded.coldHistory[0].totalColdTime, 60);
  });

  it('T5.S10: record functions report persistence failure instead of silent success', () => {
    // Resolve the storage backend while healthy, then fill the quota.
    store.loadWimHofStore();
    mock.failAll = true;
    const failed = store.recordBreathingSession({
      id: 'b-quota',
      date: Date.now(),
      rounds: 1,
      retentionTimes: [30],
      totalRetentionTime: 30,
    });
    assert.strictEqual(failed, false);
    const failedPushUp = store.recordPushUpSession({
      id: 'p-quota',
      date: Date.now(),
      pushUps: 3,
      retentionSeconds: 20,
    });
    assert.strictEqual(failedPushUp, false);

    mock.failAll = false;
    const ok = store.recordBreathingSession({
      id: 'b-quota',
      date: Date.now(),
      rounds: 1,
      retentionTimes: [30],
      totalRetentionTime: 30,
    });
    assert.strictEqual(ok, true);
    assert.strictEqual(store.loadWimHofStore().breathingHistory.length, 1);
  });

  it('T5.S11: parseDateMs accepts numbers, numeric strings and ISO, rejects the rest', () => {
    assert.strictEqual(store.parseDateMs(1705312800000), 1705312800000);
    assert.strictEqual(store.parseDateMs('1705312800000'), 1705312800000);
    assert.strictEqual(store.parseDateMs('2024-01-15T10:00:00.000Z'), Date.parse('2024-01-15T10:00:00.000Z'));
    assert.strictEqual(store.parseDateMs('abc'), null);
    assert.strictEqual(store.parseDateMs(''), null);
    assert.strictEqual(store.parseDateMs(NaN), null);
    assert.strictEqual(store.parseDateMs(undefined), null);
    assert.strictEqual(store.parseDateMs(null), null);
  });

  it('T5.S12: merge import deduplicates and keeps legacy metrics readable', () => {
    store.importBackupJson(backupPayload({ breathingHistory: [ISO_BREATHING] }), 'overwrite');
    const merged = store.importBackupJson(
      backupPayload({
        breathingHistory: [ISO_BREATHING], // duplicate by id + date
        coldHistory: [ISO_COLD],
      }),
      'merge',
    );
    assert.strictEqual(merged.success, true);
    const loaded = store.loadWimHofStore();
    assert.strictEqual(loaded.breathingHistory.length, 1, 'duplicate session must not be merged twice');
    assert.strictEqual(loaded.coldHistory.length, 1);

    // The Hub reads total retention from the legacy key: it must not read 0.
    const bubbleLegacy = JSON.parse(mock.getItem(BUBBLE_KEY));
    const totalRetention = bubbleLegacy.reduce((sum, item) => sum + (Number(item.retentionSeconds) || 0), 0);
    assert.strictEqual(totalRetention, 245);
  });

  it('T5.S13: a backup with a giant retentionTimes array is rejected whole, live store untouched', () => {
    store.importBackupJson(backupPayload({ breathingHistory: [ISO_BREATHING] }), 'overwrite');
    const storeBefore = mock.getItem(STORE_KEY);
    const prevBefore = mock.getItem(PREV_KEY);

    const giant = backupPayload({
      breathingHistory: [{ ...ISO_BREATHING, id: 'b-giant', retentionTimes: new Array(200000).fill(60) }],
    });
    const rejected = store.importBackupJson(giant, 'overwrite');
    assert.strictEqual(rejected.success, false);
    assert.ok(rejected.message, 'a wholesale rejection must carry an explanation');
    assert.strictEqual(store.importBackupJson(giant, 'merge').success, false, 'merge mode rejects it too');

    assert.strictEqual(mock.getItem(STORE_KEY), storeBefore, 'live store must be byte-identical after rejection');
    assert.strictEqual(mock.getItem(PREV_KEY), prevBefore, 'recovery copy must not be touched by a rejected import');
    const loaded = store.loadWimHofStore();
    assert.strictEqual(loaded.breathingHistory.length, 1);
    assert.strictEqual(loaded.breathingHistory[0].id, 'b-2024-01-15');

    // A valid backup still imports normally afterwards (merge and overwrite
    // semantics unchanged for well-formed data).
    const merged = store.importBackupJson(backupPayload({ coldHistory: [ISO_COLD] }), 'merge');
    assert.strictEqual(merged.success, true);
    assert.strictEqual(store.loadWimHofStore().coldHistory.length, 1);
    assert.strictEqual(store.loadWimHofStore().breathingHistory.length, 1);
  });

  it('T5.S14: a backup with a giant sensations array is rejected whole too', () => {
    const giant = backupPayload({
      coldHistory: [{ ...ISO_COLD, sensations: new Array(5000).fill('cold') }],
    });
    const rejected = store.importBackupJson(giant, 'overwrite');
    assert.strictEqual(rejected.success, false);
    assert.ok(rejected.message);
    assert.strictEqual(mock.getItem(STORE_KEY), null, 'nothing may be persisted by a rejected import');
    assert.strictEqual(store.loadWimHofStore().coldHistory.length, 0);
  });

  it('T5.S15: oversized stored arrays are truncated on load and badge evaluation never spreads', () => {
    // A store already carrying an oversized retentionTimes (written by a
    // buggy or hostile source) must load truncated instead of bricking
    // every subsequent start.
    mock.setItem(
      STORE_KEY,
      JSON.stringify({
        version: 1,
        breathingHistory: [
          {
            id: 'b-poison',
            date: 1705312800000,
            rounds: 3,
            retentionTimes: new Array(5000).fill(130),
            totalRetentionTime: 650000,
          },
        ],
        coldHistory: [],
        pushUpHistory: [],
        challengeDays: [],
        badges: [],
      }),
    );
    const loaded = store.loadWimHofStore();
    assert.strictEqual(loaded.breathingHistory.length, 1);
    assert.ok(
      loaded.breathingHistory[0].retentionTimes.length <= 1000,
      'stored arrays are truncated to the cap on load',
    );
    assert.ok(
      loaded.badges.find((b) => b.id === 'retention_2m').unlocked,
      'badges still evaluate over the truncated data',
    );

    // Direct evaluation over an in-memory store with a giant array: the old
    // Math.max(...times) spread threw a RangeError at this size.
    const skeleton = store.normalizeStoreData({});
    const bigStore = {
      version: 1,
      breathingHistory: [
        {
          id: 'b-big',
          date: 1705312800000,
          rounds: 1,
          retentionTimes: new Array(200000).fill(130),
          totalRetentionTime: 26000000,
        },
      ],
      coldHistory: [],
      pushUpHistory: [],
      challengeDays: skeleton.challengeDays,
      badges: skeleton.badges,
    };
    assert.doesNotThrow(() => store.evaluateBadges(bigStore, 0));
    assert.ok(bigStore.badges.find((b) => b.id === 'retention_2m').unlocked);
  });

  it('T5.S16: hub record functions no longer mirror into the legacy keys (M-03)', () => {
    // The legacy keys are the sub-apps' own persistence: a session the
    // sub-app recorded itself lives there, and the hub must leave that
    // list byte-identical when IT records — the store is the single
    // source of truth, the key is not its mirror.
    mock.setItem(
      BUBBLE_KEY,
      JSON.stringify([
        { id: 'subapp-1', date: '2024-01-10T08:00:00.000Z', retentionSeconds: 80, rounds: 3, speed: 'slow' },
      ]),
    );
    const legacyBefore = mock.getItem(BUBBLE_KEY);

    const ok = store.recordBreathingSession({
      id: 'hub-b1',
      date: Date.now(),
      rounds: 2,
      retentionTimes: [40, 50],
      totalRetentionTime: 90,
    });
    assert.strictEqual(ok, true);
    assert.strictEqual(mock.getItem(BUBBLE_KEY), legacyBefore, 'hub record must not write the legacy key');

    // The store holds both sessions: the hub-recorded one directly and
    // the sub-app's own, absorbed by reconciliation on load.
    const loaded = store.loadWimHofStore();
    assert.ok(loaded.breathingHistory.some((s) => s.id === 'hub-b1'));
    assert.ok(loaded.breathingHistory.some((s) => String(s.id) === 'subapp-1'));
    // Reconciliation reads the legacy key; it never rewrites it.
    assert.strictEqual(mock.getItem(BUBBLE_KEY), legacyBefore);

    // Same for cold: a hub-recorded session leaves HYDRO_KEY untouched.
    const okCold = store.recordColdSession({
      id: 'hub-c1',
      date: Date.now(),
      type: 'free_shower',
      totalColdTime: 60,
    });
    assert.strictEqual(okCold, true);
    assert.strictEqual(mock.getItem(HYDRO_KEY), null);
    assert.ok(store.loadWimHofStore().coldHistory.some((s) => s.id === 'hub-c1'));
  });

  it('T5.S17: store histories rotate at 5000 sessions per type, oldest out (M-03)', () => {
    // Seed 4 999 breathing sessions through the real import path,
    // newest first (the store's invariant), then record past the cap.
    const base = 1700000000000;
    const seed = [];
    for (let i = 0; i < 4999; i++) {
      seed.push({
        id: `seed-${i}`,
        date: base + (4999 - i) * 1000,
        rounds: 1,
        retentionTimes: [30],
        totalRetentionTime: 30,
      });
    }
    const imported = store.importBackupJson(backupPayload({ breathingHistory: seed }), 'overwrite');
    assert.strictEqual(imported.success, true);
    assert.strictEqual(store.loadWimHofStore().breathingHistory.length, 4999);

    store.recordBreathingSession({
      id: 'new-1',
      date: base + 5000000,
      rounds: 1,
      retentionTimes: [31],
      totalRetentionTime: 31,
    });
    store.recordBreathingSession({
      id: 'new-2',
      date: base + 5001000,
      rounds: 1,
      retentionTimes: [32],
      totalRetentionTime: 32,
    });

    const loaded = store.loadWimHofStore();
    assert.strictEqual(loaded.breathingHistory.length, 5000, 'history is capped at 5000 per type');
    assert.ok(loaded.breathingHistory.some((s) => s.id === 'new-1'));
    assert.ok(loaded.breathingHistory.some((s) => s.id === 'new-2'));
    assert.ok(
      loaded.breathingHistory.some((s) => s.id === 'seed-0'),
      'the newest seeded sessions stay',
    );
    assert.ok(!loaded.breathingHistory.some((s) => s.id === 'seed-4998'), 'the oldest session rotated out');

    // The persisted store itself is capped, not just the in-memory view.
    assert.strictEqual(JSON.parse(mock.getItem(STORE_KEY)).breathingHistory.length, 5000);

    // The import recovery copy is a rotated store too: importing over a
    // full history keeps _prev at the cap, never above it.
    const again = store.importBackupJson(backupPayload({ coldHistory: [ISO_COLD] }), 'merge');
    assert.strictEqual(again.success, true);
    assert.strictEqual(JSON.parse(mock.getItem(PREV_KEY)).breathingHistory.length, 5000);
  });

  it('T5.S18: an over-cap persisted store loads rotated (M-03)', () => {
    // A store written before the cap existed (or by another writer) with
    // more than 5000 sessions of one type loads trimmed to the newest
    // 5000, and the trimmed form is what gets persisted back.
    const base = 1700000000000;
    const over = [];
    for (let i = 0; i < 5001; i++) {
      over.push({
        id: `over-${i}`,
        date: base + (5001 - i) * 1000,
        rounds: 1,
        retentionTimes: [30],
        totalRetentionTime: 30,
      });
    }
    mock.setItem(
      STORE_KEY,
      JSON.stringify({
        version: 1,
        breathingHistory: over,
        coldHistory: [],
        pushUpHistory: [],
        challengeDays: [],
        badges: [],
      }),
    );
    const loaded = store.loadWimHofStore();
    assert.strictEqual(loaded.breathingHistory.length, 5000);
    assert.ok(
      loaded.breathingHistory.some((s) => s.id === 'over-0'),
      'the newest session stays',
    );
    assert.ok(!loaded.breathingHistory.some((s) => s.id === 'over-5000'), 'the oldest session rotated out');
    assert.strictEqual(JSON.parse(mock.getItem(STORE_KEY)).breathingHistory.length, 5000);
  });
});

describe('Tier 5: Omega -> Zen key migration and legacy backups', () => {
  beforeEach(() => {
    freshStorage();
  });

  const LEGACY_KEYS = {
    omega_wimhof_store: JSON.stringify({
      version: 1,
      breathingHistory: [ISO_BREATHING],
      coldHistory: [],
      pushUpHistory: [],
      challengeDays: [],
      badges: [],
    }),
    omega_wimhof_store_prev: '{"version":1,"breathingHistory":[]}',
    omega_wimhof_store_quarantine: '{not json',
    omega_pushup_history: '[{"id":"p-1"}]',
    omega_challenge_days: '[{"day":1}]',
    omega_badges: '[{"id":"first_breath"}]',
    omega_language: 'en',
    omega_theme: 'light',
    omega_zoom: '125',
    omega_cold_pacing: 'true',
  };

  it('T5.M1: seeded omega_* keys migrate to zen_* with values intact and legacy keys removed', () => {
    for (const [key, value] of Object.entries(LEGACY_KEYS)) mock.setItem(key, value);

    storage.migrateLegacyStorageKeys();

    for (const [legacyKey, value] of Object.entries(LEGACY_KEYS)) {
      const newKey = legacyKey.replace(/^omega_/, 'zen_');
      assert.strictEqual(mock.getItem(newKey), value, `${newKey} must hold the legacy value verbatim`);
      assert.strictEqual(mock.getItem(legacyKey), null, `${legacyKey} must be removed after migration`);
    }

    // The migrated store loads through the normal path.
    const loaded = store.loadWimHofStore();
    assert.strictEqual(loaded.breathingHistory.length, 1);
    assert.strictEqual(loaded.breathingHistory[0].id, 'b-2024-01-15');
  });

  it('T5.M2: migration is idempotent — a second pass changes nothing', () => {
    for (const [key, value] of Object.entries(LEGACY_KEYS)) mock.setItem(key, value);
    storage.migrateLegacyStorageKeys();
    const afterFirst = Array.from(mock.map.entries()).sort();

    storage.migrateLegacyStorageKeys();
    assert.deepStrictEqual(Array.from(mock.map.entries()).sort(), afterFirst);
  });

  it('T5.M3: an existing zen_* value is never overwritten by a legacy one', () => {
    mock.setItem('omega_language', 'en');
    mock.setItem('zen_language', 'fr');
    storage.migrateLegacyStorageKeys();
    assert.strictEqual(mock.getItem('zen_language'), 'fr');
  });

  it('T5.M4: a legacy Omega backup imports and its omega_* configs land on zen_* keys', () => {
    const legacyBackup = JSON.stringify({
      appName: 'Omega Wim Hof Method Suite',
      exportedAt: '2024-03-01T00:00:00.000Z',
      version: 1,
      data: {
        version: 1,
        breathingHistory: [ISO_BREATHING],
        coldHistory: [ISO_COLD],
        pushUpHistory: [],
        challengeDays: [],
        badges: [],
      },
      configs: {
        omega_language: 'en',
        omega_theme: 'light',
        omega_zoom: '125',
      },
    });
    const result = store.importBackupJson(legacyBackup, 'overwrite');
    assert.strictEqual(result.success, true);
    assert.strictEqual(mock.getItem('zen_language'), 'en');
    assert.strictEqual(mock.getItem('zen_theme'), 'light');
    assert.strictEqual(mock.getItem('zen_zoom'), '125');
    assert.strictEqual(mock.getItem('omega_language'), null, 'import must write the new key spelling only');
    assert.strictEqual(store.loadWimHofStore().breathingHistory.length, 1);
  });

  it('T5.M5: export uses the Zen appName, zen_* config keys and current values', () => {
    mock.setItem('zen_language', 'de');
    const parsed = JSON.parse(store.exportBackupJson());
    assert.strictEqual(parsed.appName, 'Zen Wim Hof Method Suite');
    assert.strictEqual(parsed.configs.zen_language, 'de');
    assert.strictEqual(parsed.configs.omega_language, undefined);
  });

  it('T5.M6: module configs and safety acks round-trip through export/import (escoba D2)', () => {
    storage.storageSetJson('bubbleBreathingConfig', { speed: 'slow', rounds: 7, breaths: 33, volume: 0.9 });
    storage.storageSetJson('hydrocicleConfig', { hotDuration: 300, coldDuration: 120, rounds: 2 });
    mock.setItem('zen_safety_ack_breathing', 'true');
    mock.setItem('zen_safety_ack_cold', 'true');

    const exported = store.exportBackupJson();
    const payload = JSON.parse(exported);
    assert.strictEqual(payload.configs.zen_safety_ack_breathing, 'true');
    assert.strictEqual(payload.configs.zen_safety_ack_cold, 'true');
    assert.strictEqual(payload.configs.bubbleBreathingConfig.rounds, 7);
    assert.strictEqual(payload.configs.hydrocicleConfig.coldDuration, 120);

    // A different device: nothing stored, then the backup is imported.
    mock.clear();
    storage.__resetStorageBackend();
    const result = store.importBackupJson(exported, 'overwrite');
    assert.strictEqual(result.success, true);
    assert.deepStrictEqual(storage.storageGetJson('bubbleBreathingConfig', {}), {
      speed: 'slow',
      rounds: 7,
      breaths: 33,
      volume: 0.9,
    });
    assert.deepStrictEqual(storage.storageGetJson('hydrocicleConfig', {}), {
      hotDuration: 300,
      coldDuration: 120,
      rounds: 2,
    });
    assert.strictEqual(mock.getItem('zen_safety_ack_breathing'), 'true');
    assert.strictEqual(mock.getItem('zen_safety_ack_cold'), 'true');
  });

  it('T5.M7: a backup without ack keys never revokes acks given on this device (escoba D2)', () => {
    mock.setItem('zen_safety_ack_breathing', 'true');
    const oldShapeBackup = JSON.stringify({
      appName: 'Zen Wim Hof Method Suite',
      exportedAt: '2024-03-01T00:00:00.000Z',
      version: 1,
      data: { version: 1, breathingHistory: [], coldHistory: [], pushUpHistory: [], challengeDays: [], badges: [] },
      configs: { zen_language: 'en' },
    });
    const result = store.importBackupJson(oldShapeBackup, 'overwrite');
    assert.strictEqual(result.success, true);
    assert.strictEqual(mock.getItem('zen_safety_ack_breathing'), 'true', 'an old backup must not revoke a local ack');
    assert.strictEqual(mock.getItem('zen_safety_ack_cold'), null, 'an ack never given stays absent');

    // A forged non-'true' ack value in a backup is ignored, not restored.
    const forged = JSON.parse(oldShapeBackup);
    forged.configs.zen_safety_ack_cold = 'yes';
    const forgedResult = store.importBackupJson(JSON.stringify(forged), 'overwrite');
    assert.strictEqual(forgedResult.success, true);
    assert.strictEqual(mock.getItem('zen_safety_ack_cold'), null, "only the exact 'true' restores an ack");
  });
});
