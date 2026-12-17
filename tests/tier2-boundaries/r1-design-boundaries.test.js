import assert from 'node:assert';
import { describe, it } from 'node:test';
import { calculateContrastRatio, parseBlockVariables, readProjectFile } from '../helpers/test-utils.js';

describe('Tier 2: Boundary & Corner Cases - R1 Design System Boundaries', () => {
  it('T2.R1.1: Extreme UI Zoom Scaling Clamp must strictly bound scale factor between 0.8 and 2.2', () => {
    // Authoritative source: src/App.tsx (handleZoomChange and the
    // --ui-scale effect). Rewritten in the M-02 sanitation (14 Dec 2026):
    // the previous version re-implemented the clamp locally and asserted
    // on the copy. The bounds now pin the real expressions in App.tsx —
    // if the production clamp changes or disappears, this test fails.
    const appTsx = readProjectFile('src/App.tsx') || '';
    assert.match(
      appTsx,
      /Math\.min\(220, Math\.max\(80, newZoom\)\)/,
      'App.tsx must clamp the zoom percent between 80 and 220 in handleZoomChange',
    );
    assert.match(
      appTsx,
      /Math\.min\(2\.2, Math\.max\(0\.8, scaleFactor\)\)/,
      'App.tsx must clamp the derived scale factor between 0.8 and 2.2 for --ui-scale-clamped',
    );
  });

  it('T2.R1.2: Volcanic basalt background and primary text must achieve WCAG 2.1 AAA contrast ratio (>= 7.0:1)', () => {
    // Authoritative source: WCAG 2.1 AAA (7:1 for normal text). Since
    // pass 0 of 1.2.0 the pair is parsed out of the new token source —
    // the dark block of tailwind.css (Mountain's Verdigris, sampled from
    // its real UI) — so a token change that breaks AAA contrast fails here.
    const tailwindCss = readProjectFile('src/styles/tailwind.css') || '';
    const vars = parseBlockVariables(tailwindCss, /html\[data-theme="dark"\]\s*\{/);

    const backgroundHex = vars.get('--background');
    const textPrimaryHex = vars.get('--foreground');
    assert.ok(backgroundHex, '--background must be declared in the dark block of tailwind.css');
    assert.ok(textPrimaryHex, '--foreground must be declared in the dark block of tailwind.css');

    const contrastRatio = calculateContrastRatio(backgroundHex, textPrimaryHex);
    assert.ok(
      contrastRatio >= 7.0,
      `Contrast ratio between ${textPrimaryHex} and ${backgroundHex} is ${contrastRatio.toFixed(2)}:1, expected >= 7.0:1 (AAA)`,
    );
  });

  it('T2.R1.3: Theme state must drive DOM attribute and persisted preference from a single source', () => {
    // Rewritten in the M-02 sanitation: the previous version toggled a
    // local variable against the DOM shim 50 times and asserted on the
    // simulation. Consistency in the real app holds by construction —
    // one React state in App.tsx, and a single effect that writes BOTH
    // the data-theme attribute and the zen_theme preference from that
    // same state, so the two can never diverge while toggling. Pin the
    // real mechanism: initial value read from the persisted preference,
    // and the effect writing both sinks from `currentTheme`.
    const appTsx = readProjectFile('src/App.tsx') || '';
    assert.match(
      appTsx,
      /platformStorage\.getItem\('zen_theme'\)/,
      'App.tsx must initialise the theme from the persisted zen_theme preference',
    );
    assert.match(
      appTsx,
      /document\.documentElement\.setAttribute\('data-theme', currentTheme\)/,
      'App.tsx must write the data-theme attribute from the theme state',
    );
    assert.match(
      appTsx,
      /platformStorage\.setItem\('zen_theme', currentTheme\)/,
      'App.tsx must persist zen_theme from the same theme state (single source of truth)',
    );
  });

  it('T2.R1.4: Critical CSS custom property declarations must support fallback values', () => {
    // Authoritative source: PROJECT.md § Design System Tokens
    const hubCss = readProjectFile('src/styles/hub.css') || '';

    // Check that root clamp definition provides graceful fallbacks: clamp(13px, 3.2vmin, 16px) * var(--ui-scale, 1)
    assert.match(hubCss, /var\(--ui-scale,\s*1\)/i, 'Dynamic root font size must provide 1 as fallback for --ui-scale');
    assert.match(hubCss, /env\(safe-area-inset-bottom,\s*0px\)/i, 'Safe area inset must provide 0px fallback');
  });

  it('T2.R1.5: Squircle tokens must maintain distinct hierarchy with non-zero dimensions across sm, md, lg', () => {
    // The radius ladder now hangs off --radius in tailwind.css (@theme
    // multipliers over the 1rem base); the hierarchy intent is unchanged.
    const tailwindCss = readProjectFile('src/styles/tailwind.css') || '';
    const themeVars = parseBlockVariables(tailwindCss, /@theme inline\s*\{/);
    const lightVars = parseBlockVariables(tailwindCss, /(^|\n):root\s*\{/);
    const basePx = parseFloat(lightVars.get('--radius') || '0') * 16;
    const px = (token) => {
      const calc = /calc\(var\(--radius\) \* ([\d.]+)\)/.exec(themeVars.get(token) || '');
      return (calc ? Number(calc[1]) : 1) * basePx;
    };

    const sm = px('--radius-sm');
    const md = px('--radius-md');
    const lg = px('--radius-lg');

    assert.ok(sm > 0, 'Small squircle radius must be greater than 0px');
    assert.ok(md > sm, 'Medium squircle radius must be strictly greater than small squircle radius');
    assert.ok(lg > md, 'Large squircle radius must be strictly greater than medium squircle radius');
  });
});
