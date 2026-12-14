import React, { createContext, useState, useEffect, useContext } from 'react';

export interface AppConfig {
  speed: string;
  customTime: number;
  rounds: number;
  breaths: number;
  volume: number;
  soundscape: string;
  language: string;
  theme: string;
  targetRetentionSec: number;
  recoveryDurationSec: number;
}

interface SettingsState {
  config: AppConfig;
  updateConfig: (updates: Partial<AppConfig>) => void;
}

// Closed language set: exactly ES, EN, DE, FR, IT and Simplified ZH.
// A persisted language outside the set (e.g. a removed locale) falls
// back to English instead of breaking the UI.
const SUPPORTED_LANGUAGES = ['es', 'en', 'fr', 'de', 'it', 'zh'];
const normalizeLanguage = (lang: string | null | undefined): string =>
  lang && SUPPORTED_LANGUAGES.includes(lang) ? lang : 'en';
const resolveLanguage = (lang: string | null | undefined): string =>
  lang ? normalizeLanguage(lang) : 'es';

export const SettingsContext = createContext<SettingsState | null>(null);

export const SettingsProvider = ({ children }: { children: React.ReactNode }) => {
  const [config, setConfig] = useState<AppConfig>(() => {
    const saved = localStorage.getItem('bubbleBreathingConfig');
    const zenLang = localStorage.getItem('zen_language');
    const zenTheme = localStorage.getItem('zen_theme');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return {
          speed: parsed.speed || 'standard',
          customTime: parsed.customTime || 3.0,
          rounds: parsed.rounds || 3,
          breaths: parsed.breaths || 30,
          volume: parsed.volume !== undefined ? parsed.volume : 0.5,
          soundscape: parsed.soundscape || 'none',
          language: resolveLanguage(parsed.language || zenLang),
          theme: parsed.theme || zenTheme || 'dark',
          targetRetentionSec: parsed.targetRetentionSec || 0,
          recoveryDurationSec: parsed.recoveryDurationSec !== undefined ? parsed.recoveryDurationSec : 15
        };
      } catch (e) {
        console.error(e);
      }
    }
    return {
      speed: 'standard',
      customTime: 3.0,
      rounds: 3,
      breaths: 30,
      volume: 0.5,
      soundscape: 'none',
      language: resolveLanguage(zenLang),
      theme: zenTheme || 'dark',
      targetRetentionSec: 0,
      recoveryDurationSec: 15
    };
  });

  const updateConfig = (updates: Partial<AppConfig>) => {
    setConfig(prev => {
      const next = { ...prev, ...updates };
      if (updates.language) {
        next.language = normalizeLanguage(updates.language);
        try {
          localStorage.setItem('zen_language', next.language);
        } catch (e) {
          console.warn('Could not persist zen_language; language is kept in memory only.', e);
        }
        window.dispatchEvent(new CustomEvent('subapp-sync', { detail: { language: next.language } }));
      }
      if (updates.theme) {
        try {
          localStorage.setItem('zen_theme', updates.theme);
        } catch (e) {
          console.warn('Could not persist zen_theme; theme is kept in memory only.', e);
        }
        window.dispatchEvent(new CustomEvent('subapp-sync', { detail: { theme: updates.theme } }));
      }
      return next;
    });
  };

  useEffect(() => {
    const handleSync = () => {
      const zenLang = localStorage.getItem('zen_language');
      const zenTheme = localStorage.getItem('zen_theme');
      setConfig(prev => {
        const nextLang = zenLang ? normalizeLanguage(zenLang) : prev.language;
        const nextTheme = zenTheme || prev.theme;
        if (nextLang !== prev.language || nextTheme !== prev.theme) {
          return { ...prev, language: nextLang, theme: nextTheme };
        }
        return prev;
      });
    };

    window.addEventListener('zen-sync', handleSync);
    window.addEventListener('storage', handleSync);
    return () => {
      window.removeEventListener('zen-sync', handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, []);

  useEffect(() => {
    // Protected persist (audit V-02): a full quota must not throw
    // inside the effect; the config keeps living in memory.
    try {
      localStorage.setItem('bubbleBreathingConfig', JSON.stringify(config));
    } catch (e) {
      console.warn('Could not persist bubbleBreathingConfig; config is kept in memory only.', e);
    }
    document.documentElement.setAttribute('data-theme', config.theme);
  }, [config]);

  return (
    <SettingsContext.Provider value={{ config, updateConfig }}>
      {children}
    </SettingsContext.Provider>
  );
};

export const useSettings = () => {
  const context = useContext(SettingsContext);
  if (!context) throw new Error('useSettings must be used within SettingsProvider');
  return context;
};

