import { describe, it } from 'node:test';
import assert from 'node:assert';
import { readProjectFile } from '../helpers/test-utils.js';

// M-02 sanitation (14 Dec 2026): this file previously simulated every
// combination locally — a DOM-query session detector with a copied
// handleSelectTab (T3.C1, T3.C2), a local zoom/breakpoint function
// (T3.C3), a hand-rolled settings sync (T3.C4), a copied back-button
// handler (T3.C5) and a synthetic storage event (T3.C6) — without
// reading a single line of production code.
// Deleted: T3.C1 and T3.C2, which protected the DOM-based session
// detection that App.tsx removed in Block 2 (session activity now comes
// exclusively from the zen-session-state event bus; the real contract is
// exercised in Tier 6, T6.1–T6.3), and T3.C3, an arithmetic mirror of
// the zoom clamp and breakpoint already pinned against the real code in
// T2.R1.1 and T2.R3.1. The surviving tests pin the real cross-feature
// mechanisms in the files that implement them.

describe('Tier 3: Cross-Feature Combinations (Pairwise Coverage)', () => {
  it('T3.C4: Bi-directional settings synchronization (theme and language) between Hub and sub-apps', () => {
    // Hub -> modules (real code in src/App.tsx): a language or theme
    // change writes the shared preference, rewrites BOTH native module
    // configs and broadcasts 'zen-sync'. Since the native rebuild the
    // shell owns language/theme: the modules emit no settings changes —
    // their loaders fall back to the shared zen_language / zen_theme
    // keys — and report only history syncs over 'subapp-sync', which
    // the hub re-broadcasts as 'zen-sync'.
    const appTsx = readProjectFile('src/App.tsx') || '';
    assert.match(
      appTsx,
      /platformStorage\.setItem\('zen_language', lang\)/,
      'Hub language change must persist the shared zen_language preference',
    );
    assert.match(
      appTsx,
      /bCfg\.language = lang;[\s\S]*?platformStorage\.setJson\('bubbleBreathingConfig', bCfg\)/,
      'Hub language change must rewrite the breathing module config',
    );
    assert.match(
      appTsx,
      /hCfg\.language = lang;[\s\S]*?platformStorage\.setJson\('hydrocicleConfig', hCfg\)/,
      'Hub language change must rewrite the hydro module config',
    );
    assert.match(
      appTsx,
      /bCfg\.theme = currentTheme;[\s\S]*?platformStorage\.setJson\('bubbleBreathingConfig', bCfg\)/,
      'Hub theme change must rewrite the breathing module config',
    );
    assert.match(
      appTsx,
      /window\.dispatchEvent\(new CustomEvent\('zen-sync'\)\)/,
      'Hub settings changes must broadcast zen-sync to the modules',
    );

    // Modules -> Hub: App.tsx listens for 'subapp-sync' and applies a
    // reported language/theme; the native modules report history syncs
    // and the hub turns those into a 'zen-sync' refresh.
    assert.match(
      appTsx,
      /window\.addEventListener\('subapp-sync', handleSubappSync as EventListener\)/,
      'Hub must listen for subapp-sync events',
    );
    assert.match(
      appTsx,
      /if \(e\.detail\?\.language\) \{\s*setCurrentLang\(normalizeLanguage\(e\.detail\.language\)\);/,
      'Hub must apply a language reported over subapp-sync',
    );
    assert.match(
      appTsx,
      /if \(e\.detail\?\.theme\) \{\s*setCurrentTheme\(e\.detail\.theme\);/,
      'Hub must apply a theme reported over subapp-sync',
    );
    assert.match(
      appTsx,
      /if \(e\.detail\?\.type\) \{\s*window\.dispatchEvent\(new CustomEvent\('zen-sync'\)\);/,
      'Hub must re-broadcast module history syncs as zen-sync',
    );

    for (const [file, key] of [
      ['src/components/breathing/config.ts', 'zen_language'],
      ['src/components/hydro/config.ts', 'zen_language'],
      ['src/components/breathing/config.ts', 'zen_theme'],
      ['src/components/hydro/config.ts', 'zen_theme'],
    ]) {
      const src = readProjectFile(file) || '';
      assert.ok(src.includes(`platformStorage.getItem('${key}')`), `${file} must fall back to the shared ${key}`);
    }

    // Escoba piece 3 (25 Dec 2026): the dispatch lives in the shared
    // history helper, parameterized by the module's app name; each
    // module's history.ts binds its own name into the factory.
    const historyStore = readProjectFile('src/platform/historyStore.ts') || '';
    assert.match(
      historyStore,
      /new CustomEvent\('subapp-sync', \{ detail: \{ type: 'history', app \} \}\)/,
      'The shared history helper must report history changes over subapp-sync',
    );
    const bubbleHistory = readProjectFile('src/components/breathing/history.ts') || '';
    assert.ok(
      bubbleHistory.includes("createModuleHistory<BreathingHistoryEntry>(BREATHING_HISTORY_KEY, 'bubble')"),
      'Breathing module must bind its history to the shared helper with app bubble',
    );
    const hydroHistory = readProjectFile('src/components/hydro/history.ts') || '';
    assert.ok(
      hydroHistory.includes("createModuleHistory<HydroHistoryEntry>(HYDRO_HISTORY_KEY, 'hydro')"),
      'Hydro module must bind its history to the shared helper with app hydro',
    );
  });

  it('T3.C5: Android back button handler intercepts active exercise session and keeps KeepAwake engaged', () => {
    // The real handler is the registerBackButtonHandler callback in
    // src/App.tsx. Its decision table: modal open -> close it and
    // consume the press; session active on a non-hub tab -> record the
    // pending tab, pause over the bus, raise the exit modal, consume;
    // plain non-hub tab -> go hub, consume; hub root -> return false so
    // the native exit proceeds. KeepAwake is only released on a
    // confirmed exit (handleConfirmExit), never by the back handler.
    const appTsx = readProjectFile('src/App.tsx') || '';

    assert.match(appTsx, /registerBackButtonHandler\(\(\) => \{/, 'App.tsx must register the hardware back handler');
    assert.match(
      appTsx,
      /if \(showExitModal\) \{\s*setShowExitModal\(false\);\s*return true;/,
      'Back with the exit modal open must close the modal and consume the press',
    );
    assert.match(
      appTsx,
      /if \(isSessionActive\(\)\) \{\s*pendingTabRef\.current = 'hub';[\s\S]*?setShowExitModal\(true\);\s*return true;/,
      'Back during an active session must raise the exit modal (and keep the session, and KeepAwake, alive)',
    );
    assert.match(
      appTsx,
      /\/\/ Root tab: return false to allow native app exit\.\s*return false;/,
      'Back on the hub root must return false so the native app exit proceeds',
    );
    assert.match(
      appTsx,
      /const handleConfirmExit = useCallback\(\(\) => \{\s*setShowExitModal\(false\);\s*disableKeepAwake\(\);/,
      'KeepAwake must be released on confirmed exit, not by the back handler itself',
    );
  });

  it('T3.C6: Multi-window storage events synchronize streak and checklist metrics dynamically', () => {
    // The real refresh path is useZenStats: it recomputes the dashboard
    // metrics (streak, checklist, recent activity) from the unified
    // store and re-runs that computation on every cross-context signal —
    // 'storage' (other windows), 'zen-sync', 'zen-store-update' and
    // 'subapp-sync' — removing all four listeners on cleanup.
    const stats = readProjectFile('src/hooks/useZenStats.ts') || '';
    assert.ok(stats.length > 0, 'src/hooks/useZenStats.ts must exist');

    for (const eventName of ['storage', 'zen-sync', 'zen-store-update', 'subapp-sync']) {
      assert.match(
        stats,
        new RegExp(`window\\.addEventListener\\('${eventName}', loadStats\\)`),
        `useZenStats must refresh on '${eventName}' events`,
      );
      assert.match(
        stats,
        new RegExp(`window\\.removeEventListener\\('${eventName}', loadStats\\)`),
        `useZenStats must remove its '${eventName}' listener on cleanup`,
      );
    }
    assert.match(stats, /loadWimHofStore\(\)/, 'useZenStats must recompute from the unified store (loadWimHofStore)');
  });
});
