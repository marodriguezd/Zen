import { createModuleHistory } from '../../platform/historyStore';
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

// The shared history shape lives in platform/historyStore.ts (escoba
// piece 3); this module binds it to the hydro entry type, key and app
// name.
const history = createModuleHistory<HydroHistoryEntry>(HYDRO_HISTORY_KEY, 'hydro');

export const dispatchHydroSync = history.dispatchSync;
export const loadHydroHistory = history.load;
export const addHydroSession = history.add;
export const updateHydroSession = history.update;
export const removeHydroSession = history.remove;
export const clearHydroHistory = history.clear;

export function hydroStreaks(entries: HydroHistoryEntry[]): { currentStreak: number; longestStreak: number } {
  return computeStreaks(entries.map((h) => h.date));
}
