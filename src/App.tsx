import React, { useState, useEffect, useCallback, useRef } from 'react';
import { initAllTranslations, HUB_TRANSLATIONS, normalizeLanguage } from './translations';
import { BottomNav, type TabType } from './components/BottomNav';
import { NavigationRail } from './components/NavigationRail';
import { Dashboard } from './components/Dashboard';
import { ExitConfirmModal } from './components/ExitConfirmModal';
import { enableKeepAwake, disableKeepAwake, registerBackButtonHandler } from './services/nativeService';
import { platformStorage } from './platform/storage';
import type { ZenPauseSessionDetail, ZenSessionActiveDetail, ZenSessionStateDetail } from './types/events';

// Per-tab code splitting (Block 4, audit finding 24): the breathing module
// and the cold module are loaded with React.lazy so the main bundle
// no longer carries them and the hub shell paints first. Both lazy
// components are still rendered (mounted) unconditionally on app start
// below — the views are only hidden with CSS — so their chunks are
// requested immediately, in parallel, and their `zen-session-state`
// listeners are attached as soon as each chunk lands, exactly as with the
// previous static imports. The session guard reads a ref that defaults to
// "no session", which stays correct during the brief load window: an
// unmounted module cannot have an active session, and its view cannot be
// interacted with until it has mounted.
const BreathingApp = React.lazy(() => import('./components/breathing/BreathingApp'));
const HydroApp = React.lazy(() => import('./components/hydro/HydroApp'));
import { ChallengesScreen } from './components/ChallengesScreen';
import { ProgressScreen } from './components/ProgressScreen';
import { useZenStats } from './hooks/useZenStats';

import './styles/tailwind.css';
import './styles/fonts.css';
import './styles/hub.css';
import './styles/responsive.css';

// Shell view frame: layout/visibility live here as Tailwind utilities; the
// `zen-view`/`view-*` classes stay as scoping hooks for the house rules in
// hub.css that still dress the view contents (`.zen-view .breathing-sphere…`).
// The mobile bottom padding is the floating capsule's clearance (1.2.2):
// the BottomNav overlays the views, so each view's content box ends above
// the capsule and scrolled content is never hidden behind it. On desktop
// the rail is in flow and no clearance is needed. While a live session
// runs, the sub-apps raise `zen-session-active`, the shell unmounts both
// navs and the clearance drops with them (immersive sessions, no bar).
const viewClassName = (view: string, isActive: boolean, immersive = false) =>
  `zen-view ${view} absolute inset-0 flex h-full w-full flex-col overflow-hidden ${immersive ? '' : 'pb-[calc(var(--bottom-nav-height)+2rem)]'} transition-[opacity,transform,visibility] duration-[220ms] ease-[cubic-bezier(0.2,0,0,1)] will-change-[opacity,transform] md:pb-0 ${
    isActive
      ? 'visible pointer-events-auto z-[2] opacity-100 [transform:scale(1)_translate3d(0,0,0)]'
      : 'invisible pointer-events-none z-[1] opacity-0 [transform:scale(0.985)_translate3d(0,6px,0)]'
  }`;

