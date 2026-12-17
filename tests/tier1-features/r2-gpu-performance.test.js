import { describe, it } from 'node:test';
import assert from 'node:assert';
import { readProjectFile, parseKeyframes } from '../helpers/test-utils.js';

describe('Tier 1: Feature Coverage - R2 90Hz/120Hz GPU Performance & Fluidity', () => {
  it('T1.R2.1: Key animated elements must restrict mutations to GPU-accelerated transform, opacity, and will-change', () => {
    // Authoritative source: ORIGINAL_REQUEST.md lines 18-19
    const hubCss = readProjectFile('src/styles/hub.css') || '';
    // animations.css was retired in pass 6 of 1.2.0; its surviving
    // keyframes/utilities (the Wim Hof halo and ripple) live in
    // tailwind.css now, so the audit reads that sheet instead.
    const tailwindCss = readProjectFile('src/styles/tailwind.css') || '';
    const allCss = `${hubCss}\n${tailwindCss}`;

    // Verify presence of will-change transform or opacity for high-frequency elements
    assert.match(
      allCss,
      /will-change:\s*(?:transform|opacity)/i,
      'Animated visual elements must declare will-change: transform or opacity to promote to GPU compositor layers',
    );
  });

  it('T1.R2.2: Header and session progress bars must eliminate layout thrashing by avoiding width animations', () => {
    // Authoritative source: PROJECT.md lines 11, 52 & Survey 2 line 17
    const bubbleHeader = readProjectFile('src/components/breathing/BreathingSessionHeader.tsx') || '';
    const hydroHeader = readProjectFile('src/components/hydro/HydroSessionHeader.tsx') || '';
    const _hubCss = readProjectFile('src/styles/hub.css') || '';

    // If progress bar is animated with transition: width, that triggers continuous layout reflows.
    // The target specification requires transform: scaleX() with transform-origin: left.
    const bubbleUsesWidthTransition = /transition:\s*['"]?width/i.test(bubbleHeader);
    const hydroUsesWidthTransition = /transition:\s*['"]?width/i.test(hydroHeader);

    assert.strictEqual(
      bubbleUsesWidthTransition,
      false,
      'BreathingSessionHeader.tsx must not animate width; use transform: scaleX()',
    );
    assert.strictEqual(
      hydroUsesWidthTransition,
      false,
      'HydroSessionHeader.tsx must not animate width; use transform: scaleX()',
    );
  });

  it('T1.R2.3: Golden glow and pulsating animations must avoid expensive box-shadow keyframes', () => {
    // Authoritative source: PROJECT.md line 52 & Survey 2 lines 18, 90-100
    // The vendored lastBreathGlow keyframe is gone with the native
    // rebuild; the glow now rides the halo/ripple keyframes in the
    // shipped house sheets. The invariant is unchanged and now covers
    // every shipped keyframe: none of them may animate box-shadow
    // (multi-layer shadows in keyframes cause CPU rasterization).
    const hubCss = readProjectFile('src/styles/hub.css') || '';
    const tailwindCss = readProjectFile('src/styles/tailwind.css') || '';
    const keyframes = parseKeyframes(`${hubCss}\n${tailwindCss}`);
    assert.ok(keyframes.size > 0, 'The shipped stylesheets must carry the audited keyframes');
    for (const [name, body] of keyframes) {
      assert.ok(!/box-shadow\s*:/i.test(body), `@keyframes ${name} must not animate box-shadow`);
    }
  });

  it('T1.R2.4: CSS transition and animation syntax must be valid without invalid combinations', () => {
    // Authoritative source: Survey 2 line 19
    // The vendored ShowerScreen had invalid: transition: 'transform 1s ease-in-out infinite alternate'
    const showerScreen = readProjectFile('src/components/hydro/HydroShowerScreen.tsx') || '';

    const hasInvalidTransition = /transition:\s*['"][^'"]*infinite\s+alternate['"]/i.test(showerScreen);
    assert.strictEqual(
      hasInvalidTransition,
      false,
      'ShowerScreen.tsx must not declare infinite alternate inside CSS transition (invalid CSS syntax)',
    );
  });

  it('T1.R2.5: High-precision timer loops must calculate elapsed time using timestamp deltas to prevent drift', () => {
    // Authoritative source: PROJECT.md line 54 (F5) & Survey 2 line 21
    // Rewritten in the M-02 sanitation (14 Dec 2026): the previous version
    // simulated tick drift with local arithmetic and asserted on the
    // simulation itself. The drift-proof property lives in the real timer
    // code, so each real timer file is now pinned individually: every one
    // of them must compute elapsed time from performance.now() deltas —
    // if any of them regresses to counting ticks, this test fails.
    const timerFiles = ['src/components/breathing/useBreathingSession.ts', 'src/components/hydro/useHydroSession.ts'];

    for (const file of timerFiles) {
      const src = readProjectFile(file) || '';
      assert.ok(src.length > 0, `${file} must exist`);
      assert.match(
        src,
        /performance\.now\(\)/,
        `${file} must compute elapsed time from performance.now() timestamp deltas, never by counting ticks`,
      );
    }
  });
});
