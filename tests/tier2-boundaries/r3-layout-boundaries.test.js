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
    // The 768px boundary used to be a media query over the vendored
    // container in responsive.css; since the shell rebuild the switch is
    // the Tailwind md: variant (min-width: 768px) on the two mounted
    // navigation forms, and the shell still mounts both, letting the
    // breakpoint decide. (The vendored-container rules were retired in
    // pass 6 of 1.2.0 when their last consumer disappeared.)
    // Since the fleet modularization (19 Dec 2026) BottomNav.tsx is a thin
    // adapter; the bar itself — and its md: yield — lives in the shared
    // module, so the boundary pin reads the composed navigation.
    const bottomNav = `${readProjectFile('src/components/BottomNav.tsx') || ''}\n${readProjectFile('src/components/nav/FleetNavBar.tsx') || ''}`;
    const navigationRail = readProjectFile('src/components/NavigationRail.tsx') || '';

    assert.match(bottomNav, /md:hidden/, 'BottomNav must yield at the exact 768px (md) boundary');
    assert.match(navigationRail, /md:flex/, 'NavigationRail must take over at the exact 768px (md) boundary');

    const appTsx = readProjectFile('src/App.tsx') || '';
    assert.match(appTsx, /<BottomNav/, 'App.tsx must mount BottomNav (mobile form)');
    assert.match(appTsx, /<NavigationRail/, 'App.tsx must mount NavigationRail (desktop form)');
  });

  it('T2.R3.2: Ultra-wide display viewports (2560px, 3840px, 7680px) must maintain balanced content width constraints', () => {
    // Authoritative source: PROJECT.md line 23
    // The cap used to be a responsive.css media query bounding the
    // vendored container at 1440px; that container is gone (retired in
    // pass 6 of 1.2.0) and the live cap is the dashboard root's own
    // utility, so cards never stretch indefinitely on 4K/8K displays.
    // Since pass 2 of 1.2.0 the dashboard root lives in Dashboard.tsx; its
    // md:max-w-[1440px] utility is the 1440px cap at >=768px.
    const dashboard = readProjectFile('src/components/Dashboard.tsx') || '';
    assert.match(dashboard, /md:max-w-\[1440px\]/, 'The desktop dashboard container must carry the 1440px max-width');
  });

  it('T2.R3.4: Safe area insets boundary: dynamic calculation with 0px vs 60px notch', () => {
    // The real mechanism is additive CSS: a fixed base plus the
    // safe-area inset, so a 0px inset (desktop, no notch) leaves exactly
    // the base and any notch adds on top of it. Since the safe-area form
    // piece (20 Dec 2026, Miguel's decision on the vendored Capacitor
    // skill's prescription) every inset is read through
    // var(--safe-area-inset-*, env(safe-area-inset-*, 0px)): the variable
    // Capacitor injects wins where it exists and env() is the fallback,
    // and no house stylesheet redefines the --safe-area-inset-*
    // namespace. Pin the --safe-area-top token in hub.css and the real
    // declaration where the top bar lives now: the hub header in
    // Dashboard.tsx (the old `.zen-view .header` rule dressed the
    // retired vendored headers and was removed in pass 6 of 1.2.0).
    // Re-pinned in the Neon parity correction round (re-audit 2, N2):
    // the top bar is now the sticky glass header (seat #3), so the
    // additive seat moved from its top padding to its pinned offset.
    // The composition is still base + inset: the scroller's own
    // padding is the fixed base and the header's sticky top is the
    // inset alone (a sticky offset adds on top of the scroller's
    // padding — measured on the built app), so a 0px inset leaves
    // exactly the base and any notch adds on top of it, as before.
    const hubCss = readProjectFile('src/styles/hub.css') || '';

    assert.match(
      hubCss,
      /--safe-area-top: var\(--safe-area-inset-top, env\(safe-area-inset-top, 0px\)\)/,
      'hub.css must define --safe-area-top through var(--safe-area-inset-top) with the env() 0px fallback',
    );
    const dashboard = readProjectFile('src/components/Dashboard.tsx') || '';
    assert.match(
      dashboard,
      /top-\[var\(--safe-area-inset-top,env\(safe-area-inset-top,0px\)\)\]/,
      'The top bar sticky top must be the safe-area inset alone, adding dynamically over the scroller padding base',
    );
  });
});
