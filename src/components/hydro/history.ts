import { platformStorage } from '../../platform/storage';
import { computeStreaks } from '../../services/streak';

export interface HydroHistoryEntry {
  id: string;
  date: string;
  rounds: number;
  hotDuration: number;
  coldDuration: number;
  totalColdTime: number;
  totalTime: number;
  waterTemp?: number;
  tempUnit?: 'C' | 'F';
  sensations?: string[];
}

export const HYDRO_HISTORY_KEY = 'hydrocicleHistory';
const MAX_HISTORY_SESSIONS = 500;

export function dispatchHydroSync(): void {
  window.dispatchEvent(new CustomEvent('subapp-sync', { detail: { type: 'history', app: 'hydro' } }));
  window.dispatchEvent(new CustomEvent('zen-sync'));
}

export function loadHydroHistory(): HydroHistoryEntry[] {
  const saved = platformStorage.getItem(HYDRO_HISTORY_KEY);
  if (!saved) return [];
  try {
    const parsed: unknown = JSON.parse(saved);
    if (Array.isArray(parsed)) return parsed as HydroHistoryEntry[];
    throw new Error(`Stored ${HYDRO_HISTORY_KEY} is not an array`);
  } catch (e) {
    console.error(e);
    try {
      const quarantineKey = `${HYDRO_HISTORY_KEY}_quarantine`;
      if (!platformStorage.getItem(quarantineKey)) {
        platformStorage.setItem(quarantineKey, saved);
      }
    } catch {
      // Quarantine is best-effort: never throw while recovering.
    }
    return [];
  }
}

function persistHydroHistory(sessions: HydroHistoryEntry[]): void {
  try {
    platformStorage.setItem(HYDRO_HISTORY_KEY, JSON.stringify(sessions));
  } catch (e) {
    try {
      const newestHalf = sessions.slice(0, Math.ceil(sessions.length / 2));
      platformStorage.setItem(HYDRO_HISTORY_KEY, JSON.stringify(newestHalf));
      console.warn(`Could not persist ${HYDRO_HISTORY_KEY}; saved only the newest half of the history.`, e);
    } catch {
      console.warn(`Could not persist ${HYDRO_HISTORY_KEY}; history is kept in memory only.`);
    }
  }
}

function saveHydroHistory(sessions: HydroHistoryEntry[]): void {
  persistHydroHistory(sessions);
  dispatchHydroSync();
}

export function addHydroSession(session: Omit<HydroHistoryEntry, 'id' | 'date'>): string {
  const id = Date.now().toString();
  const entry: HydroHistoryEntry = { ...session, id, date: new Date().toISOString() };
  saveHydroHistory([entry, ...loadHydroHistory()].slice(0, MAX_HISTORY_SESSIONS));
  return id;
}

export function updateHydroSession(id: string, updates: Partial<HydroHistoryEntry>): void {
  saveHydroHistory(loadHydroHistory().map((s) => (s.id === id ? { ...s, ...updates } : s)));
}

export function removeHydroSession(id: string): void {
  saveHydroHistory(loadHydroHistory().filter((s) => s.id !== id));
}

export function clearHydroHistory(): void {
  saveHydroHistory([]);
}

export function hydroStreaks(history: HydroHistoryEntry[]): { currentStreak: number; longestStreak: number } {
  return computeStreaks(history.map((h) => h.date));
}
