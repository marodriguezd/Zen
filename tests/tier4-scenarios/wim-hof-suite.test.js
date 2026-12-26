import { describe, it } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { readProjectFile } from '../helpers/test-utils.js';

// M-02 sanitation (14 Dec 2026): most of this suite previously
// re-implemented its subject inside the test — a copied challenge
// schedule (S6), local badge evaluation (S8), a local backup merge
// (S9), local formatters and state machines (S12, S14–S19, S22, S24),
// and raw localStorage round-trips of records the test itself had just
// written (S7, S10, S13, S20, S21). Those tests could not fail when the
// app changed. They now either execute the REAL zenStore module
// (transpiled below with the project's own tsc, the Tier 5 pattern) or
// pin the real production sources. Deleted outright: S9 (backup
// export/import/merge is exercised for real in Tier 5: T5.S1, T5.S5,
// T5.S6, T5.S12, T5.M5), S10 (legacy-key reconciliation is exercised
// for real in Tier 5: T5.S1, T5.S9, T5.M1–M4) and S13 (a JSON
// round-trip of the test's own write; real load/sanitisation lives in
// Tier 5: T5.S4, T5.S7, T5.S8). Untouched, because they already test
// real code: S11's source pins, S23, S25, S26, S27.

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, '..', '..');

// --- Transpile the real sources to CJS in a temp dir (Tier 5 pattern) --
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
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'zen-t4-test-'));
for (const rel of ['src/platform/storage.ts', 'src/services/streak.ts', 'src/services/zenStore.ts']) {
  const source = fs.readFileSync(path.join(PROJECT_ROOT, rel), 'utf8');
  const outputText = transpileToCjs(source, path.basename(rel));
  const outPath = path.join(tmpDir, rel.replace(/^src\//, '').replace(/\.ts$/, '.js'));
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, outputText);
}
const storageModule = require(path.join(tmpDir, 'platform', 'storage.js'));
const zenStore = require(path.join(tmpDir, 'services', 'zenStore.js'));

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
  storageModule.__resetStorageBackend();
}

