import assert from 'node:assert';
import { describe, it } from 'node:test';
import { parseBlockVariables, parseCssVariables, readProjectFile } from '../helpers/test-utils.js';

describe('Tier 1: Feature Coverage - R1 Unified Design System & Tokens', () => {
  // Since pass 0 of 1.2.0 the token source for the new system is
  // tailwind.css: Mountain's Verdigris sampled from its real UI (dark)
  // plus Mountain's palette file (light). The legacy --zen-* tokens still
  // live in tokens.css/hub.css and dress the not-yet-migrated screens.
  const tailwindCss = readProjectFile('src/styles/tailwind.css') || '';
  const darkVars = parseBlockVariables(tailwindCss, /html\[data-theme="dark"\]\s*\{/);
  const lightVars = parseBlockVariables(tailwindCss, /(^|\n):root\s*\{/);
  const tokensCss = readProjectFile('src/styles/tokens.css') || '';
  const hubCss = readProjectFile('src/styles/hub.css') || '';
  const legacyVars = parseCssVariables(`${tokensCss}\n${hubCss}`);

  it('T1.R1.1: Wim Hof palette tokens must be defined with exact hex color specifications', () => {
    // Dark values sampled pixel-by-pixel from Mountain's real Verdigris UI
    // (zen-120/verdigris-sample.md); the rendered UI outranks the file.
    const requiredDark = {
      '--background': '#11131a',
      '--foreground': '#edf2e9',
      '--card': '#1a1b23',
      '--primary': '#a5d48b',
      '--primary-foreground': '#123802',
      '--secondary': '#85d7ae',
      '--tertiary': '#ffb86a',
      '--accent': '#224434',
      '--ring': '#a5d48b',
    };
    for (const [token, expected] of Object.entries(requiredDark)) {
      assert.strictEqual(
        darkVars.get(token)?.toLowerCase(),
        expected,
        `Dark token "${token}" expected ${expected}, got "${darkVars.get(token)}"`,
      );
    }

    // Light «Verdigrís Mineral»: defined by the approved Neon preview
    // (zen-neon-2026-12-29/preview.html), which closed the provisional
    // status of the old pins — these are the house light values now.
    const requiredLight = {
      '--background': '#f2f5f0',
      '--foreground': '#15201b',
      '--primary': '#26593c',
      '--secondary': '#156b57',
      '--tertiary': '#9a5510',
    };
    for (const [token, expected] of Object.entries(requiredLight)) {
      assert.strictEqual(
        lightVars.get(token)?.toLowerCase(),
        expected,
        `Light token "${token}" expected ${expected}, got "${lightVars.get(token)}"`,
      );
    }
  });

  it('T1.R1.2: Continuous squircle border-radius tokens must match Android 17 specifications', () => {
    // The radius scale now hangs off --radius in tailwind.css (@theme):
    // M3 Expressive base 1rem with the shadcn multiplier ladder.
    assert.strictEqual(lightVars.get('--radius'), '1rem', 'Base --radius must be the M3 Expressive 1rem');
    const themeVars = parseBlockVariables(tailwindCss, /@theme inline\s*\{/);
    const multiplier = (token) => {
      const value = themeVars.get(token) || '';
      const calc = /calc\(var\(--radius\) \* ([\d.]+)\)/.exec(value);
      return calc ? Number(calc[1]) : 1;
    };
    const px = (token) => multiplier(token) * 16;
    assert.ok(px('--radius-sm') > 0, 'Small radius must be greater than 0');
    assert.ok(px('--radius-md') > px('--radius-sm'), 'Medium radius must exceed small');
    assert.strictEqual(px('--radius-lg'), 16, 'Large radius must equal the 1rem base');
    assert.ok(px('--radius-xl') > px('--radius-lg'), 'Extra-large radius must exceed large');
  });

  it('T1.R1.3: Frosted glassmorphism tokens and luminous borders must be declared', () => {
    // New system: the glass surfaces sit on the approved preview's
    // elevation ladder — the frosted sheet (popover) and the frosted
    // navigation bar (high) are both the elev step #22242F.
    assert.strictEqual(
      darkVars.get('--popover')?.toLowerCase(),
      '#22242f',
      'Glass sheet token must be the elev #22242F',
    );
    assert.strictEqual(
      darkVars.get('--surface-container-high')?.toLowerCase(),
      '#22242f',
      'Glass navigation token must be the elev #22242F',
    );

    // Legacy screens keep the original glass tokens until they migrate.
    assert.strictEqual(legacyVars.get('--zen-glass-blur'), 'blur(16px)', 'Glass blur must specify blur(16px)');
    assert.match(
      legacyVars.get('--zen-border-luminous') || '',
      /rgba\(\s*165\s*,\s*212\s*,\s*139/i,
      'Luminous border must use the Verdigrís tint rgba(165, 212, 139, ...)',
    );
  });

  it('T1.R1.4: Unified UI controls (buttons, modals, switches) must apply design tokens and glassmorphism', () => {
    // Frosted glass used to live in glassmorphism.css; that sheet was
    // retired in pass 6 of 1.2.0 when its last class lost its consumer.
    // The live mechanism is the backdrop-blur utility on the components
    // that render the glass surfaces (frosted navigation, modal sheets).
    const glassSurfaces = [
      readProjectFile('src/components/BottomNav.tsx') || '',
      readProjectFile('src/components/NavigationRail.tsx') || '',
      readProjectFile('src/components/ExitConfirmModal.tsx') || '',
    ].join('\n');
    assert.ok(/backdrop-blur/.test(glassSurfaces), 'Frosted glass elements must implement backdrop-filter blur');
    assert.ok(
      legacyVars.has('--zen-bg-glass') ||
        /rgba\(\s*255\s*,\s*255\s*,\s*255\s*,\s*0\.0[3-8]\)/.test(`${tokensCss}\n${hubCss}`),
      'Unified controls must share translucent glass surface tokens',
    );

    // The shadcn controls must consume the semantic tokens, never raw colors.
    const button = readProjectFile('src/components/ui/button.tsx') || '';
    const dialog = readProjectFile('src/components/ui/dialog.tsx') || '';
    const slider = readProjectFile('src/components/ui/slider.tsx') || '';
    assert.match(button, /bg-primary/, 'Button must paint with the primary token');
    assert.match(dialog, /bg-popover/, 'Dialog must paint with the popover (glass) token');
    assert.match(slider, /bg-primary/, 'Slider must paint with the primary token');
  });

  it('T1.R1.5: Breathing sphere geometry must be organic and circular, eliminating sharp polygons', () => {
    // Authoritative source: PROJECT.md lines 51, 98 & ORIGINAL_REQUEST.md line 14
    const breathingSphereComponent = readProjectFile('src/components/BreathingSphere.tsx');
    const bubbleExerciseScreen = readProjectFile('src/components/breathing/BreathingExerciseScreen.tsx') || '';

    // If BreathingSphere.tsx exists, verify it uses rounded/spherical styling
    if (breathingSphereComponent) {
      assert.match(
        breathingSphereComponent,
        /border-radius:\s*(?:50%|var\(--zen-radius-bubble\))|rounded-full|radius-bubble/i,
        'BreathingSphere must use circular border-radius (50%)',
      );
    }

    // In target unified state, ExerciseScreen must not rely on sharp 6-point clip-path polygon
    const usesSharpPolygon = /clip-path:\s*polygon\(50%\s*0%,\s*100%\s*25%/i.test(bubbleExerciseScreen);
    assert.ok(!usesSharpPolygon, 'Sharp 6-point polygon clip-path must be replaced with organic breathing sphere');
  });
});
