import React, { useState, useEffect, useCallback, useRef } from 'react';
import { initAllTranslations, HUB_TRANSLATIONS } from './translations';
import { BottomNav, TabType } from './components/BottomNav';
import { NavigationRail } from './components/NavigationRail';
import { Dashboard } from './components/Dashboard';
import { ExitConfirmModal } from './components/ExitConfirmModal';
import { enableKeepAwake, disableKeepAwake, registerBackButtonHandler } from './services/nativeService';
import { platformStorage } from './platform/storage';

import BubbleBreathingApp from '../Bubble-Breathing/src/App';
import HydrocicleApp from '../Hydrocicle/src/App';
import { ChallengesScreen } from './components/ChallengesScreen';
import { ProgressScreen } from './components/ProgressScreen';
import { useZenStats } from './hooks/useZenStats';

import './styles/fonts.css';
import './styles/hub.css';
import './styles/responsive.css';
import './styles/animations.css';

export function App() {
  useState(() => {
    initAllTranslations();
    return true;
  });
  const { stats } = useZenStats();
  const [activeTab, setActiveTab] = useState<TabType>('hub');
  const [currentLang, setCurrentLang] = useState<string>(() => {
    return platformStorage.getItem('zen_language') || 'es';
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
    platformStorage.setItem('zen_theme', currentTheme);

    const bCfg = platformStorage.getJson<Record<string, unknown>>('bubbleBreathingConfig', {});
    bCfg.theme = currentTheme;
    platformStorage.setJson('bubbleBreathingConfig', bCfg);

    const hCfg = platformStorage.getJson<Record<string, unknown>>('hydrocicleConfig', {});
    hCfg.theme = currentTheme;
    platformStorage.setJson('hydrocicleConfig', hCfg);

    window.dispatchEvent(new CustomEvent('zen-sync'));
  }, [currentTheme]);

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
    const handleSessionState = (e: CustomEvent<{ app: 'bubble' | 'hydro' | 'challenge'; active: boolean }>) => {
      if (e.detail?.app === 'bubble' || e.detail?.app === 'hydro' || e.detail?.app === 'challenge') {
        sessionStatesRef.current[e.detail.app] = Boolean(e.detail.active);
      }
    };
    window.addEventListener('zen-session-state', handleSessionState as EventListener);
    return () => {
      window.removeEventListener('zen-session-state', handleSessionState as EventListener);
    };
  }, []);

  useEffect(() => {
    const handleSubappSync = (e: CustomEvent<{ language?: string; theme?: string; type?: string }>) => {
      if (e.detail?.language) {
        setCurrentLang(e.detail.language);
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
    setCurrentTheme(prev => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  // Inspect event bus and scoped DOM screens to detect active sub-app sessions.
  const isSessionActive = useCallback((): boolean => {
    if (activeTab === 'breathing') {
      if (sessionStatesRef.current.bubble) return true;
      const activeScreen = document.querySelector(
        '.view-bubble #exerciseScreen.active, .view-bubble #exerciseScreen, .view-bubble #retentionScreen, .view-bubble #recoveryScreen, #exerciseScreen.active, #exerciseScreen, #retentionScreen, #recoveryScreen'
      );
      return !!activeScreen;
    }
    if (activeTab === 'hydro') {
      if (sessionStatesRef.current.hydro) return true;
      const showerScreen = document.querySelector(
        '.view-hydro #exerciseScreen.active, .view-hydro #exerciseScreen, .view-hydro .shower-screen, #exerciseScreen.active, .shower-screen'
      );
      return !!showerScreen;
    }
    if (activeTab === 'challenges') {
      if (sessionStatesRef.current.challenge) return true;
      const challengeScreen = document.querySelector('.view-challenges .screen.active');
      return !!challengeScreen;
    }
    return false;
  }, [activeTab]);

  const handleSelectTab = useCallback((targetTab: TabType) => {
    if (targetTab === activeTab) return;

    if (isSessionActive()) {
      pendingTabRef.current = targetTab;
      window.dispatchEvent(new CustomEvent('zen-pause-session', { detail: { pause: true } }));
      setShowExitModal(true);
      return;
    }

    setActiveTab(targetTab);
  }, [activeTab, isSessionActive]);

  const handleConfirmExit = useCallback(() => {
    setShowExitModal(false);
    disableKeepAwake();
    window.dispatchEvent(new CustomEvent('zen-pause-session', { detail: { pause: false, exit: true } }));
    if (pendingTabRef.current) {
      setActiveTab(pendingTabRef.current);
      pendingTabRef.current = null;
    } else {
      setActiveTab('hub');
    }
  }, []);

  const handleCancelExit = useCallback(() => {
    setShowExitModal(false);
    window.dispatchEvent(new CustomEvent('zen-pause-session', { detail: { pause: false } }));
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
          window.dispatchEvent(new CustomEvent('zen-pause-session', { detail: { pause: true } }));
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

  const langDict = (HUB_TRANSLATIONS[currentLang] || HUB_TRANSLATIONS['es']) as Record<string, string>;

  return (
    <div className="zen-app">
      <NavigationRail
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        langDict={langDict}
        currentTheme={currentTheme}
        onThemeToggle={toggleTheme}
      />

      <main className="zen-views-container">
        <div 
          className={`zen-view view-hub ${activeTab === 'hub' ? 'active' : 'hidden'}`}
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
          className={`zen-view view-bubble ${activeTab === 'breathing' ? 'active' : 'hidden'}`}
          aria-hidden={activeTab !== 'breathing'}
        >
          <BubbleBreathingApp />
        </div>

        <div 
          className={`zen-view view-hydro ${activeTab === 'hydro' ? 'active' : 'hidden'}`}
          aria-hidden={activeTab !== 'hydro'}
        >
          <HydrocicleApp />
        </div>

        <div 
          className={`zen-view view-challenges ${activeTab === 'challenges' ? 'active' : 'hidden'}`}
          aria-hidden={activeTab !== 'challenges'}
        >
          <ChallengesScreen langDict={langDict} />
        </div>

        <div 
          className={`zen-view view-progress ${activeTab === 'progress' ? 'active' : 'hidden'}`}
          aria-hidden={activeTab !== 'progress'}
        >
          <ProgressScreen langDict={langDict} combinedStreak={stats.combinedStreak} />
        </div>
      </main>

      <BottomNav
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        langDict={langDict}
      />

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
