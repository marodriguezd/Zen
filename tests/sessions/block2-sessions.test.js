/**
 * Tier 6: Session contract, navigation guard and streak unification
 * (Block 2 — audit findings 3, 4, 19, 23 and the finding-24 pacing item).
 *
 * Harness notes (why each test uses the technique it uses):
 * - The streak equivalence test (T6.4) executes the REAL code: the hub's
 *   computeStoreStreak and both native modules' streak wrappers are
 *   transpiled with the project's own TypeScript (same technique as
 *   Tier 5) and run in a child Node process pinned to TZ=Europe/Madrid
 *   with a controllable Date, so the DST cases (23 h / 25 h civil days)
 *   are genuinely exercised. Since V-11 both native history modules
 *   import the canonical src/services/streak (which computeStoreStreak
 *   delegates to); the temp layout mirrors the repo paths so those
 *   imports resolve to that very module in the child process.
 * - The pause-contract and isSessionActive tests combine source-level
 *   contract assertions with a behaviour simulation on the house dom-shim.
 *   App.tsx and the native session hooks are React code that cannot be
 *   mounted with the harness this repo has (no React renderer /
 *   testing-library anywhere in the suites — the same reason Tiers 3-4 are
 *   opaque-box). The source assertions pin the wiring that matters (exit ->
 *   reset, no DOM access in the guard), and the simulation pins the bus
 *   semantics the guard now relies on.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { setupDOMEnvironment } from '../helpers/dom-shim.js';
import { readProjectFile } from '../helpers/test-utils.js';

const _require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, '..', '..');

function sliceBetween(src, startMarker, endMarker) {
  const start = src.indexOf(startMarker);
  assert.notStrictEqual(start, -1, `marker not found: ${startMarker}`);
  const end = src.indexOf(endMarker, start);
  assert.notStrictEqual(end, -1, `marker not found: ${endMarker}`);
  return src.slice(start, end);
}

describe('Tier 6: Sessions, event contract and streak unification (Block 2)', () => {
  it('T6.1: Hub defines the shared pause/session-state contract and dispatches it typed', () => {
    const events = readProjectFile('src/types/events.d.ts') || '';
    assert.ok(events.includes('ZenPauseSessionDetail'), 'events.d.ts must declare ZenPauseSessionDetail');
    assert.ok(events.includes('exit?: boolean'), 'ZenPauseSessionDetail must carry the optional exit flag');
    assert.ok(events.includes('ZenSessionStateDetail'), 'events.d.ts must declare ZenSessionStateDetail');

    const app = readProjectFile('src/App.tsx') || '';
    assert.ok(
      app.includes('CustomEvent<ZenPauseSessionDetail>'),
      'App.tsx must dispatch zen-pause-session with the shared detail type',
    );
    assert.ok(app.includes('exit: true'), 'Confirm-exit must dispatch the pause event with exit: true');
    assert.ok(
      app.includes('CustomEvent<ZenSessionStateDetail>'),
      'App.tsx session-state listener must use the shared detail type',
    );
  });

  it('T6.2: All three zen-pause-session consumers treat exit as a full session reset/stop', () => {
    const bubble = readProjectFile('src/components/breathing/useBreathingSession.ts') || '';
    const bubbleHandler = sliceBetween(bubble, 'handlePauseSession', "addEventListener('zen-pause-session'");
    assert.ok(bubbleHandler.includes('exit'), 'Bubble handler must inspect the exit flag (finding 3)');
    assert.ok(bubbleHandler.includes('resetSession()'), 'Bubble handler must reset the session on exit');

    const hydro = readProjectFile('src/components/hydro/useHydroSession.ts') || '';
    const hydroHandler = sliceBetween(hydro, 'handlePauseSession', "addEventListener('zen-pause-session'");
    assert.ok(hydroHandler.includes('exit'), 'Hydro handler must inspect the exit flag');
    assert.ok(hydroHandler.includes('resetSession()'), 'Hydro handler must reset the session on exit');

    const challenges = readProjectFile('src/components/ChallengesScreen.tsx') || '';
    const challengesHandler = sliceBetween(challenges, 'handlePause', "addEventListener('zen-pause-session'");
    assert.ok(challengesHandler.includes('exit'), 'Challenges handler must inspect the exit flag');
    assert.ok(
      challengesHandler.includes('setIsSessionActive(false)'),
      'Challenges handler must stop the session on exit',
    );
  });

  it('T6.3: isSessionActive answers only from the event bus, never from the DOM', () => {
    const app = readProjectFile('src/App.tsx') || '';
    const guard = sliceBetween(app, 'const isSessionActive', 'const handleSelectTab');
    assert.ok(!guard.includes('querySelector'), 'isSessionActive must not query the DOM (finding 4)');
    assert.ok(!guard.includes('document.'), 'isSessionActive must not touch the document at all');
    assert.ok(guard.includes('sessionStatesRef'), 'isSessionActive must read the event-bus state ref');

    // Behaviour: screens present in the DOM (which fooled the old heuristic,
    // including the formerly duplicated exercise id) must NOT mark a session
    // active; only zen-session-state bus events may.
    const env = setupDOMEnvironment();
    try {
      const bubbleEl = env.document.createElement('div');
      bubbleEl.id = 'bubbleExerciseScreen';
      bubbleEl.className = 'screen active';
      env.root.appendChild(bubbleEl);
      const hydroEl = env.document.createElement('div');
      hydroEl.id = 'hydroExerciseScreen';
      hydroEl.className = 'screen active shower-screen';
      env.root.appendChild(hydroEl);

      const states = { bubble: false, hydro: false, challenge: false };
      env.window.addEventListener('zen-session-state', (e) => {
        if (e.detail?.app === 'bubble' || e.detail?.app === 'hydro' || e.detail?.app === 'challenge') {
          states[e.detail.app] = Boolean(e.detail.active);
        }
      });
      const isActive = (tab) =>
        tab === 'breathing' ? states.bubble : tab === 'hydro' ? states.hydro : states.challenge;

      assert.strictEqual(isActive('breathing'), false, 'DOM screens alone must not activate the guard');
      assert.strictEqual(isActive('hydro'), false, 'DOM screens alone must not activate the guard');

      env.window.dispatchEvent(
        new env.window.CustomEvent('zen-session-state', { detail: { app: 'bubble', active: true } }),
      );
      assert.strictEqual(isActive('breathing'), true, 'Bus event must activate the guard for bubble');
      assert.strictEqual(isActive('hydro'), false, 'Bubble bus event must not leak into the hydro guard');

      env.window.dispatchEvent(
        new env.window.CustomEvent('zen-session-state', { detail: { app: 'bubble', active: false } }),
      );
      assert.strictEqual(isActive('breathing'), false, 'Bus deactivation must clear the guard');
    } finally {
      env.cleanup();
    }
  });

  it('T6.4: Civil-day streaks agree across hub and both native modules on DST days (23h/25h)', () => {
    // Transpile the real implementations (Tier 5 technique). TypeScript 7
    // no longer ships the JS compiler API (no ts.transpileModule), so this
    // goes through the project's own tsc CLI: same options, emit-only.
    const tscBin = path.join(PROJECT_ROOT, 'node_modules', '.bin', 'tsc');
    const transpileViaCli = (source, fileName) => {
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
    };
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'zen-block2-test-'));
    const transpile = (absPath, outRel) => {
      const source = fs.readFileSync(absPath, 'utf8');
      const outputText = transpileViaCli(source, path.basename(absPath));
      const outPath = path.join(tmpDir, outRel);
      fs.mkdirSync(path.dirname(outPath), { recursive: true });
      fs.writeFileSync(outPath, outputText);
    };
    // Mirror the repo layout in the temp dir so relative imports resolve
    // exactly as in the app: zenStore -> ../platform/storage and ./streak,
    // and each native module's history -> ../../services/streak (the
    // canonical implementation, audit V-11).
    transpile(path.join(PROJECT_ROOT, 'src/platform/storage.ts'), 'src/platform/storage.js');
    transpile(path.join(PROJECT_ROOT, 'src/platform/historyStore.ts'), 'src/platform/historyStore.js');
    transpile(path.join(PROJECT_ROOT, 'src/services/zenStore.ts'), 'src/services/zenStore.js');
    transpile(path.join(PROJECT_ROOT, 'src/services/streak.ts'), 'src/services/streak.js');
    transpile(path.join(PROJECT_ROOT, 'src/components/breathing/history.ts'), 'src/components/breathing/history.js');
    transpile(path.join(PROJECT_ROOT, 'src/components/hydro/history.ts'), 'src/components/hydro/history.js');

    const driver = `
      const path = require('path');
      const TMP = process.argv[2];
      const map = new Map();
      globalThis.localStorage = {
        getItem: k => (map.has(k) ? map.get(k) : null),
        setItem: (k, v) => map.set(String(k), String(v)),
        removeItem: k => map.delete(k),
        clear: () => map.clear(),
        key: i => [...map.keys()][i] ?? null,
        get length() { return map.size; }
      };
      const RealDate = Date;
      const holder = { now: 0 };
      class FakeDate extends RealDate {
        constructor(...args) { super(...(args.length ? args : [holder.now])); }
        static now() { return holder.now; }
      }
      globalThis.Date = FakeDate;
      const store = require(path.join(TMP, 'src', 'services', 'zenStore.js'));
      const bubbleHistory = require(path.join(TMP, 'src', 'components', 'breathing', 'history.js'));
      const hydroHistory = require(path.join(TMP, 'src', 'components', 'hydro', 'history.js'));
      const localMs = (y, m, d) => new RealDate(y, m, d, 12, 0, 0).getTime();
      function scenario(nowParts, dayParts) {
        holder.now = localMs(...nowParts);
        const dates = dayParts.map(p => localMs(...p));
        const hubStore = {
          version: 1,
          breathingHistory: dates.map((ms, i) => ({ id: 'b' + i, date: ms, rounds: 1, retentionTimes: [60], totalRetentionTime: 60 })),
          coldHistory: [], pushUpHistory: [], challengeDays: [], badges: []
        };
        const entries = dates.map(ms => ({ date: new RealDate(ms).toISOString() }));
        return {
          hub: store.computeStoreStreak(hubStore),
          bubble: bubbleHistory.breathingStreaks(entries),
          hydro: hydroHistory.hydroStreaks(entries)
        };
      }
      const spring = scenario([2026, 2, 30], [[2026, 2, 28], [2026, 2, 29], [2026, 2, 30]]);
      const fall = scenario([2026, 9, 26], [[2026, 9, 24], [2026, 9, 25], [2026, 9, 26]]);
      const gap = scenario([2026, 2, 30], [[2026, 2, 30], [2026, 2, 26]]);
      const yesterdayAnchor = scenario([2026, 2, 30], [[2026, 2, 29], [2026, 2, 28]]);
      const stale = scenario([2026, 2, 30], [[2026, 2, 24], [2026, 2, 23]]);
      const split = scenario(
        [2026, 2, 30],
        [[2026, 2, 30], [2026, 2, 29], [2026, 2, 20], [2026, 2, 19], [2026, 2, 18], [2026, 2, 17], [2026, 2, 16]],
      );
      const empty = scenario([2026, 2, 30], []);
      holder.now = localMs(2026, 2, 30);
      const pushupOnly = store.computeStoreStreak({
        version: 1, breathingHistory: [], coldHistory: [],
        pushUpHistory: [[2026, 2, 28], [2026, 2, 29], [2026, 2, 30]].map((p, i) => ({ id: 'p' + i, date: localMs(...p), pushUps: 10, retentionSeconds: 30 })),
        challengeDays: [], badges: []
      });
      const springSpanH = (new RealDate(2026, 2, 30).getTime() - new RealDate(2026, 2, 29).getTime()) / 3600000;
      const fallSpanH = (new RealDate(2026, 9, 26).getTime() - new RealDate(2026, 9, 25).getTime()) / 3600000;
      console.log(JSON.stringify({ spring, fall, pushupOnly, springSpanH, fallSpanH, gap, yesterdayAnchor, stale, split, empty }));
    `;
    const driverPath = path.join(tmpDir, 'driver.cjs');
    fs.writeFileSync(driverPath, driver);

    const out = execFileSync(process.execPath, [driverPath, tmpDir], {
      env: { ...process.env, TZ: 'Europe/Madrid' },
      encoding: 'utf8',
    });
    const r = JSON.parse(out.trim().split('\n').pop());

    // Prove the DST cases are real in the child process (Europe/Madrid 2026:
    // 29 Mar is a 23-hour day, 25 Oct is a 25-hour day). A millisecond-floor
    // algorithm breaks on the spring case: midnight-to-midnight across the
    // transition is 23h, so floor(23h / 24h) = 0 and two consecutive civil
    // days look non-consecutive (the scenario's 29 -> 30 pair hits exactly
    // that boundary).
    assert.strictEqual(r.springSpanH, 23, 'Spring-forward day must span 23 hours in Europe/Madrid');
    assert.strictEqual(r.fallSpanH, 25, 'Fall-back day must span 25 hours in Europe/Madrid');

    assert.strictEqual(r.spring.hub, 3, 'Hub streak must count 3 civil days across the 23h day');
    assert.strictEqual(r.spring.bubble.currentStreak, 3, 'Bubble streak must match the hub across the 23h day');
    assert.strictEqual(r.spring.hydro.currentStreak, 3, 'Hydro streak must match the hub across the 23h day');
    assert.strictEqual(r.spring.bubble.longestStreak, 3);
    assert.strictEqual(r.spring.hydro.longestStreak, 3);

    assert.strictEqual(r.fall.hub, 3, 'Hub streak must count 3 civil days across the 25h day');
    assert.strictEqual(r.fall.bubble.currentStreak, 3, 'Bubble streak must match the hub across the 25h day');
    assert.strictEqual(r.fall.hydro.currentStreak, 3, 'Hydro streak must match the hub across the 25h day');

    assert.strictEqual(r.pushupOnly, 3, 'Hub streak must include push-up-only days (finding 23)');

    // Equivalence beyond DST (V-11): one canonical implementation sits
    // behind all three routes, so gaps, yesterday-anchored and stale
    // streaks, the current/longest split and the empty history must agree
    // everywhere too — not just the DST cases above.
    assert.strictEqual(r.gap.hub, 1, 'Gap after today: hub current streak must be 1');
    assert.strictEqual(r.gap.bubble.currentStreak, 1);
    assert.strictEqual(r.gap.hydro.currentStreak, 1);
    assert.strictEqual(r.gap.bubble.longestStreak, 1);
    assert.strictEqual(r.gap.hydro.longestStreak, 1);

    assert.strictEqual(r.yesterdayAnchor.hub, 2, 'No session today: the streak must anchor on yesterday');
    assert.strictEqual(r.yesterdayAnchor.bubble.currentStreak, 2);
    assert.strictEqual(r.yesterdayAnchor.hydro.currentStreak, 2);
    assert.strictEqual(r.yesterdayAnchor.bubble.longestStreak, 2);
    assert.strictEqual(r.yesterdayAnchor.hydro.longestStreak, 2);

    assert.strictEqual(r.stale.hub, 0, 'A streak whose last session is 6 days old must read 0 at the hub');
    assert.strictEqual(r.stale.bubble.currentStreak, 0);
    assert.strictEqual(r.stale.hydro.currentStreak, 0);
    assert.strictEqual(r.stale.bubble.longestStreak, 2, 'Longest streak must survive a stale current streak');
    assert.strictEqual(r.stale.hydro.longestStreak, 2);

    assert.strictEqual(r.split.hub, 2);
    assert.strictEqual(r.split.bubble.currentStreak, 2);
    assert.strictEqual(r.split.hydro.currentStreak, 2);
    assert.strictEqual(r.split.bubble.longestStreak, 5, 'Longest streak must keep the old 5-day run');
    assert.strictEqual(r.split.hydro.longestStreak, 5);

    assert.strictEqual(r.empty.hub, 0);
    assert.deepStrictEqual(r.empty.bubble, { currentStreak: 0, longestStreak: 0 });
    assert.deepStrictEqual(r.empty.hydro, { currentStreak: 0, longestStreak: 0 });

    // V-11 source pins: the canonical algorithm lives in the hub and both
    // native history modules import it — no second copy can regrow.
    const canonicalSrc = readProjectFile('src/services/streak.ts') || '';
    assert.ok(
      canonicalSrc.includes('export function computeStreaks'),
      'src/services/streak.ts must hold the canonical computeStreaks (V-11)',
    );
    for (const rel of ['src/components/breathing/history.ts', 'src/components/hydro/history.ts']) {
      const src = readProjectFile(rel) || '';
      assert.ok(
        src.includes("import { computeStreaks } from '../../services/streak'"),
        `${rel} must import the canonical hub streak (V-11)`,
      );
      assert.ok(
        !src.includes('function computeStreaks') && !src.includes('function civilDayNumber'),
        `${rel} must not carry its own copy of the algorithm (V-11)`,
      );
    }
  });

  it('T6.5: Hub timers run on performance.now() accumulators; pacing goes through platformStorage', () => {
    const challenges = readProjectFile('src/components/ChallengesScreen.tsx') || '';
    assert.ok(challenges.includes('performance.now()'), 'ChallengesScreen must use performance.now()');
    assert.ok(
      !/Date\.now\(\)\s*-/.test(challenges) && !/-\s*Date\.now\(\)/.test(challenges),
      'ChallengesScreen must not compute elapsed time from Date.now()',
    );
    assert.ok(challenges.includes('platformStorage'), 'ChallengesScreen must use platformStorage (finding 24)');
    assert.ok(
      !challenges.includes('localStorage.getItem') && !challenges.includes('localStorage.setItem'),
      'ChallengesScreen must not bypass the storage abstraction',
    );
    assert.ok(
      challenges.includes("platformStorage.getItem('zen_cold_pacing')"),
      'Pacing flag must be read via platformStorage',
    );

    const pushUp = readProjectFile('src/components/PushUpModal.tsx') || '';
    assert.ok(pushUp.includes('performance.now()'), 'PushUpModal must use performance.now()');
    assert.ok(
      !/Date\.now\(\)\s*-/.test(pushUp) && !/-\s*Date\.now\(\)/.test(pushUp),
      'PushUpModal must not compute elapsed time from Date.now()',
    );
    assert.ok(
      pushUp.includes('retentionSeconds: finalSeconds'),
      'PushUpModal must record the accumulator value read at finish time, not stale state',
    );
  });

  it('T6.6: Exercise screens have unique ids across the integrated document', () => {
    // The original regression was two exercise screens sharing the id
    // "exerciseScreen" in one document. The native screens render their
    // element ids explicitly (the breathing hexagon carries one; the
    // hydro shower screen renders none), so the live guard is: every
    // static id across both native modules is unique, and the old shared
    // id appears nowhere — neither in the screens nor in hub.css.
    const ids = [];
    for (const mod of ['breathing', 'hydro']) {
      const dir = path.join(PROJECT_ROOT, 'src', 'components', mod);
      for (const name of fs.readdirSync(dir).filter((f) => f.endsWith('.tsx'))) {
        const src = fs.readFileSync(path.join(dir, name), 'utf8');
        assert.ok(!src.includes('id="exerciseScreen"'), `${mod}/${name} must not use the old shared exercise id`);
        for (const m of src.matchAll(/\bid="([^"]+)"/g)) ids.push(m[1]);
      }
    }
    assert.ok(ids.includes('exerciseHexagon'), 'The breathing exercise screen must keep its unique hexagon id');
    assert.strictEqual(
      new Set(ids).size,
      ids.length,
      `Native module screen ids must be unique (found: ${ids.join(', ')})`,
    );

    const hubCss = readProjectFile('src/styles/hub.css') || '';
    assert.ok(
      !/#(bubbleExerciseScreen|hydroExerciseScreen|exerciseScreen|retentionScreen|recoveryScreen)\b/.test(hubCss),
      'hub.css must not target the retired exercise-screen ids',
    );
  });

  it('T6.7: Results screens write sensations onto the just-saved record by id, never index [0]', () => {
    const bubble = readProjectFile('src/components/breathing/BreathingResultsScreen.tsx') || '';
    assert.ok(!bubble.includes('breathingHistory[0]'), 'Bubble must not assume the newest record is at index 0');
    assert.ok(bubble.includes('savedSessionId'), 'Bubble must locate the store record by the saved session id');
    assert.ok(
      bubble.includes('updateBreathingSession(savedSessionId, { sensations: next })'),
      'Bubble must write sensations onto the saved record by id',
    );

    const hydro = readProjectFile('src/components/hydro/HydroResultsScreen.tsx') || '';
    assert.ok(!hydro.includes('coldHistory[0]'), 'Hydro must not assume the newest record is at index 0');
    assert.ok(hydro.includes('savedSessionId'), 'Hydro must locate the store record by the saved session id');
    assert.ok(
      hydro.includes('updateHydroSession(savedSessionId, { sensations: next })'),
      'Hydro must write sensations onto the saved record by id',
    );
    assert.ok(
      hydro.includes('updateHydroSession(savedSessionId, { waterTemp, tempUnit: unit })'),
      'Hydro must write the water temperature onto the saved record by id',
    );
  });

  it('T6.8: useZenStats reads the unified store; Bubble duration comes from accumulated active time', () => {
    const stats = readProjectFile('src/hooks/useZenStats.ts') || '';
    assert.ok(stats.includes('loadWimHofStore'), 'useZenStats must load the unified store via zenStore');
    assert.ok(stats.includes('computeStoreStreak'), 'useZenStats must use the single store streak algorithm');
    assert.ok(
      !stats.includes("getItem('bubbleBreathingHistory')") && !stats.includes("getItem('hydrocicleHistory')"),
      'useZenStats must not read only the legacy keys anymore',
    );

    const bubbleHook = readProjectFile('src/components/breathing/useBreathingSession.ts') || '';
    assert.ok(
      bubbleHook.includes('getSessionActiveSeconds'),
      'Bubble session hook must expose accumulated active time',
    );
    assert.ok(
      bubbleHook.includes('performance.now()'),
      'Bubble active time must accumulate from performance.now() deltas',
    );
    assert.ok(
      bubbleHook.includes('setSessionDuration(Math.max(getSessionActiveSeconds(), totalRetentionTime))'),
      'Bubble session duration must come from the accumulated active time',
    );
    assert.ok(
      !bubbleHook.includes('Date.now() - sessionStartTime'),
      'Bubble duration must not derive from a wall-clock delta that includes pauses',
    );
  });
});
