import { platformStorage } from '../../platform/storage';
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
const MAX_HISTORY_SESSIONS = 500;

export function dispatchBreathingSync(): void {
  window.dispatchEvent(new CustomEvent('subapp-sync', { detail: { type: 'history', app: 'bubble' } }));
  window.dispatchEvent(new CustomEvent('zen-sync'));
}

export function loadBreathingHistory(): BreathingHistoryEntry[] {
  const saved = platformStorage.getItem(BREATHING_HISTORY_KEY);
  if (!saved) return [];
  try {
    const parsed: unknown = JSON.parse(saved);
    if (Array.isArray(parsed)) return parsed as BreathingHistoryEntry[];
    throw new Error(`Stored ${BREATHING_HISTORY_KEY} is not an array`);
  } catch (e) {
    console.error(e);
    try {
      const quarantineKey = `${BREATHING_HISTORY_KEY}_quarantine`;
      if (!platformStorage.getItem(quarantineKey)) {
        platformStorage.setItem(quarantineKey, saved);
      }
    } catch {
      // Quarantine is best-effort: never throw while recovering.
    }
    return [];
  }
}

function persistBreathingHistory(sessions: BreathingHistoryEntry[]): void {
  try {
    platformStorage.setItem(BREATHING_HISTORY_KEY, JSON.stringify(sessions));
  } catch (e) {
    try {
      const newestHalf = sessions.slice(0, Math.ceil(sessions.length / 2));
      platformStorage.setItem(BREATHING_HISTORY_KEY, JSON.stringify(newestHalf));
      console.warn(`Could not persist ${BREATHING_HISTORY_KEY}; saved only the newest half of the history.`, e);
    } catch {
      console.warn(`Could not persist ${BREATHING_HISTORY_KEY}; history is kept in memory only.`);
    }
  }
}

function saveBreathingHistory(sessions: BreathingHistoryEntry[]): void {
  persistBreathingHistory(sessions);
  dispatchBreathingSync();
}

export function addBreathingSession(session: Omit<BreathingHistoryEntry, 'id' | 'date'>): string {
  const id = Date.now().toString();
  const entry: BreathingHistoryEntry = { ...session, id, date: new Date().toISOString() };
  saveBreathingHistory([entry, ...loadBreathingHistory()].slice(0, MAX_HISTORY_SESSIONS));
  return id;
}

export function updateBreathingSession(id: string, updates: Partial<BreathingHistoryEntry>): void {
  saveBreathingHistory(loadBreathingHistory().map((s) => (s.id === id ? { ...s, ...updates } : s)));
}

export function removeBreathingSession(id: string): void {
  saveBreathingHistory(loadBreathingHistory().filter((s) => s.id !== id));
}

export function clearBreathingHistory(): void {
  saveBreathingHistory([]);
}

export function breathingStreaks(history: BreathingHistoryEntry[]): { currentStreak: number; longestStreak: number } {
  return computeStreaks(history.map((h) => h.date));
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
