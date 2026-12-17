import { describe, it } from 'node:test';
import assert from 'node:assert';
import { readProjectFile } from '../helpers/test-utils.js';

// M-02 sanitation (14 Dec 2026): every test in this file previously
// re-implemented its subject locally (frame-budget arithmetic, a drift
// simulation, a copied tab guard, an invented input sanitizer, a JS copy
// of the CSS clamp) and asserted on the copy — the file never read a
// single line of production code. Each surviving test now pins or audits
// the real code; T2.R2.4 was deleted because the sanitizer it exercised
// does not exist anywhere in the app.

// Extract the real @keyframes blocks (brace-balanced) from a stylesheet
// and return, per animation, the set of properties it animates.
function extractKeyframeProperties(css) {
  const out = new Map();
  const re = /@keyframes\s+([\w-]+)\s*\{/g;
  let m = re.exec(css);
  while (m !== null) {
    let depth = 1;
    let i = re.lastIndex;
    const start = i;
    while (i < css.length && depth > 0) {
      if (css[i] === '{') depth++;
      else if (css[i] === '}') depth--;
      i++;
    }
    const body = css.slice(start, i - 1);
    const props = new Set([...body.matchAll(/([a-z-]+)\s*:/g)].map((x) => x[1]));
    out.set(m[1], props);
    m = re.exec(css);
  }
  return out;
}

describe('Tier 2: Boundary & Corner Cases - R2 GPU Performance & High-Refresh Boundaries', () => {
  it('T2.R2.1: Frame budget verification across high-refresh rates (60Hz, 90Hz, 120Hz, 144Hz)', () => {
    // At 120Hz a frame lasts 8.33ms: any keyframe that animates a layout
    // property (width, height, top, margin, font-size...) forces layout
    // work per frame and blows the budget. Audit the REAL keyframes of
    // every shipped stylesheet: they may only animate compositor-friendly
    // properties (transform, opacity, transform-origin) plus the one
    // documented exception, background-position for the gradient drift.
    const allowed = new Set(['transform', 'opacity', 'transform-origin', 'background-position']);
    // animations.css was retired in pass 6 of 1.2.0; its surviving
    // keyframes (the Wim Hof halo and ripple) live in tailwind.css now,
    // so the audit covers that sheet in its place.
    const files = [
      'src/styles/hub.css',
      'src/styles/tailwind.css',
      'Bubble-Breathing/src/style.css',
      'Hydrocicle/src/index.css',
    ];

    let audited = 0;
    for (const file of files) {
      const css = readProjectFile(file) || '';
      const keyframes = extractKeyframeProperties(css);
      for (const [name, props] of keyframes) {
        audited++;
        for (const prop of props) {
          assert.ok(
            allowed.has(prop),
            `${file} @keyframes ${name} animates "${prop}", which is not compositor-friendly and breaks the high-refresh frame budget`,
          );
        }
      }
    }
    assert.ok(audited > 0, 'The audit must find real @keyframes in the shipped stylesheets');
  });

  it('T2.R2.2: Apnea retention long-duration drift simulation proves timestamp delta eliminates cumulative lag', () => {
    // The drift resistance is a property of the real timers, not of a
    // simulation: each real timer must accumulate from performance.now()
    // deltas (a start timestamp plus an accumulated-ms ref), so execution
    // lag can never accumulate into the measured time. Pin the mechanism
    // in the files that implement it.
    const retention = readProjectFile('Bubble-Breathing/src/components/RetentionScreen.tsx') || '';
    assert.match(
      retention,
      /accumulatedMsRef\.current \+ \(performance\.now\(\) - startTimeRef\.current\)/,
      'RetentionScreen must compute elapsed time as accumulated + performance.now() delta',
    );

    const timer = readProjectFile('Bubble-Breathing/src/hooks/useBreathingTimer.ts') || '';
    assert.match(timer, /performance\.now\(\)/, 'useBreathingTimer must run on performance.now() timestamps');
    assert.match(
      timer,
      /accumulatedMsRef/,
      'useBreathingTimer must carry an accumulated-ms ref across breath boundaries',
    );

    const hydroTimer = readProjectFile('Hydrocicle/src/contexts/TimerContext.tsx') || '';
    assert.match(
      hydroTimer,
      /accumulatedPhaseMsRef/,
      'Hydrocicle TimerContext must accumulate phase time in accumulatedPhaseMsRef',
    );
    assert.match(
      hydroTimer,
      /phaseStartTimeRef\.current = performance\.now\(\)/,
      'Hydrocicle TimerContext must stamp phase starts with performance.now()',
    );
  });

  it('T2.R2.3: Rapid tab switching stress must not create orphaned state or modal race conditions', () => {
    // The real guard is App.tsx handleSelectTab: it consults the
    // event-bus session state, and while a session is active it does NOT
    // switch — it records the pending tab, pauses the session over the
    // bus and raises the exit confirmation. Because the state lives in
    // refs (not per-click state), repeated attempts cannot orphan a
    // pending tab or stack modals. Pin the real decision path.
    const appTsx = readProjectFile('src/App.tsx') || '';

    assert.match(appTsx, /const handleSelectTab = useCallback\(/, 'App.tsx must define handleSelectTab');
    assert.match(
      appTsx,
      /if \(targetTab === activeTab\) return;/,
      'handleSelectTab must no-op when the target is already active',
    );
    assert.match(
      appTsx,
      /if \(isSessionActive\(\)\) \{\s*pendingTabRef\.current = targetTab;/,
      'handleSelectTab must record the pending tab instead of switching while a session is active',
    );
    assert.match(
      appTsx,
      /window\.dispatchEvent\(\s*new CustomEvent<ZenPauseSessionDetail>\('zen-pause-session', \{ detail: \{ pause: true \} \}\)\);\s*setShowExitModal\(true\);/,
      'handleSelectTab must pause the session over the bus and raise the exit modal while a session is active',
    );
    assert.match(
      appTsx,
      /const isSessionActive = useCallback/,
      'Session activity must come from the zen-session-state event bus tracker (isSessionActive)',
    );
  });

  it('T2.R2.5: Dynamic typography clamp must remain bounded between 13px and 16px at extreme viewports', () => {
    // Authoritative source: src/styles/hub.css — the root font size is a
    // CSS clamp() multiplied by the clamped UI scale. The bounds live in
    // that declaration; pin it verbatim so neither bound can drift.
    const hubCss = readProjectFile('src/styles/hub.css') || '';
    assert.match(
      hubCss,
      /font-size: calc\(clamp\(13px, 3\.2vmin, 16px\) \* var\(--ui-scale-clamped, 1\)\)/,
      'hub.css root font-size must remain clamp(13px, 3.2vmin, 16px) scaled by --ui-scale-clamped',
    );
  });
});
