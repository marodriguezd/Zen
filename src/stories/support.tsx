// Soporte compartido del catálogo de Storybook (pasada @PREVIEW).
//
// Las stories renderizan las pantallas reales de la app; este módulo
// aporta lo que el shell aporta en producción: el diccionario fusionado
// en español (`langDict`, construido igual que en App.tsx), objetos
// `session` representativos para las pantallas de sesión (que son
// presentacionales sobre ese objeto) y un perfil demo sembrado en el
// almacén real (la fachada de storage sobre localStorage del iframe)
// para las pantallas de datos. Nada de esto forma parte del bundle de
// la app: las stories no son alcanzables desde main.tsx.
import type { Decorator } from '@storybook/react-vite';
import type { ReactNode } from 'react';
import { DEFAULT_BREATHING_CONFIG } from '../components/breathing/config';
import { BREATHING_HISTORY_KEY, type BreathingHistoryEntry } from '../components/breathing/history';
import { BreathingSessionHeader } from '../components/breathing/BreathingSessionHeader';
import type { BreathingSession } from '../components/breathing/useBreathingSession';
import { DEFAULT_HYDRO_CONFIG } from '../components/hydro/config';
import { HYDRO_HISTORY_KEY, type HydroHistoryEntry } from '../components/hydro/history';
import type { HydroSession } from '../components/hydro/useHydroSession';
import { platformStorage } from '../platform/storage';
import { loadWimHofStore, STORE_VERSION } from '../services/zenStore';
import { HUB_TRANSLATIONS, initAllTranslations } from '../translations';

initAllTranslations();

/** El diccionario que App.tsx pasa a cada pantalla (`HUB_TRANSLATIONS[lang]`), en español. */
export const esDict: Record<string, string> = HUB_TRANSLATIONS.es;

const noop = (): void => {};

/** Objeto session de respiración completo y quieto (sin temporizadores: la pantalla es la foto). */
export function makeBreathingSession(overrides: Partial<BreathingSession> = {}): BreathingSession {
  return {
    config: { ...DEFAULT_BREATHING_CONFIG },
    phase: 'idle',
    currentRound: 1,
    currentBreath: 0,
    retentionTime: 0,
    isPlaying: false,
    isPaused: false,
    breathSubPhase: 'idle',
    recoverySubPhase: 'idle',
    roundResults: [],
    isNewPb: false,
    recoveryDisplay: 3,
    recoveryProgress: 0,
    sessionDuration: null,
    savedSessionId: null,
    start: noop,
    togglePause: noop,
    resetSession: noop,
    skipToRetention: noop,
    finishRetention: noop,
    finishRecovery: noop,
    finishEarly: noop,
    showStats: noop,
    hideStats: noop,
    ...overrides,
  };
}

/** Objeto session de frío completo y quieto, espejo del de respiración. */
export function makeHydroSession(overrides: Partial<HydroSession> = {}): HydroSession {
  return {
    config: { ...DEFAULT_HYDRO_CONFIG },
    phase: 'idle',
    currentRound: 1,
    timeLeft: 0,
    isPlaying: false,
    roundResults: [],
    savedSessionId: null,
    start: noop,
    stopSession: noop,
    skipPhase: noop,
    finishEarly: noop,
    togglePlaying: noop,
    resetSession: noop,
    showStats: noop,
    hideStats: noop,
    ...overrides,
  };
}

/** Composición real de BreathingApp: cabecera de sesión + pantalla en el área flexible. */
export function BreathingFrame({ session, children }: { session: BreathingSession; children: ReactNode }) {
  return (
    <div className="flex h-full flex-col">
      <BreathingSessionHeader session={session} langDict={esDict} />
      <div className="min-h-0 flex-1">{children}</div>
    </div>
  );
}

/** Composición real de HydroApp: la pantalla ocupa el área flexible, sin cabecera propia. */
export function HydroFrame({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-full flex-col">
      <div className="min-h-0 flex-1">{children}</div>
    </div>
  );
}

const DAY_MS = 86_400_000;

function daysAgoAt(daysAgo: number, hour: number, minute = 0): number {
  const d = new Date();
  d.setHours(hour, minute, 0, 0);
  return d.getTime() - daysAgo * DAY_MS;
}

const PROFILE_KEYS = [
  'zen_wimhof_store',
  'zen_wimhof_store_prev',
  'bubbleBreathingHistory',
  'hydrocicleHistory',
  'zen_pushup_history',
  'zen_challenge_days',
  'zen_badges',
  'bubbleBreathingConfig',
  'hydrocicleConfig',
  'zen_safety_ack_breathing',
  'zen_safety_ack_cold',
  'zen_safety_ack_pushups',
  'zen_language',
  'zen_theme',
  'zen_zoom',
] as const;

/** Deja el almacén como el de un usuario que nunca ha abierto la app. */
export function clearDemoProfile(): void {
  for (const key of PROFILE_KEYS) {
    platformStorage.removeItem(key);
  }
}

export interface DemoProfileOptions {
  /** Si es false, los avisos de seguridad quedan sin aceptar (primera vez). */
  safetyAcks?: boolean;
}

/**
 * Siembra un perfil demo reconocible (ids `demo-*`): racha de 3 días,
 * sesiones de respiración y frío recientes, 6 días del reto completados,
 * 4 insignias desbloqueadas y las configuraciones por defecto de la app.
 */
