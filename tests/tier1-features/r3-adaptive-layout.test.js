import assert from 'node:assert';
import { describe, it } from 'node:test';
import { fileExists, readProjectFile } from '../helpers/test-utils.js';

describe('Tier 1: Feature Coverage - R3 Adaptive & Responsive Layout (<768px vs >=768px)', () => {
  const hubCss = readProjectFile('src/styles/hub.css') || '';
  const responsiveCss = readProjectFile('src/styles/responsive.css') || '';
  const combinedCss = `${hubCss}\n${responsiveCss}`;

  it('T1.R3.1: Mobile navigation shell (<768px) must render BottomNav with safe-area insets and touch targets >=44px', () => {
    // Authoritative source: ORIGINAL_REQUEST.md lines 21-22 & PROJECT.md lines 22, 119
    const bottomNavFile = readProjectFile('src/components/BottomNav.tsx');
    assert.ok(bottomNavFile, 'BottomNav.tsx must exist');

    // Verify safe area inset usage for mobile bottom navigation
    assert.match(
      combinedCss,
      /env\(safe-area-inset-bottom/i,
      'Bottom navigation must incorporate env(safe-area-inset-bottom) for home indicator clearance',
    );

    // Verify touch target height is at least 44px (WCAG 2.5.5 / mobile UX standards)
    // In hub.css: --bottom-nav-base-height: 58px or buttons min-height >= 44px
    const hasAdequateHeight =
      /--bottom-nav-base-height:\s*(?:4[4-9]|[5-9][0-9])px|height:\s*(?:4[4-9]|[5-9][0-9])px/i.test(combinedCss);
    assert.ok(hasAdequateHeight, 'Mobile navigation tabs must maintain touch targets of at least 44px height');
  });

  it('T1.R3.2: Desktop layout (>=768px) must incorporate Navigation Rail / Sidebar', () => {
    // Authoritative source: ORIGINAL_REQUEST.md line 23 & PROJECT.md lines 23, 121
    const navigationRailFile = fileExists('src/components/NavigationRail.tsx');
    const has768Breakpoint = /@media[^{]*\(\s*min-width\s*:\s*768px\s*\)/i.test(combinedCss);

    assert.ok(
      navigationRailFile || has768Breakpoint,
      'Desktop navigation rail component or >=768px media query must be implemented',
    );

    // Verify App.tsx or shell mounts NavigationRail conditionally or in responsive grid
    const appTsx = readProjectFile('src/App.tsx') || '';
    const mountsRail = /NavigationRail/i.test(appTsx);
    assert.ok(mountsRail, 'App.tsx shell must import and render NavigationRail for desktop viewports');
  });

  it('T1.R3.3: Dashboard layout on viewports >=768px must utilize multi-column grid without the mobile cap clamping it', () => {
    // Authoritative source: ORIGINAL_REQUEST.md line 23 & Survey 2 lines 24-25
    // Mobile applies the fleet-wide unified content cap (max-w-xl, 576px —
    // Zen 1.2.3 P4: every content screen shares max-w-xl + 10px horizontal
    // padding), but >=768px must expand to fluid/multi-column grid.
    // Since pass 2 of 1.2.0 the dashboard layout lives in Dashboard.tsx as
    // Tailwind utilities (md: variants are the >=768px media query), so the
    // grid and the relaxed cap are pinned there.
    // Re-pinned in the Neon parity correction round (re-audit 2, N5):
    // the >=768px composition is now the approved preview's screen-20
    // two-column table — hero/filters/quick grid at 1.48fr, Recent
    // Activity at 1fr full height — which supersedes the auto-fit
    // minmax grid this test pinned before.
    const dashboard = readProjectFile('src/components/Dashboard.tsx') || '';
    assert.match(
      dashboard,
      /md:grid-cols-\[1\.48fr_1fr\]/,
      'Dashboard must switch to the preview two-column grid (1.48fr/1fr) at >=768px',
    );
    assert.match(
      dashboard,
      /max-w-xl[\s\S]*?md:max-w-\[1440px\]/,
      'Dashboard root must relax the mobile max-w-xl cap to 1440px at >=768px',
    );
  });

  it('T1.R3.4: Safe-area insets must be comprehensively handled for all 4 edges (top, bottom, left, right)', () => {
    // Authoritative source: ORIGINAL_REQUEST.md line 22 & Survey 2 line 27
    const hasTopInset = /env\(safe-area-inset-top/i.test(combinedCss);
    const hasBottomInset = /env\(safe-area-inset-bottom/i.test(combinedCss);
    const hasLeftInset = /env\(safe-area-inset-left/i.test(combinedCss);
    const hasRightInset = /env\(safe-area-inset-right/i.test(combinedCss);

    assert.ok(hasTopInset, 'CSS must handle env(safe-area-inset-top) for status bar / camera punch hole');
    assert.ok(hasBottomInset, 'CSS must handle env(safe-area-inset-bottom) for gesture navigation bar');
    assert.ok(hasLeftInset, 'CSS must handle env(safe-area-inset-left) for landscape orientation');
    assert.ok(hasRightInset, 'CSS must handle env(safe-area-inset-right) for landscape orientation');
  });

  it('T1.R3.5: Navigation items must expose active tab indicators and accessible labels across layouts', () => {
    // Authoritative source: PROJECT.md lines 14-26 & BottomNav.tsx
    // Since the fleet modularization (19 Dec 2026) the items render in the
    // shared FleetNavBar module behind the BottomNav adapter; the pin
    // reads the composed navigation.
    const bottomNav = `${readProjectFile('src/components/BottomNav.tsx') || ''}\n${readProjectFile('src/components/nav/FleetNavBar.tsx') || ''}`;

    // Verify aria-label support
    assert.match(bottomNav, /aria-label=/i, 'Navigation items must provide aria-label for accessibility');

    // Verify visual active indicator element or class
    assert.match(bottomNav, /nav-tab-indicator|active/i, 'Navigation must provide an active state indicator');
  });
});
