import assert from 'node:assert';
import { describe, it } from 'node:test';
import { readProjectFile } from '../helpers/test-utils.js';

// M-02 sanitation (14 Dec 2026): every test in this file previously
// re-implemented its subject locally (a width<768 function, a 1440px cap
// function, tab-width division, a padding adder, a resize listener) and
// asserted on the copy — the file never read production code. The
// surviving tests pin the real declarative CSS, which is where these
// boundaries actually live. Deleted: T2.R3.3 (its premise was false —
// BottomNav renders five tabs, not three — and the rest was bare
// division) and T2.R3.5 (no JS resize listener exists in the app; the
// navigation mode is a pure CSS media query, so there is no listener
// state to oscillate).

describe('Tier 2: Boundary & Corner Cases - R3 Responsive & Adaptive Boundaries', () => {
  it('T2.R3.1: Exact breakpoint boundary evaluation (767px mobile vs 768px desktop)', () => {
    // Authoritative source: ORIGINAL_REQUEST.md lines 21-23
    // The 768px boundary is a real media query in the shipped CSS, and
    // the shell mounts both navigation forms, letting the query decide.
    const hubCss = readProjectFile('src/styles/hub.css') || '';
    const responsiveCss = readProjectFile('src/styles/responsive.css') || '';
    const combinedCss = `${hubCss}\n${responsiveCss}`;

    assert.match(
      combinedCss,
      /@media[^{]*\(\s*min-width\s*:\s*768px\s*\)/,
      'The shipped CSS must switch layouts at the exact min-width: 768px boundary',
    );

    const appTsx = readProjectFile('src/App.tsx') || '';
    assert.match(appTsx, /<BottomNav/, 'App.tsx must mount BottomNav (mobile form)');
    assert.match(appTsx, /<NavigationRail/, 'App.tsx must mount NavigationRail (desktop form)');
  });

  it('T2.R3.2: Ultra-wide display viewports (2560px, 3840px, 7680px) must maintain balanced content width constraints', () => {
    // Authoritative source: PROJECT.md line 23
    // The real cap: responsive.css bounds the desktop content box at
    // 1440px, including a dedicated ultra-wide media query, so cards
    // never stretch indefinitely on 4K/8K displays.
    const responsiveCss = readProjectFile('src/styles/responsive.css') || '';

    assert.match(
      responsiveCss,
      /@media \(min-width: 1440px\) \{[\s\S]*?max-width: 1440px/,
      'responsive.css must cap the content width at 1440px under the ultra-wide (min-width: 1440px) media query',
    );
    // Since pass 2 of 1.2.0 the dashboard root lives in Dashboard.tsx; its
    // md:max-w-[1440px] utility is the same 1440px cap at >=768px.
    const dashboard = readProjectFile('src/components/Dashboard.tsx') || '';
    assert.match(dashboard, /md:max-w-\[1440px\]/, 'The desktop dashboard container must carry the 1440px max-width');
  });

  it('T2.R3.4: Safe area insets boundary: dynamic calculation with 0px vs 60px notch', () => {
    // The real mechanism is additive CSS: a fixed base padding plus
    // env(safe-area-inset-top, 0px), so a 0px inset (desktop, no notch)
    // leaves exactly the base and any notch adds on top of it. Pin the
    // real declaration in hub.css (the top bar) and the --safe-area-top
    // token that feeds the other layouts.
    const hubCss = readProjectFile('src/styles/hub.css') || '';

    assert.match(
      hubCss,
      /--safe-area-top: env\(safe-area-inset-top, 0px\)/,
      'hub.css must define --safe-area-top from env(safe-area-inset-top) with a 0px fallback',
    );
    assert.match(
      hubCss,
      /padding-top: calc\(0\.5rem \+ env\(safe-area-inset-top, 0px\)\)/,
      'The top bar padding must be base (0.5rem) + safe-area-inset-top, so the inset adds dynamically',
    );
  });
});