export function seedDemoProfile(options: DemoProfileOptions = {}): void {
  const { safetyAcks = true } = options;
  clearDemoProfile();
  // Las definiciones (días del reto e insignias) salen del propio store
  // por defecto: la siembra solo añade historial y desbloqueos encima.
  const base = loadWimHofStore();
  platformStorage.setJson('zen_wimhof_store', {
    version: STORE_VERSION,
    breathingHistory: [
      {
        id: 'demo-breathing-1',
        date: daysAgoAt(0, 7, 45),
        rounds: 3,
        retentionTimes: [95, 110, 132],
        totalRetentionTime: 337,
        breathsPerRound: 30,
        pace: 'standard',
      },
      {
        id: 'demo-breathing-2',
        date: daysAgoAt(1, 7, 50),
        rounds: 3,
        retentionTimes: [88, 101, 118],
        totalRetentionTime: 307,
        breathsPerRound: 30,
        pace: 'standard',
      },
      {
        id: 'demo-breathing-3',
        date: daysAgoAt(2, 8, 5),
        rounds: 3,
        retentionTimes: [80, 97, 105],
        totalRetentionTime: 282,
        breathsPerRound: 30,
        pace: 'standard',
      },
    ],
    coldHistory: [
      {
        id: 'demo-cold-1',
        date: daysAgoAt(0, 7, 55),
        type: 'challenge',
        totalColdTime: 36,
        totalWarmTime: 0,
        challengeDay: 6,
      },
      {
        id: 'demo-cold-2',
        date: daysAgoAt(1, 8, 10),
        type: 'free_shower',
        totalColdTime: 60,
        totalWarmTime: 120,
      },
      {
        id: 'demo-cold-3',
        date: daysAgoAt(3, 8, 0),
        type: 'contrast',
        totalColdTime: 90,
        totalWarmTime: 180,
        rounds: 2,
        waterTemp: 12,
        tempUnit: 'C',
      },
    ],
    pushUpHistory: [{ id: 'demo-pushup-1', date: daysAgoAt(1, 9, 0), pushUps: 14, retentionSeconds: 88 }],
    challengeDays: base.challengeDays.map((day) =>
      day.day <= 6
        ? { ...day, completed: true, completedAt: daysAgoAt(6 - day.day, 7, 55), actualSec: day.targetSec + 6 }
        : day,
    ),
    badges: base.badges.map((badge) =>
      ['first_breath', 'first_ice', 'retention_2m', 'challenge_week1'].includes(badge.id)
        ? { ...badge, unlocked: true, unlockedAt: daysAgoAt(1, 9, 0) }
        : badge,
    ),
  });

  const breathingEntries: BreathingHistoryEntry[] = [
    {
      id: 'demo-breathing-1',
      date: new Date(daysAgoAt(0, 7, 45)).toISOString(),
      retentionSeconds: 337,
      rounds: 3,
      speed: 'standard',
      retentionTimes: [95, 110, 132],
    },
    {
      id: 'demo-breathing-2',
      date: new Date(daysAgoAt(1, 7, 50)).toISOString(),
      retentionSeconds: 307,
      rounds: 3,
      speed: 'standard',
      retentionTimes: [88, 101, 118],
    },
    {
      id: 'demo-breathing-3',
      date: new Date(daysAgoAt(2, 8, 5)).toISOString(),
      retentionSeconds: 282,
      rounds: 3,
      speed: 'standard',
      retentionTimes: [80, 97, 105],
    },
  ];
  platformStorage.setJson(BREATHING_HISTORY_KEY, breathingEntries);

  const hydroEntries: HydroHistoryEntry[] = [
    {
      id: 'demo-cold-1',
      date: new Date(daysAgoAt(0, 7, 55)).toISOString(),
      rounds: 1,
      hotDuration: 0,
      coldDuration: 36,
      totalColdTime: 36,
      totalTime: 36,
    },
    {
      id: 'demo-cold-2',
      date: new Date(daysAgoAt(1, 8, 10)).toISOString(),
      rounds: 1,
      hotDuration: 120,
      coldDuration: 60,
      totalColdTime: 60,
      totalTime: 180,
    },
    {
      id: 'demo-cold-3',
      date: new Date(daysAgoAt(3, 8, 0)).toISOString(),
      rounds: 2,
      hotDuration: 180,
      coldDuration: 90,
      totalColdTime: 90,
      totalTime: 270,
      waterTemp: 12,
      tempUnit: 'C',
    },
  ];
  platformStorage.setJson(HYDRO_HISTORY_KEY, hydroEntries);

  platformStorage.setJson('bubbleBreathingConfig', { ...DEFAULT_BREATHING_CONFIG });
  platformStorage.setJson('hydrocicleConfig', { ...DEFAULT_HYDRO_CONFIG });
  if (safetyAcks) {
    platformStorage.setItem('zen_safety_ack_breathing', 'true');
    platformStorage.setItem('zen_safety_ack_cold', 'true');
    platformStorage.setItem('zen_safety_ack_pushups', 'true');
  }
  platformStorage.setItem('zen_language', 'es');
  platformStorage.setItem('zen_theme', 'dark');
}

/** Decorator: la story se monta sobre el perfil demo (usuario que ya usa la app). */
export const withDemoProfile: Decorator = (Story) => {
  seedDemoProfile();
  return <Story />;
};

/** Decorator: perfil demo pero con los avisos de seguridad sin aceptar (primera vez). */
export const withPendingSafetyProfile: Decorator = (Story) => {
  seedDemoProfile({ safetyAcks: false });
  return <Story />;
};

/** Decorator: almacén vacío, el estado de un primer arranque. */
export const withEmptyProfile: Decorator = (Story) => {
  clearDemoProfile();
  return <Story />;
};