export function App() {
  useState(() => {
    initAllTranslations();
    return true;
  });
  const [activeTab, setActiveTab] = useState<TabType>('hub');
  const [currentLang, setCurrentLang] = useState<string>(() => {
    const saved = platformStorage.getItem('zen_language');
    return saved ? normalizeLanguage(saved) : 'es';
  });
  const [currentTheme, setCurrentTheme] = useState<string>(() => {
    return platformStorage.getItem('zen_theme') || 'dark';
  });
  const [currentZoom, setCurrentZoom] = useState<number>(() => {
    const saved = platformStorage.getItem('zen_zoom');
    if (!saved) return 100;
    const parsed = Number(saved);
    return Number.isFinite(parsed) ? Math.min(220, Math.max(80, parsed)) : 100;
  });
  const handleZoomChange = (newZoom: number) => {
    const clamped = Math.min(220, Math.max(80, newZoom));
    setCurrentZoom(clamped);
  };
  const [showExitModal, setShowExitModal] = useState(false);
  const pendingTabRef = useRef<TabType | null>(null);

  useEffect(() => {
    window.dispatchEvent(new CustomEvent('zen-tab-change', { detail: { tab: activeTab } }));
  }, [activeTab]);

  useEffect(() => {
    // Clear buggy CSS zoom property in favor of CSS custom property scaling.
    (document.documentElement.style as unknown as { zoom: string }).zoom = '';

    const scaleFactor = currentZoom / 100;
    document.documentElement.style.setProperty('--ui-scale', scaleFactor.toString());

    const clampedScale = Math.min(2.2, Math.max(0.8, scaleFactor));
    document.documentElement.style.setProperty('--ui-scale-clamped', clampedScale.toString());

    platformStorage.setItem('zen_zoom', currentZoom.toString());
  }, [currentZoom]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', currentTheme);
    // WCAG 3.1.1: the document language follows the UI language.
    document.documentElement.lang = currentLang;
    platformStorage.setItem('zen_theme', currentTheme);

    const bCfg = platformStorage.getJson<Record<string, unknown>>('bubbleBreathingConfig', {});
    bCfg.theme = currentTheme;
    platformStorage.setJson('bubbleBreathingConfig', bCfg);

    const hCfg = platformStorage.getJson<Record<string, unknown>>('hydrocicleConfig', {});
    hCfg.theme = currentTheme;
    platformStorage.setJson('hydrocicleConfig', hCfg);

    window.dispatchEvent(new CustomEvent('zen-sync'));
  }, [currentTheme, currentLang]);

  const handleLanguageChange = useCallback((lang: string) => {
    setCurrentLang(lang);
    platformStorage.setItem('zen_language', lang);

    const bCfg = platformStorage.getJson<Record<string, unknown>>('bubbleBreathingConfig', {});
    bCfg.language = lang;
    platformStorage.setJson('bubbleBreathingConfig', bCfg);

    const hCfg = platformStorage.getJson<Record<string, unknown>>('hydrocicleConfig', {});
    hCfg.language = lang;
    platformStorage.setJson('hydrocicleConfig', hCfg);

    window.dispatchEvent(new CustomEvent('zen-sync'));
  }, []);

  // Session state event tracker from sub-apps
  const sessionStatesRef = useRef<{ bubble: boolean; hydro: boolean; challenge: boolean }>({
    bubble: false,
    hydro: false,
    challenge: false,
  });

  useEffect(() => {
    const handleSessionState = (e: CustomEvent<ZenSessionStateDetail>) => {
      if (e.detail?.app === 'bubble' || e.detail?.app === 'hydro' || e.detail?.app === 'challenge') {
        sessionStatesRef.current[e.detail.app] = Boolean(e.detail.active);
      }
    };
    window.addEventListener('zen-session-state', handleSessionState as EventListener);
    return () => {
      window.removeEventListener('zen-session-state', handleSessionState as EventListener);
    };
  }, []);

  // Immersive sessions (1.2.2): a sub-app in a live phase raises
  // `zen-session-active` and the shell hides the nav capsule and the rail
  // until the phase leaves the live set (config, results, discard).
  const [immersiveSession, setImmersiveSession] = useState(false);

  useEffect(() => {
    const handleSessionActive = (e: CustomEvent<ZenSessionActiveDetail>) => {
      setImmersiveSession(Boolean(e.detail?.active));
    };
    window.addEventListener('zen-session-active', handleSessionActive as EventListener);
    return () => {
      window.removeEventListener('zen-session-active', handleSessionActive as EventListener);
    };
  }, []);

  useEffect(() => {
    const handleSubappSync = (e: CustomEvent<{ language?: string; theme?: string; type?: string }>) => {
      if (e.detail?.language) {
        setCurrentLang(normalizeLanguage(e.detail.language));
      }
      if (e.detail?.theme) {
        setCurrentTheme(e.detail.theme);
      }
      if (e.detail?.type) {
        window.dispatchEvent(new CustomEvent('zen-sync'));
      }
    };
    window.addEventListener('subapp-sync', handleSubappSync as EventListener);
    return () => {
      window.removeEventListener('subapp-sync', handleSubappSync as EventListener);
    };
  }, []);

  const toggleTheme = useCallback(() => {
    setCurrentTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  // Session activity comes exclusively from the `zen-session-state` event
  // bus (Block 2, audit finding 4). The previous DOM fallback heuristic was
  // removed entirely: both sub-apps are always mounted and shared screen
  // markup/IDs, so DOM queries produced cross-app false positives. All three
  // modules emit their state on the bus with the shared contract
  // (ZenSessionStateDetail in src/types/events).
  const isSessionActive = useCallback((): boolean => {
    if (activeTab === 'breathing') return sessionStatesRef.current.bubble;
    if (activeTab === 'hydro') return sessionStatesRef.current.hydro;
    if (activeTab === 'challenges') return sessionStatesRef.current.challenge;
    return false;
  }, [activeTab]);

  const handleSelectTab = useCallback(
    (targetTab: TabType) => {
      if (targetTab === activeTab) return;

      if (isSessionActive()) {
        pendingTabRef.current = targetTab;
        window.dispatchEvent(new CustomEvent<ZenPauseSessionDetail>('zen-pause-session', { detail: { pause: true } }));
        setShowExitModal(true);
        return;
      }

      setActiveTab(targetTab);
    },
    [activeTab, isSessionActive],
  );

  const handleConfirmExit = useCallback(() => {
    setShowExitModal(false);
    disableKeepAwake();
    window.dispatchEvent(
      new CustomEvent<ZenPauseSessionDetail>('zen-pause-session', { detail: { pause: false, exit: true } }),
    );
    if (pendingTabRef.current) {
      setActiveTab(pendingTabRef.current);
      pendingTabRef.current = null;
    } else {
      setActiveTab('hub');
    }
  }, []);

  const handleCancelExit = useCallback(() => {
    setShowExitModal(false);
    window.dispatchEvent(new CustomEvent<ZenPauseSessionDetail>('zen-pause-session', { detail: { pause: false } }));
    pendingTabRef.current = null;
  }, []);

  useEffect(() => {
    if (activeTab === 'breathing' || activeTab === 'hydro') {
      enableKeepAwake();
    } else {
      disableKeepAwake();
    }
  }, [activeTab]);

  // Handle hardware back button navigation on mobile.
  useEffect(() => {
    const cleanup = registerBackButtonHandler(() => {
      if (showExitModal) {
        setShowExitModal(false);
        return true;
      }

      if (activeTab !== 'hub') {
        if (isSessionActive()) {
          pendingTabRef.current = 'hub';
          window.dispatchEvent(
            new CustomEvent<ZenPauseSessionDetail>('zen-pause-session', { detail: { pause: true } }),
          );
          setShowExitModal(true);
          return true;
        }
        setActiveTab('hub');
        return true;
      }

      // Root tab: return false to allow native app exit.
      return false;
    });

    return () => {
      cleanup();
    };
  }, [activeTab, isSessionActive, showExitModal]);

  const langDict = (HUB_TRANSLATIONS[currentLang] || HUB_TRANSLATIONS.es) as Record<string, string>;
  const { stats } = useZenStats(langDict);

  return (
    <div className="relative flex h-dvh w-screen flex-col overflow-hidden [background:var(--zen-bg-ambient)] pr-[var(--safe-area-inset-right,env(safe-area-inset-right,0px))] pl-[var(--safe-area-inset-left,env(safe-area-inset-left,0px))] md:flex-row">
      {/* WCAG 2.4.1: skip link, visually hidden until it receives keyboard focus. */}
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-[1001] focus:rounded-[0.75rem] focus:corner-squircle focus:bg-primary focus:px-4 focus:py-2 focus:text-[0.85rem] focus:font-semibold focus:text-primary-foreground"
      >
        {langDict.skipToContent || 'Saltar al contenido'}
      </a>

      {!immersiveSession && (
        <NavigationRail
          activeTab={activeTab}
          onSelectTab={handleSelectTab}
          langDict={langDict}
          currentTheme={currentTheme}
          onThemeToggle={toggleTheme}
        />
      )}

      <main
        id="main"
        className={`relative h-dvh max-h-dvh min-h-0 w-full flex-[1_1_auto] overflow-hidden ${immersiveSession ? '' : 'md:w-[calc(100%-var(--rail-nav-width,80px))]'}`}
      >
        <div
          className={viewClassName('view-hub', activeTab === 'hub', immersiveSession)}
          aria-hidden={activeTab !== 'hub'}
        >
          <Dashboard
            onNavigate={(tab) => setActiveTab(tab)}
            langDict={langDict}
            currentLang={currentLang}
            onLanguageChange={handleLanguageChange}
            currentTheme={currentTheme}
            onThemeToggle={toggleTheme}
            currentZoom={currentZoom}
            onZoomChange={handleZoomChange}
          />
        </div>

        <div
          className={viewClassName('view-bubble', activeTab === 'breathing', immersiveSession)}
          aria-hidden={activeTab !== 'breathing'}
        >
          <React.Suspense fallback={null}>
            <BreathingApp langDict={langDict} />
          </React.Suspense>
        </div>

        <div
          className={viewClassName('view-hydro', activeTab === 'hydro', immersiveSession)}
          aria-hidden={activeTab !== 'hydro'}
        >
          <React.Suspense fallback={null}>
            <HydroApp langDict={langDict} onExitRequest={() => handleSelectTab('hub')} />
          </React.Suspense>
        </div>

        <div
          className={viewClassName('view-challenges', activeTab === 'challenges', immersiveSession)}
          aria-hidden={activeTab !== 'challenges'}
        >
          <ChallengesScreen langDict={langDict} />
        </div>

        <div
          className={viewClassName('view-progress', activeTab === 'progress', immersiveSession)}
          aria-hidden={activeTab !== 'progress'}
        >
          <ProgressScreen langDict={langDict} combinedStreak={stats.combinedStreak} currentLang={currentLang} />
        </div>
      </main>

      {!immersiveSession && <BottomNav activeTab={activeTab} onSelectTab={handleSelectTab} langDict={langDict} />}

      <ExitConfirmModal
        isOpen={showExitModal}
        onConfirm={handleConfirmExit}
        onCancel={handleCancelExit}
        langDict={langDict}
      />
    </div>
  );
}

export default App;
