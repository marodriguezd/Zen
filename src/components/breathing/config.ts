import { formatEstimatedDuration } from '../../lib/format';
import { platformStorage } from '../../platform/storage';
import { normalizeLanguage } from '../../translations';

export interface BreathingConfig {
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

export const BREATHING_CONFIG_KEY = 'bubbleBreathingConfig';
export const SAFETY_ACK_KEY = 'zen_safety_ack_breathing';

export const DEFAULT_BREATHING_CONFIG: BreathingConfig = {
  speed: 'standard',
  customTime: 3.0,
  rounds: 3,
  breaths: 30,
  volume: 0.5,
  soundscape: 'none',
  language: 'es',
  theme: 'dark',
  targetRetentionSec: 0,
  recoveryDurationSec: 15,
};

// Same defaulting semantics the vendored SettingsContext applied, so a
// config persisted by either implementation loads identically in both.
export function loadBreathingConfig(): BreathingConfig {
  const raw = platformStorage.getJson<Partial<BreathingConfig>>(BREATHING_CONFIG_KEY, {});
  const zenLang = platformStorage.getItem('zen_language');
  const zenTheme = platformStorage.getItem('zen_theme');
  const language = raw.language || zenLang;
  return {
    speed: raw.speed || 'standard',
    customTime: raw.customTime || 3.0,
    rounds: raw.rounds || 3,
    breaths: raw.breaths || 30,
    volume: raw.volume !== undefined ? raw.volume : 0.5,
    soundscape: raw.soundscape || 'none',
    language: language ? normalizeLanguage(language) : 'es',
    theme: raw.theme || zenTheme || 'dark',
    targetRetentionSec: raw.targetRetentionSec || 0,
    recoveryDurationSec: raw.recoveryDurationSec !== undefined ? raw.recoveryDurationSec : 15,
  };
}

export function saveBreathingConfig(config: BreathingConfig): void {
  platformStorage.setJson(BREATHING_CONFIG_KEY, config);
}

export const SPEED_SETTINGS: Record<string, { inhale: number; exhale: number }> = {
  slow: { inhale: 2300, exhale: 1700 },
  standard: { inhale: 1850, exhale: 1350 },
  fast: { inhale: 1350, exhale: 950 },
};

export function getBreathTiming(totalMs: number): { inhale: number; exhale: number } {
  const inhale = totalMs * 0.6;
  return { inhale: Math.round(inhale), exhale: Math.round(totalMs - inhale) };
}

export function getConfigTimings(config: BreathingConfig): { inhale: number; exhale: number } {
  if (config.speed === 'custom') return getBreathTiming(config.customTime * 1000);
  return SPEED_SETTINGS[config.speed] || SPEED_SETTINGS.standard;
}

export function estimateSessionTime(config: BreathingConfig): string {
  if (config.rounds === 11) return '∞';
  const { inhale, exhale } = getConfigTimings(config);
  const totalSeconds = config.rounds * (config.breaths * ((inhale + exhale) / 1000) + 90);
  return formatEstimatedDuration(totalSeconds);
}