describe('Tier 4: Wim Hof Method Suite End-to-End Tests', () => {
  it('T4.S6: 20-Day Cold Shower Challenge schedule and progression', () => {
    // Rewritten in the M-02 sanitation: the schedule and the progression
    // come from the REAL zenStore module — the exported
    // INITIAL_CHALLENGE_DAYS constant and updateChallengeDay — instead
    // of a literal copied into the test.
    freshStorage();
    const days = zenStore.INITIAL_CHALLENGE_DAYS;
    assert.strictEqual(days.length, 20, 'The challenge must span exactly 20 days');
    assert.strictEqual(days[0].targetSec, 15, 'Week 1 starts at 15s');
    assert.strictEqual(days[5].targetSec, 30, 'Week 2 is 30s');
    assert.strictEqual(days[10].targetSec, 45, 'Week 3 is 45s');
    assert.strictEqual(days[15].targetSec, 60, 'Week 4 is 60s');
    assert.ok(
      days.every((d) => d.completed === false),
      'Every challenge day must start uncompleted',
    );
    assert.deepStrictEqual(
      days.map((d) => d.day),
      Array.from({ length: 20 }, (_, i) => i + 1),
      'Challenge days must be numbered 1..20 in order',
    );

    // Progression through the real store: completing day 1 persists.
    assert.strictEqual(zenStore.updateChallengeDay(1, true, 15), true);
    const loaded = zenStore.loadWimHofStore();
    assert.strictEqual(loaded.challengeDays[0].completed, true, 'Day 1 must be completed after updateChallengeDay');
    assert.strictEqual(loaded.challengeDays[0].actualSec, 15, 'Day 1 must record the actual seconds');
    assert.strictEqual(loaded.challengeDays[1].completed, false, 'Day 2 must remain uncompleted');
  });

  it('T4.S7: Apnea push-up test session recording and retention tracking', () => {
    // Rewritten in the M-02 sanitation: the record now goes through the
    // REAL recordPushUpSession / loadWimHofStore instead of a raw
    // localStorage write performed by the test itself.
    freshStorage();
    const ok = zenStore.recordPushUpSession({
      id: 'pushup_test_1',
      date: 1700000000000,
      pushUps: 24,
      retentionSeconds: 58,
    });
    assert.strictEqual(ok, true, 'recordPushUpSession must report success');
    const loaded = zenStore.loadWimHofStore();
    assert.strictEqual(loaded.pushUpHistory.length, 1);
    assert.strictEqual(loaded.pushUpHistory[0].pushUps, 24);
    assert.strictEqual(loaded.pushUpHistory[0].retentionSeconds, 58);
  });

  it('T4.S8: Wim Hof Hexagonal badges evaluation and unlock conditions', () => {
    // Rewritten in the M-02 sanitation: badge evaluation is the REAL
    // evaluateBadges from zenStore, run over a real loaded store —
    // including the truth the old local copy got wrong (retention_2m
    // keys off the best single retention time, not the session total).
    freshStorage();
    const store = zenStore.loadWimHofStore();
    store.breathingHistory.push({
      id: 'b1',
      date: 1700000000000,
      rounds: 3,
      retentionTimes: [135],
      totalRetentionTime: 135,
    });
    store.coldHistory.push({ id: 'c1', date: 1700000000000, type: 'free_shower', totalColdTime: 60 });
    store.pushUpHistory.push({ id: 'p1', date: 1700000000000, pushUps: 15, retentionSeconds: 40 });

    const changed = zenStore.evaluateBadges(store, 7);
    assert.strictEqual(changed, true, 'evaluateBadges must report the unlocks');
    const byId = (id) => store.badges.find((b) => b.id === id);
    assert.strictEqual(byId('first_breath').unlocked, true);
    assert.strictEqual(byId('first_ice').unlocked, true);
    assert.strictEqual(byId('retention_2m').unlocked, true, 'A 135s best retention must unlock retention_2m');
    assert.strictEqual(byId('retention_3m').unlocked, false, 'A 135s best retention must NOT unlock retention_3m');
    assert.strictEqual(byId('pushup_apnea').unlocked, true);
    assert.strictEqual(byId('streak_7').unlocked, true);
    assert.strictEqual(byId('streak_21').unlocked, false, 'A 7-day streak must NOT unlock streak_21');
  });

  it('T4.S11: Blind cold shower guidance with 5-second preparation buffer and milestone chimes', async () => {
    // M-02 sanitation (14 Dec 2026): the local countdown arithmetic
    // and the copied isMilestone function were removed — they asserted
    // on themselves. Everything below pins the REAL sources (the 60 s
    // cadence in both implementations, the deduped countdown beep, the
    // soundscape track guards and the protected native persistence),
    // plus the preparation-buffer pin at the end.
    // Source pin: BOTH implementations of the cadence must implement the
    // same 60 s cadence and must not keep the old 15 s chain — the
    // native hydro session hook (contrast sessions) and the hub's
    // ChallengesScreen (20-day challenge shower). PR #37 fixed only the
    // hydro copy; the challenge shower kept beeping at 15 s until its
    // own copy was fixed.
    const fs = await import('node:fs');
    const path = await import('node:path');
    const timerSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/hydro/useHydroSession.ts'), 'utf8');
    assert.ok(timerSrc.includes('elapsedSec % 60 === 0'), 'Hydro session hook must fire cold milestones every 60 s');
    assert.ok(
      !timerSrc.includes('elapsedSec === 15 ||'),
      'Hydro session hook must not keep the old 15 s milestone chain',
    );
    const challengesSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/ChallengesScreen.tsx'), 'utf8');
    assert.ok(challengesSrc.includes('elapsedSec % 60 === 0'), 'ChallengesScreen must fire cold milestones every 60 s');
    assert.ok(
      !challengesSrc.includes('elapsedSec === 15'),
      'ChallengesScreen must not keep the old 15 s milestone chain',
    );

    // Source pin (audit H-01, 14 Dec 2026): the final countdown beep must
    // be deduplicated per second like the milestone and prep cues in the
    // same file — unguarded, it fired on every animation frame (~300
    // beeps with haptics instead of 5, one per second).
    assert.ok(
      challengesSrc.includes('remaining !== lastCountdownSecRef.current'),
      'ChallengesScreen must guard the final countdown beep with lastCountdownSecRef',
    );
    assert.ok(
      challengesSrc.includes('lastCountdownSecRef.current = remaining'),
      'ChallengesScreen must record the last countdown second it beeped',
    );
    assert.ok(
      !challengesSrc.includes('if (remaining > 0 && remaining <= 5) {'),
      'ChallengesScreen must not call the countdown beep unguarded',
    );

    // Source pin (audit V-01, 14 Dec 2026): HTMLAudioElement.src returns
    // the resolved absolute URL, so comparing it against the relative
    // track path is always "different" and every effect run reassigns
    // src — since the effect depends on config.volume, moving the volume
    // slider restarted the soundscape from zero. The native sites must
    // never compare against audio.src with !==: the session apps gate
    // the assignment on an endsWith check against the expected track,
    // and both config screens remember the previewed track in a ref.
    // Since 1.2.3 the cold module has no soundscape at all (Miguel's
    // call: no ambient track there), so the positive gates below pin
    // only the breathing sites that still play one; the negative pin
    // keeps covering all four files.
    const bubbleAppSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/breathing/BreathingApp.tsx'),
      'utf8',
    );
    const hydroAppSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/hydro/HydroApp.tsx'), 'utf8');
    const bubbleConfigSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/breathing/BreathingConfigScreen.tsx'),
      'utf8',
    );
    const hydroConfigSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/hydro/HydroConfigScreen.tsx'),
      'utf8',
    );
    for (const [name, fileSrc] of [
      ['BreathingApp', bubbleAppSrc],
      ['HydroApp', hydroAppSrc],
      ['BreathingConfigScreen', bubbleConfigSrc],
      ['HydroConfigScreen', hydroConfigSrc],
    ]) {
      assert.ok(
        !fileSrc.includes('.src !== src'),
        `${name} must not compare audio.src against the relative track path`,
      );
    }
    for (const [name, fileSrc] of [['BreathingApp', bubbleAppSrc]]) {
      assert.ok(
        fileSrc.includes('if (!audio.src?.endsWith(expectedSrc))'),
        `${name} must gate src assignment on the expected track suffix`,
      );
    }
    for (const [name, fileSrc] of [['BreathingConfigScreen', bubbleConfigSrc]]) {
      assert.ok(
        fileSrc.includes('testTrackRef.current !== src'),
        `${name} must gate preview src assignment on testTrackRef`,
      );
    }

    // Source pin (audit V-02, 14 Dec 2026): both histories once grew
    // without bound and persisted with an unguarded setItem inside the
    // effect — once the quota fills, that throws QuotaExceededError on
    // every history change and the loss is silent. Both native history
    // modules must cap the history at 500 sessions when adding, persist
    // through their protected persist helper (one retry with the newest
    // half, then a console.warn), and the settings persistence must warn
    // instead of throwing too — that warn now lives in the shared
    // storage layer both config saves route through.
    // Escoba piece 3 (25 Dec 2026): the two implementations became one —
    // the pinned shape now lives in the shared helper
    // (src/platform/historyStore.ts) and each module file only binds
    // its key and app name to the factory. The pin follows the code:
    // same properties, asserted once on the helper, plus the binding
    // asserted on both modules.
    const helperSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/platform/historyStore.ts'), 'utf8');
    assert.ok(
      helperSrc.includes('MAX_HISTORY_SESSIONS = 500'),
      'Shared history helper must cap the history at 500 sessions',
    );
    assert.ok(
      helperSrc.includes('.slice(0, MAX_HISTORY_SESSIONS)'),
      'Shared history helper must apply the history cap when adding a session',
    );
    assert.ok(
      helperSrc.includes('persist(sessions);'),
      'Shared history helper must persist through its protected persist helper',
    );
    assert.ok(
      helperSrc.includes('console.warn'),
      'Shared history helper must leave a console.warn trace when persistence fails',
    );
    assert.ok(
      !helperSrc.includes('localStorage.setItem'),
      'Shared history helper must not persist with an unguarded setItem',
    );
    const bubbleHistorySrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/breathing/history.ts'),
      'utf8',
    );
    const hydroHistorySrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/hydro/history.ts'), 'utf8');
    for (const [name, fileSrc, binding] of [
      [
        'Breathing history',
        bubbleHistorySrc,
        "createModuleHistory<BreathingHistoryEntry>(BREATHING_HISTORY_KEY, 'bubble')",
      ],
      ['Hydro history', hydroHistorySrc, "createModuleHistory<HydroHistoryEntry>(HYDRO_HISTORY_KEY, 'hydro')"],
    ]) {
      assert.ok(fileSrc.includes(binding), `${name} must bind its key and app name to the shared history helper`);
      assert.ok(
        !fileSrc.includes('localStorage.setItem'),
        `${name} must not persist the history with an unguarded setItem`,
      );
    }
    const storageSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/platform/storage.ts'), 'utf8');
    assert.ok(
      storageSrc.includes("console.warn('Storage quota exceeded for key:', key)"),
      'The shared storage layer must warn (not throw) when a settings write exceeds the quota',
    );
    const bubbleConfigStoreSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/breathing/config.ts'),
      'utf8',
    );
    assert.ok(
      bubbleConfigStoreSrc.includes('platformStorage.setJson(BREATHING_CONFIG_KEY, config)'),
      'Breathing settings must persist through the guarded storage layer',
    );
    const hydroConfigStoreSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/hydro/config.ts'), 'utf8');
    assert.ok(
      hydroConfigStoreSrc.includes('platformStorage.setJson(HYDRO_CONFIG_KEY, config)'),
      'Hydro settings must persist through the guarded storage layer',
    );

    // Preparation buffer pin: the 5 s prep countdown beeps once per
    // second, deduped by lastPrepSecRef like its sibling cues (the
    // prep cue is the third deduped cue in ChallengesScreen).
    assert.ok(
      challengesSrc.includes('remPrep !== lastPrepSecRef.current'),
      'ChallengesScreen must dedupe the prep countdown cue with lastPrepSecRef',
    );
    assert.ok(challengesSrc.includes('setPrepCountdown(5)'), 'ChallengesScreen prep countdown must start at 5 seconds');
  });

  it('T4.S12: Wim Hof round-by-round retention bar chart formatting and best round detection', () => {
    // Rewritten in the M-02 sanitation: the statistics and the digital
    // format are RoundRetentionBarChart's real code (hub component).
    // Pin the real computations and the real formatter: max over the
    // rounds, total via reduce, rounded average, best round = index of
    // the max, and m:ss formatting over sanitized seconds (unpadded
    // minutes, zero-padded seconds).
    const src = readProjectFile('src/components/RoundRetentionBarChart.tsx') || '';
    assert.ok(src.length > 0, 'RoundRetentionBarChart.tsx must exist');
    assert.match(
      src,
      /const maxInSession = validTimes\.reduce\(\(m, t\) => Math\.max\(m, t\), 1\);/,
      'Chart must compute the session max over the valid round times (reduce, never a spread: audit M-01)',
    );
    assert.match(
      src,
      /const totalRetention = validTimes\.reduce\(\(acc, t\) => acc \+ t, 0\);/,
      'Chart must total the round times with reduce',
    );
    assert.match(
      src,
      /const avgRetention = Math\.round\(totalRetention \/ validTimes\.length\);/,
      'Chart must average with Math.round',
    );
    assert.match(
      src,
      /const bestRoundIndex = validTimes\.indexOf\(validTimes\.reduce\(\(m, t\) => Math\.max\(m, t\), 0\)\);/,
      'Best round must be the index of the max round time',
    );
    assert.ok(
      // biome-ignore lint/suspicious/noTemplateCurlyInString: the ${...} here is literal source text being pinned, not a placeholder in this test
      src.includes("return `${m}:${s < 10 ? '0' : ''}${s}`;"),
      'Chart formatTimeDigital must render m:ss (unpadded minutes, padded seconds)',
    );
    assert.match(
      src,
      /const safeSec = Number\.isFinite\(seconds\) && seconds >= 0 \? Math\.round\(seconds\) : 0;/,
      'Chart formatTimeDigital must sanitize non-finite or negative input to 0',
    );
  });

  it('T4.S14: Target retention open stopwatch verification', () => {
    // Rewritten in the M-02 sanitation: the stopwatch and the target
    // guard are the native session hook's real code, and the progress
    // formula is BreathingRetentionScreen's. The target cue fires
    // exactly once when the running total reaches the configured target
    // (latched by targetReachedRef) and the stopwatch stays open —
    // reaching the target plays a cue, it does not stop the session.
    const src = readProjectFile('src/components/breathing/useBreathingSession.ts') || '';
    assert.match(
      src,
      /config\.targetRetentionSec > 0 && totalSec >= config\.targetRetentionSec && !targetReachedRef\.current/,
      'Retention timer must fire the target cue when totalSec reaches the configured target, once',
    );
    assert.match(
      src,
      /targetReachedRef\.current = true;\s*playTargetReachedCue\(config\.volume\);/,
      'Retention timer must latch and play the target cue',
    );
    const screen = readProjectFile('src/components/breathing/BreathingRetentionScreen.tsx') || '';
    assert.match(
      screen,
      /const target = config\.targetRetentionSec;/,
      'Retention screen must alias the configured target',
    );
    assert.match(
      screen,
      /Math\.min\(100, Math\.round\(\(retentionTime \/ target\) \* 100\)\)/,
      'Retention screen target progress must be min(100, round(retention/target * 100))',
    );
  });

  it('T4.S15: Water temperature logging, unit conversion, and summary formatting', () => {
    // Rewritten in the M-02 sanitation: the old version exercised a
    // local summary formatter and C/F converters copied into the test —
    // and no temperature converter exists anywhere in the app (units
    // are stored and displayed exactly as recorded). What the app
    // really does is format the recent-activity summary in useZenStats:
    // the water temperature rides as a badge in its recorded unit, and
    // the round count uses the language dictionary's singular/plural
    // units. Pin the real formatting code.
    const src = readProjectFile('src/hooks/useZenStats.ts') || '';
    assert.ok(
      // biome-ignore lint/suspicious/noTemplateCurlyInString: the ${...} here is literal source text being pinned, not a placeholder in this test
      src.includes("` • ${item.waterTemp}°${item.tempUnit || 'C'}`"),
      'Activity summary must append the water temperature badge in the recorded unit when present',
    );
    assert.match(
      src,
      /item\.waterTemp !== undefined && item\.waterTemp !== null/,
      'The temperature badge must only appear when a temperature was recorded',
    );
    assert.match(
      src,
      /count === 1 \? langDict\.roundUnit \|\| 'ronda' : langDict\.roundsUnit \|\| 'rondas'/,
      'Round counts must use the dictionary singular/plural units',
    );
  });

  it('T4.S16: Cold exposure 4s/6s calm breathing pacing cadence and persistence', () => {
    // Rewritten in the M-02 sanitation: the pacing segmentation and its
    // persistence are HydroShowerScreen's real code — a 10-second cycle
    // (inhale while cycleSec < 4, exhale for the remaining 6), 4000 /
    // 6000 ms sphere durations, and the toggle persisted under
    // zen_cold_pacing through platformStorage and restored on mount.
    const src = readProjectFile('src/components/hydro/HydroShowerScreen.tsx') || '';
    assert.match(src, /const PACING_KEY = 'zen_cold_pacing';/, 'HydroShowerScreen must name the shared pacing key');
    assert.match(
      src,
      /platformStorage\.getItem\(PACING_KEY\) === 'true'/,
      'HydroShowerScreen must restore the pacing toggle from zen_cold_pacing',
    );
    assert.match(
      src,
      /platformStorage\.setItem\(PACING_KEY, String\(next\)\)/,
      'HydroShowerScreen must persist the pacing toggle under zen_cold_pacing',
    );
    assert.match(
      src,
      /const isPacingInhale = cycleSec < 4;/,
      'Pacing inhale must cover cycle seconds 0-3 of the 10s cycle',
    );
    assert.match(src, /durationMs = 4000;/, 'Pacing inhale must run 4000ms');
    assert.match(src, /durationMs = 6000;/, 'Pacing exhale must run 6000ms');
  });

  it('T4.S17: Recovery breath hold duration customization (10s, 15s, 20s, 30s)', () => {
    // Rewritten in the M-02 sanitation: the recovery timeline is the
    // native session hook's real arithmetic — fixed 3s inhale and 3s
    // exhale around a configurable hold — and the offered hold values
    // are the real config screen option list. Pin both.
    const src = readProjectFile('src/components/breathing/useBreathingSession.ts') || '';
    assert.match(src, /const RECOVERY_INHALE_MS = 3000;/, 'Recovery inhale must be 3000ms');
    assert.match(src, /const RECOVERY_EXHALE_MS = 3000;/, 'Recovery exhale must be 3000ms');
    assert.match(
      src,
      /const holdDurationMs = \(config\.recoveryDurationSec \|\| 15\) \* 1000;/,
      'Recovery hold must come from config.recoveryDurationSec (default 15s)',
    );
    assert.match(
      src,
      /const totalRecoveryMs = RECOVERY_INHALE_MS \+ holdDurationMs \+ RECOVERY_EXHALE_MS;/,
      'Total recovery must be inhale + hold + exhale',
    );
    assert.match(
      src,
      /elapsed < RECOVERY_INHALE_MS \+ holdDurationMs/,
      'The holding sub-phase must span until inhale + hold elapses',
    );
    const configSrc = readProjectFile('src/components/breathing/BreathingConfigScreen.tsx') || '';
    assert.match(
      configSrc,
      /const RECOVERY_OPTIONS = \[10, 15, 20, 30\];/,
      'Config screen must offer recovery holds of 10/15/20/30s',
    );
    assert.match(configSrc, /RECOVERY_OPTIONS\.map\(\(sec\) =>/, 'Config screen must render the recovery options');
  });

  it('T4.S18: Real-time Personal Best detection and open-ended celebration during retention', () => {
    // Rewritten in the M-02 sanitation: PB detection is the native
    // session hook's real code — the historical best is computed by
    // breathing/history.ts from the unified store's records (best
    // single retention time per session) and the celebration fires
    // once, live, the first second the running total passes a best of
    // at least 30s, without closing the stopwatch.
    const historySrc = readProjectFile('src/components/breathing/history.ts') || '';
    assert.match(
      historySrc,
      /for \(const t of s\.retentionTimes\) best = Math\.max\(best, t\);/,
      "PB must consider each session's best retention time (loop, never a spread: audit M-01)",
    );
    const src = readProjectFile('src/components/breathing/useBreathingSession.ts') || '';
    assert.match(
      src,
      /historicalBestRef\.current = historicalBestRetention\(\);/,
      'Retention timer must store the historical best in historicalBestRef',
    );
    assert.match(
      src,
      /historicalBestRef\.current >= 30 &&\s*totalSec > historicalBestRef\.current &&\s*!pbReachedRef\.current/,
      'PB celebration must require a best of at least 30s and fire the first second past it, once',
    );
    assert.match(
      src,
      /pbReachedRef\.current = true;\s*setIsNewPb\(true\);\s*playPersonalBestCue\(config\.volume\);/,
      'PB celebration must latch, flag the new PB and play the PB cue',
    );
  });

  it('T4.S19: Clean-room physiological breathing cadence speed calculations (Lenta, Normal, Rápida, Personalizada)', () => {
    // Rewritten in the M-02 sanitation: the cadence table is parsed out
    // of the REAL SPEED_SETTINGS in breathing/config.ts (the old test
    // asserted on a copy of the table), and the custom-timing split is
    // pinned to the real getBreathTiming.
    const src = readProjectFile('src/components/breathing/config.ts') || '';
    const tableMatch = src.match(
      /export const SPEED_SETTINGS: Record<string, \{ inhale: number; exhale: number \}> = \{([\s\S]*?)\};/,
    );
    assert.ok(tableMatch, 'breathing/config.ts must export the SPEED_SETTINGS table');
    const table = {};
    for (const m of tableMatch[1].matchAll(/(\w+): \{ inhale: (\d+), exhale: (\d+) \}/g)) {
      table[m[1]] = { inhale: Number(m[2]), exhale: Number(m[3]) };
    }
    assert.deepStrictEqual(Object.keys(table).sort(), ['fast', 'slow', 'standard']);

    // Lenta: 4.0s cycle (15 rpm)
    assert.strictEqual(table.slow.inhale + table.slow.exhale, 4000);
    assert.strictEqual(Math.round(60000 / 4000), 15);

    // Normal: 3.2s cycle (~19 rpm)
    assert.strictEqual(table.standard.inhale + table.standard.exhale, 3200);
    assert.strictEqual(Math.round(60000 / 3200), 19);

    // Rápida: 2.3s cycle (~26 rpm)
    assert.strictEqual(table.fast.inhale + table.fast.exhale, 2300);
    assert.strictEqual(Math.round(60000 / 2300), 26);

    // Personalizada: getBreathTiming splits the total 60/40, and the
    // custom speed routes through it.
    assert.match(src, /const inhale = totalMs \* 0\.6;/, 'getBreathTiming must split custom totals 60/40');
    assert.match(
      src,
      /return getBreathTiming\(config\.customTime \* 1000\);/,
      'Custom speed must route through getBreathTiming',
    );
  });

  it('T4.S20: Breathwork bodily sensations multi-select check-in and persistence round-trip', () => {
    // Rewritten in the M-02 sanitation: the round-trip now runs through
    // the REAL store (recordBreathingSession + updateBreathingSession +
    // loadWimHofStore) instead of the test writing and re-reading its
    // own JSON.
    freshStorage();
    const record = {
      id: 'sens_session_1',
      date: 1700000000000,
      rounds: 3,
      retentionTimes: [60, 90, 120],
      totalRetentionTime: 270,
      sensations: ['tingling', 'calm', 'euphoria'],
    };
    assert.strictEqual(zenStore.recordBreathingSession(record), true);
    let loaded = zenStore.loadWimHofStore();
    assert.strictEqual(loaded.breathingHistory.length, 1);
    assert.deepStrictEqual(loaded.breathingHistory[0].sensations, ['tingling', 'calm', 'euphoria']);

    // Toggle sensations through the real update path: remove euphoria,
    // add heat.
    assert.strictEqual(
      zenStore.updateBreathingSession('sens_session_1', { sensations: ['tingling', 'calm', 'heat'] }),
      true,
    );
    loaded = zenStore.loadWimHofStore();
    assert.deepStrictEqual(loaded.breathingHistory[0].sensations, ['tingling', 'calm', 'heat']);
  });

  it('T4.S21: Cold exposure physiological response check-in and persistence round-trip', () => {
    // Rewritten in the M-02 sanitation: the round-trip runs through the
    // REAL recordColdSession / loadWimHofStore instead of the test
    // writing and re-reading its own JSON.
    freshStorage();
    const record = {
      id: 'cold_sens_1',
      date: 1700000000000,
      type: 'free_shower',
      totalColdTime: 60,
      waterTemp: 12,
      tempUnit: 'C',
      sensations: ['no_shivering', 'core_control', 'energized'],
    };
    assert.strictEqual(zenStore.recordColdSession(record), true);
    const loaded = zenStore.loadWimHofStore();
    assert.strictEqual(loaded.coldHistory.length, 1);
    assert.deepStrictEqual(loaded.coldHistory[0].sensations, ['no_shivering', 'core_control', 'energized']);
    assert.strictEqual(loaded.coldHistory[0].waterTemp, 12);
    assert.strictEqual(loaded.coldHistory[0].tempUnit, 'C');
  });

  it('T4.S22: Multi-round Wim Hof breathing cycle resets breath counter between rounds (Breathing -> Retention -> Recovery -> Round 2 Breathing)', () => {
    // Rewritten in the M-02 sanitation: the reset is the native session
    // hook's real effect — leaving the breathing phase (or stopping)
    // zeroes the breath counter and the accumulated time, and
    // completing the last breath of a round resets the counter before
    // transitioning to retention. Pin both real reset sites.
    const src = readProjectFile('src/components/breathing/useBreathingSession.ts') || '';
    assert.match(
      src,
      /useEffect\(\(\) => \{\s*if \(!isPlaying \|\| phase !== 'breathing'\) \{\s*breathRef\.current = 0;/,
      'Leaving the breathing phase must reset the breath counter',
    );
    assert.match(
      src,
      /if \(breathRef\.current >= config\.breaths\) \{\s*stopBreathLoop\(\);\s*breathRef\.current = 0;[\s\S]*?setPhase\('retention'\);/,
      'Completing the last breath must reset the counter and transition to retention',
    );
  });

  it('T4.S23: Full 6-language translation key parity across Hub, Breathing, and Hydro (es, en, fr, de, it, zh)', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const langs = ['es', 'en', 'fr', 'de', 'it', 'zh'];

    const parseDict = (relPath) => {
      const txt = fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
      const out = {};
      for (const lang of langs) {
        const re = new RegExp(`\\b${lang}:\\s*\\{([\\s\\S]*?)\\n\\s{2}\\}`, 'm');
        const m = txt.match(re);
        assert.ok(m, `${relPath} must define language block "${lang}"`);
        const keys = (m[1].match(/^\s{4}([a-zA-Z0-9_]+):/gm) || []).map((s) => s.trim().replace(':', ''));
        out[lang] = new Set(keys);
      }
      return out;
    };

    // Since the native rebuild there is ONE dictionary: the hub's
    // src/translations.ts serves the hub and both native modules (their
    // text.ts files are formatting helpers with no dictionary of their
    // own), so the parity audit runs over that single file.
    for (const file of ['src/translations.ts']) {
      const dict = parseDict(file);
      const baseKeys = dict.es;
      for (const lang of langs) {
        const missing = [...baseKeys].filter((k) => !dict[lang].has(k));
        assert.deepStrictEqual(missing, [], `${file} (${lang}) is missing keys: ${missing.join(', ')}`);
        const extra = [...dict[lang]].filter((k) => !baseKeys.has(k));
        assert.deepStrictEqual(extra, [], `${file} (${lang}) has extra keys not in es: ${extra.join(', ')}`);
      }
    }
  });

  it('T4.S25: Placeholder parity across the 6 languages in Hub, Breathing, and Hydro', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const langs = ['es', 'en', 'fr', 'de', 'it', 'zh'];

    const parseValues = (relPath) => {
      const txt = fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
      const out = {};
      for (const lang of langs) {
        const re = new RegExp(`\\b${lang}:\\s*\\{([\\s\\S]*?)\\n\\s{2}\\}`, 'm');
        const m = txt.match(re);
        assert.ok(m, `${relPath} must define language block "${lang}"`);
        const values = {};
        const entryRe = /^\s{4}([a-zA-Z0-9_]+):\s*(?:'([^']*)'|"([^"]*)")/gm;
        let e = entryRe.exec(m[1]);
        while (e !== null) {
          values[e[1]] = e[2] !== undefined ? e[2] : e[3];
          e = entryRe.exec(m[1]);
        }
        out[lang] = values;
      }
      return out;
    };

    const placeholders = (s) => [...new Set([...s.matchAll(/\{([a-zA-Z0-9_]+)\}/g)].map((x) => x[1]))].sort();

    // One dictionary since the native rebuild (see T4.S23): the audit
    // runs over the hub's src/translations.ts alone.
    for (const file of ['src/translations.ts']) {
      const dict = parseValues(file);
      for (const key of Object.keys(dict.es)) {
        assert.ok(key in dict.en, `${file}: key "${key}" must have a parseable value in es and en`);
        const base = placeholders(dict.es[key]);
        for (const lang of langs) {
          assert.ok(key in dict[lang], `${file} (${lang}) is missing a parseable value for key "${key}"`);
          assert.deepStrictEqual(
            placeholders(dict[lang][key]),
            base,
            `${file} (${lang}) key "${key}" placeholders differ from es: ${JSON.stringify(placeholders(dict[lang][key]))} vs ${JSON.stringify(base)}`,
          );
        }
      }
    }
  });

  it('T4.S26: Closed language set — a persisted removed locale (pt) falls back to English', async () => {
    const fs = await import('node:fs');
    const os = await import('node:os');
    const path = await import('node:path');
    const { execFileSync } = await import('node:child_process');
    const { createRequire } = await import('node:module');

    // Transpile the real hub translations module with the project's own
    // tsc CLI (same pattern as the Tier 5 store tests) and execute it
    // against a stubbed localStorage/window.
    const root = process.cwd();
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'zen-i18n-'));
    const inFile = path.join(dir, 'translations.ts');
    fs.writeFileSync(inFile, fs.readFileSync(path.join(root, 'src/translations.ts'), 'utf8'));
    // translations.ts reads the persisted language through the storage
    // facade (src/platform/storage.ts) since the Preferences migration;
    // the facade has no static imports, so it transpiles alongside into
    // the mirrored platform/ layout the compiled output requires.
    fs.mkdirSync(path.join(dir, 'platform'));
    const storageFile = path.join(dir, 'platform', 'storage.ts');
    fs.writeFileSync(storageFile, fs.readFileSync(path.join(root, 'src/platform/storage.ts'), 'utf8'));
    execFileSync(
      path.join(root, 'node_modules', '.bin', 'tsc'),
      [
        inFile,
        storageFile,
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
    const require2 = createRequire(path.join(dir, 'translations.js'));
    const mod = require2(path.join(dir, 'translations.js'));

    assert.deepStrictEqual([...mod.SUPPORTED_LANGUAGES], ['es', 'en', 'fr', 'de', 'it', 'zh']);
    assert.strictEqual(mod.normalizeLanguage('pt'), 'en');
    assert.strictEqual(mod.normalizeLanguage('xx'), 'en');
    assert.strictEqual(mod.normalizeLanguage(null), 'en');
    assert.strictEqual(mod.normalizeLanguage('de'), 'de');
    assert.strictEqual(mod.normalizeLanguage('zh'), 'zh');

    const store = new Map();
    globalThis.window = {};
    globalThis.localStorage = {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: (k) => store.delete(k),
    };
    // The storage facade probed for a backend when the module graph was
    // required above (no localStorage existed yet, so it cached the
    // memory fallback); reset it so it re-probes and sees this stub —
    // the facade's own test hook, on the same module instance.
    require2(path.join(dir, 'platform', 'storage.js')).__resetStorageBackend();
    try {
      store.set('zen_language', 'pt');
      assert.strictEqual(
        mod.getActiveTranslation('tabChallenges', 'FALLBACK'),
        mod.HUB_TRANSLATIONS.en.tabChallenges,
        'persisted pt must resolve to English strings',
      );
      store.set('zen_language', 'de');
      assert.strictEqual(
        mod.getActiveTranslation('tabChallenges', 'FALLBACK'),
        mod.HUB_TRANSLATIONS.de.tabChallenges,
        'a supported persisted language must be honoured',
      );
      store.delete('zen_language');
      assert.strictEqual(
        mod.getActiveTranslation('tabChallenges', 'FALLBACK'),
        mod.HUB_TRANSLATIONS.es.tabChallenges,
        'no persisted language keeps the historical Spanish default',
      );
    } finally {
      delete globalThis.window;
      delete globalThis.localStorage;
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('T4.S24: Contrast shower 5m hot / 2m cold timer targets, countdown, and duration recording', () => {
    // Rewritten in the M-02 sanitation: phase selection, targets and
    // duration recording are the native hydro session hook's real code
    // — the session starts hot when a hot duration is configured
    // (otherwise cold), each phase target comes from the config
    // durations, and the round results record the actual per-phase
    // durations. Pin the real decision points.
    const src = readProjectFile('src/components/hydro/useHydroSession.ts') || '';
    assert.match(
      src,
      /const initialPhase = cfg\.hotDuration > 0 \? 'hot' : 'cold';/,
      'Contrast session must start hot when hotDuration > 0, otherwise cold',
    );
    assert.match(
      src,
      /targetSecRef\.current = cfg\.hotDuration;/,
      'The hot phase target must come from config.hotDuration',
    );
    assert.match(
      src,
      /targetSecRef\.current = cfg\.coldDuration;/,
      'The cold phase target must come from config.coldDuration',
    );
    assert.match(
      src,
      /hotDuration: isHot \? duration : updated\[idx\]\.hotDuration/,
      'Round results must record the logged hot duration for the hot phase',
    );
    assert.match(
      src,
      /coldDuration: !isHot \? duration : updated\[idx\]\.coldDuration/,
      'Round results must record the logged cold duration for the cold phase',
    );
  });

  it('T4.S27: First inhalation of a round after a full recovery animates — the timer start branch must not set the inhale sub-phase synchronously', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const src = fs.readFileSync(path.resolve(process.cwd(), 'src/components/breathing/useBreathingSession.ts'), 'utf8');

    // Device QA 1.1.2: after a FULL recovery, the exercise screen remounts and
    // the timer effect runs in the same frame, so a synchronous
    // setBreathSubPhase('inhale') in the start branch made the sphere's
    // first computed style already the inhale target — its CSS transition
    // never fired and the capsule sat frozen at full size for the whole
    // first inhale of rounds 2+. The start branch must only arm the first
    // breath; the inhale itself is delegated to the first tick.
    const startIdx = src.indexOf('if (breathRef.current === 0)');
    assert.ok(startIdx >= 0, 'useBreathingSession must keep its first-breath start branch');
    const startBlock = src.slice(startIdx, src.indexOf('\n      }', startIdx));
    assert.ok(startBlock.includes('breathRef.current = 1'), 'start branch must still arm breath 1');
    assert.ok(startBlock.includes('setCurrentBreath(1)'), 'start branch must still publish breath 1');
    assert.ok(
      !startBlock.includes("setBreathSubPhase('inhale')"),
      "start branch must NOT set the 'inhale' sub-phase synchronously (capsule freeze, device QA 1.1.2)",
    );

    // The first inhale is delegated, not lost: the tick's guarded branch is
    // what applies it once the remounted sphere has painted at idle scale —
    // the same path every subsequent breath takes.
    assert.match(
      src,
      /subPhaseRef\.current !== 'inhale'\) \{\s*subPhaseRef\.current = 'inhale';\s*setBreathSubPhase\('inhale'\);/,
      "the tick must keep its `!== 'inhale'` branch that applies the inhale sub-phase",
    );
  });

  it('T4.S29: The last breath of a round carries a warning beep at its inhale onset (cold-shower countdown recipe)', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const audio = fs.readFileSync(path.resolve(process.cwd(), 'src/services/zenAudioService.ts'), 'utf8');
    const src = fs.readFileSync(path.resolve(process.cwd(), 'src/components/breathing/useBreathingSession.ts'), 'utf8');

    // Miguel's ask (21 Dec 2026): using Zen eyes-closed or half asleep,
    // the last breath before the retention must be KNOWN as the last —
    // like the cold shower warns before the cold starts. The warning is
    // a cue of its own in the audio service, and it reuses that shower
    // warning's exact recipe: the countdown beep at its final pitch.
    assert.match(
      audio,
      /export function playLastBreathWarningCue\(volume: number\) \{\s*playCountdownBeep\(volume, 1\);\s*\}/,
      'the warning cue must be the countdown beep at its final second (playCountdownBeep(volume, 1))',
    );
    assert.match(
      audio,
      /secondsRemaining === 1 \? 576 : 432/,
      'the countdown recipe must keep its final-pitch rule (576Hz on the last second)',
    );
    assert.match(
      audio,
      /playSingingBowl\(pitch, 0\.4, volume \* 0\.7, \[\{ ratio: 1\.0, gain: 1\.0 \}\]\)/,
      'the countdown recipe must keep its short single-partial strike (0.4s bowl hit)',
    );
    // The old transition chord is a different moment and stays: it marks
    // the retention's start once the last exhale has completed.
    assert.match(
      src,
      /setPhase\('retention'\);\s*playLastBreathCue\(config\.volume\);/,
      'playLastBreathCue must still sound at the retention transition',
    );

    // The trigger lives in the breathing loop and is guarded to fire
    // exactly once, only on the round's final breath.
    const loopStart = src.indexOf('// --- Breathing phase timer');
    const loopEnd = src.indexOf('const skipToRetention', loopStart);
    assert.ok(loopStart >= 0 && loopEnd > loopStart, 'the breathing loop section must exist');
    const loop = src.slice(loopStart, loopEnd);
    assert.match(
      loop,
      /if \(breathRef\.current !== config\.breaths\) return;/,
      'the warning must be gated on the current breath being the configured last one',
    );
    assert.match(
      loop,
      /const key = `\$\{currentRound\}:\$\{breathRef\.current\}`;/,
      'the once-only guard must be keyed by round and breath',
    );
    assert.match(
      loop,
      /if \(lastBreathWarnedRef\.current === key\) return;\s*lastBreathWarnedRef\.current = key;\s*playLastBreathWarningCue\(config\.volume\);/,
      'the warning must record its key before sounding, so no path can fire it twice',
    );
    assert.match(
      src,
      /lastBreathWarnedRef\.current = null;/,
      'the warned key must reset when the breathing phase resets, so a new session warns again',
    );

    // It is called at BOTH inhale onsets of the loop — the first tick's
    // branch (breath 1, also the last when config.breaths === 1) and the
    // loop advance (every later breath) — and always alongside the
    // breath's own inhale chime: added, never a substitute.
    assert.strictEqual(
      (loop.match(/warnIfLastBreath\(\);/g) || []).length,
      2,
      'warnIfLastBreath must be called at exactly the two inhale onsets of the breathing loop',
    );
    assert.strictEqual(
      (loop.match(/playInhaleCue\(config\.volume, timings\.inhale\);/g) || []).length,
      2,
      'both inhale onsets must keep their inhale chime (the warning is added, not a substitute)',
    );

    // Skipping to retention is a deliberate jump, not a natural last
    // breath: it must not warn.
    const skipBlock = src.slice(loopEnd, src.indexOf('// --- Retention phase timer', loopEnd));
    assert.ok(
      !skipBlock.includes('playLastBreathWarningCue') && !skipBlock.includes('warnIfLastBreath'),
      'skipToRetention must not fire the last-breath warning',
    );
  });

  it('T4.S28: Progress screen strings come from the language dictionary, not hard-coded Spanish (audit M-05)', () => {
    // The Progress screen used to hard-code ~15 user-facing strings in
    // Spanish (backup paragraph, import errors and modal buttons,
    // heatmap legend, chart totals) while neighbouring labels already
    // went through langDict, so any non-Spanish language saw a mixed
    // screen. Pin the real sources: every one of those strings is now
    // read from the dictionary (the `|| '…'` Spanish fallback is the
    // file's established pattern for missing keys), and the old
    // un-keyed renderings do not come back. Key parity across the six
    // languages is T4.S23's job; the exact Spanish wording is pinned
    // against the dictionary below.
    const progress = readProjectFile('src/components/ProgressScreen.tsx') || '';
    const stats = readProjectFile('src/hooks/useZenStats.ts') || '';
    const chart = readProjectFile('src/components/RoundRetentionBarChart.tsx') || '';
    const dict = readProjectFile('src/translations.ts') || '';
    assert.ok(progress.length > 0 && stats.length > 0 && chart.length > 0 && dict.length > 0);

    for (const key of [
      'copyClipboardErrorMsg',
      'importErrorMsg',
      'importFileErrorMsg',
      'readFileErrorMsg',
      'backupPrivacyDesc',
      'heatmapLegendBothLabel',
      'cancelActionLabel',
      'importActionBtn',
      'mergeShortLabel',
      'overwriteShortLabel',
      'maxLabel',
    ]) {
      assert.ok(progress.includes(`langDict.${key}`), `ProgressScreen must read ${key} from the dictionary`);
    }
    assert.ok(
      !/setImportStatus\('/.test(progress),
      'ProgressScreen must never set a bare literal status message (import/copy errors are dictionary keys)',
    );
    assert.ok(
      !/>\s*Tus datos/.test(progress) && !/>\s*Cancelar\s*</.test(progress) && !/>\s*Ambos \(100%\)\s*</.test(progress),
      'ProgressScreen must not render the backup paragraph, Cancel button or heatmap legend as bare Spanish text',
    );
    assert.ok(!progress.includes('Importar ('), 'The paste-import button label must be composed from dictionary keys');
    assert.ok(!progress.includes('• Max:'), 'The session-row Max label must come from the dictionary');

    assert.ok(
      stats.includes('langDict.activityApneaLabel'),
      'useZenStats must read the apnea detail label from the dictionary',
    );
    assert.ok(
      stats.includes('langDict.activityColdLabel'),
      'useZenStats must read the cold detail label from the dictionary',
    );
    assert.ok(
      !stats.includes('`Apnea: ${') && !stats.includes('`Frío: ${'),
      'useZenStats must not hard-code the detail prefixes',
    );

    assert.ok(
      chart.includes('langDict.totalLabel'),
      'RoundRetentionBarChart must read the Total label from the dictionary',
    );
    assert.ok(
      chart.includes('langDict.maxLabel'),
      'RoundRetentionBarChart must read the Max label from the dictionary',
    );
    assert.ok(
      !chart.includes('Total: <strong') && !chart.includes('Max: <strong'),
      'RoundRetentionBarChart must not hard-code the Total/Max footer labels',
    );

    // The Spanish wording itself is unchanged — it now lives in the dictionary.
    assert.ok(
      dict.includes("heatmapLegendBothLabel: 'Ambos (100%)'"),
      'es heatmapLegendBothLabel must keep the original wording',
    );
    assert.ok(
      dict.includes("copyClipboardErrorMsg: 'No se pudo copiar al portapapeles.'"),
      'es copyClipboardErrorMsg must keep the original wording',
    );
    assert.ok(dict.includes("activityColdLabel: 'Frío'"), 'es activityColdLabel must keep the original wording');
  });
});
