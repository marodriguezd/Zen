import { platformStorage } from '../../platform/storage';
import { normalizeLanguage } from '../../translations';

export interface HydroConfig {
  hotDuration: number;
  coldDuration: number;
  rounds: number;
  volume: number;
  language: string;
  theme: string;
  preset: string;
}

export const HYDRO_CONFIG_KEY = 'hydrocicleConfig';
export const SAFETY_ACK_KEY = 'zen_safety_ack_cold';

export const DEFAULT_HYDRO_CONFIG: HydroConfig = {
  hotDuration: 120,
  coldDuration: 60,
  rounds: 1,
  volume: 0.5,
  language: 'es',
  theme: 'dark',
  preset: 'standard',
};

// Same defaulting semantics the vendored SettingsContext applied, so a
// config persisted by either implementation loads identically in both.
// Retired fields persisted by older versions (soundscape, removed in
// 1.2.3) are ignored: the loader picks the fields it knows, one by one.
export function loadHydroConfig(): HydroConfig {
  const raw = platformStorage.getJson<Partial<HydroConfig>>(HYDRO_CONFIG_KEY, {});
  const zenLang = platformStorage.getItem('zen_language');
  const zenTheme = platformStorage.getItem('zen_theme');
  const language = raw.language || zenLang;
  return {
    hotDuration: raw.hotDuration !== undefined ? raw.hotDuration : 120,
    coldDuration: raw.coldDuration !== undefined ? raw.coldDuration : 60,
    rounds: raw.rounds || 1,
    volume: raw.volume !== undefined ? raw.volume : 0.5,
    language: language ? normalizeLanguage(language) : 'es',
    theme: raw.theme || zenTheme || 'dark',
    preset: raw.preset || 'standard',
  };
}

export function saveHydroConfig(config: HydroConfig): void {
  platformStorage.setJson(HYDRO_CONFIG_KEY, config);
}

export const HYDRO_PRESETS: Record<string, Pick<HydroConfig, 'hotDuration' | 'coldDuration' | 'rounds'>> = {
  standard: { hotDuration: 120, coldDuration: 60, rounds: 1 },
  extended: { hotDuration: 300, coldDuration: 120, rounds: 1 },
  coldshock: { hotDuration: 0, coldDuration: 180, rounds: 1 },
};

export function estimateHydroTime(config: HydroConfig): string {
  const totalSeconds = config.rounds * (config.hotDuration + config.coldDuration);
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return s > 0 ? `~${m}m ${s}s` : `~${m}m`;
}
