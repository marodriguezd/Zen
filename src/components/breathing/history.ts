import { createModuleHistory } from '../../platform/historyStore';
import { computeStreaks } from '../../services/streak';
import { loadWimHofStore } from '../../services/zenStore';

export interface BreathingHistoryEntry {
  id: string;
  date: string;
  retentionSeconds: number;
  rounds: number;
  speed: string;
  sensations?: string[];
  retentionTimes?: number[];
}

export const BREATHING_HISTORY_KEY = 'bubbleBreathingHistory';

// The shared history shape (load + quarantine, persist with newest-half
// degradation, capped add/update/remove/clear, dual sync events) lives
// in platform/historyStore.ts (escoba piece 3); this module binds it to
// the breathing entry type, key and app name.
const history = createModuleHistory<BreathingHistoryEntry>(BREATHING_HISTORY_KEY, 'bubble');

export const dispatchBreathingSync = history.dispatchSync;
export const loadBreathingHistory = history.load;
export const addBreathingSession = history.add;
export const updateBreathingSession = history.update;
export const removeBreathingSession = history.remove;
export const clearBreathingHistory = history.clear;

export function breathingStreaks(entries: BreathingHistoryEntry[]): { currentStreak: number; longestStreak: number } {
  return computeStreaks(entries.map((h) => h.date));
}

export function historicalBestRetention(): number {
  let best = 0;
  for (const s of loadWimHofStore().breathingHistory) {
    for (const t of s.retentionTimes) best = Math.max(best, t);
  }
  for (const s of loadBreathingHistory()) {
    best = Math.max(best, s.retentionSeconds || 0);
  }
  return best;
}
