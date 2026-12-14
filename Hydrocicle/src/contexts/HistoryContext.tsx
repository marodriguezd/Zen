import React, { createContext, useState, useEffect, useContext } from 'react';
import { computeStreaks } from '../utils/streak';

export interface SessionHistory {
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

export interface HistoryState {
  history: SessionHistory[];
  currentStreak: number;
  longestStreak: number;
  addSession: (session: Omit<SessionHistory, 'id' | 'date'>) => string;
  updateSession: (id: string, updates: Partial<SessionHistory>) => void;
  removeSession: (id: string) => void;
  clearHistory: () => void;
}

export const HistoryContext = createContext<HistoryState | null>(null);

const HISTORY_KEY = 'hydrocicleHistory';

// History cap (audit V-02): this vendored history is a local,
// newest-first convenience list; the hub store keeps the long-term
// aggregate. Keep at most the 500 most recent sessions so the
// persisted payload cannot grow without bound toward the
// localStorage quota.
const MAX_HISTORY_SESSIONS = 500;

// Protected load (mandatory per AGENTS.md §4.7, same pattern as
// SettingsContext): a corrupt or non-array payload must never crash
// the provider during render. The raw payload is quarantined under
// `<key>_quarantine` (first copy only) before falling back to an
// empty history.
const loadHistory = (): SessionHistory[] => {
  const saved = localStorage.getItem(HISTORY_KEY);
  if (!saved) return [];
  try {
    const parsed = JSON.parse(saved);
    if (Array.isArray(parsed)) return parsed;
    throw new Error(`Stored ${HISTORY_KEY} is not an array`);
  } catch (e) {
    console.error(e);
    try {
      const quarantineKey = `${HISTORY_KEY}_quarantine`;
      if (!localStorage.getItem(quarantineKey)) {
        localStorage.setItem(quarantineKey, saved);
      }
    } catch {
      // Quarantine is best-effort: never throw while recovering.
    }
    return [];
  }
};

// Protected persist (audit V-02): an unguarded setItem throws
// QuotaExceededError inside the effect once storage is full, on every
// history change, and the failure is silent. Degrade gracefully
// instead: retry once with the newest half of the history, and if
// that still fails, warn and keep running on the in-memory state —
// never an uncaught error, never a loss without a trace.
const persistHistory = (sessions: SessionHistory[]) => {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(sessions));
  } catch (e) {
    try {
      const newestHalf = sessions.slice(0, Math.ceil(sessions.length / 2));
      localStorage.setItem(HISTORY_KEY, JSON.stringify(newestHalf));
      console.warn(`Could not persist ${HISTORY_KEY}; saved only the newest half of the history.`, e);
    } catch {
      console.warn(`Could not persist ${HISTORY_KEY}; history is kept in memory only.`);
    }
  }
};

export const HistoryProvider = ({ children }: { children: React.ReactNode }) => {
  const [history, setHistory] = useState<SessionHistory[]>(loadHistory);

  const [currentStreak, setCurrentStreak] = useState(0);
  const [longestStreak, setLongestStreak] = useState(0);

  useEffect(() => {
    persistHistory(history);
    window.dispatchEvent(new CustomEvent('subapp-sync', { detail: { type: 'history', app: 'hydro' } }));
    window.dispatchEvent(new CustomEvent('zen-sync'));
    
    // Calculate streaks by civil days (see utils/streak.ts): equivalent to
    // the hub's computeStoreStreak and safe across DST transitions.
    const { currentStreak: current, longestStreak: longest } = computeStreaks(history.map(h => h.date));
    setCurrentStreak(current);
    setLongestStreak(longest);

  }, [history]);

  const addSession = (session: Omit<SessionHistory, 'id' | 'date'>): string => {
    const id = Date.now().toString();
    const newSession: SessionHistory = {
      ...session,
      id,
      date: new Date().toISOString(),
    };
    setHistory(prev => [newSession, ...prev].slice(0, MAX_HISTORY_SESSIONS));
    return id;
  };

  const updateSession = (id: string, updates: Partial<SessionHistory>) => {
    setHistory(prev => {
      const updated = prev.map(s => s.id === id ? { ...s, ...updates } : s);
      try {
        const store = JSON.parse(localStorage.getItem('zen_wimhof_store') || '{}');
        if (store.coldHistory) {
          const match = store.coldHistory.find((c: any) => c.id === id || c.id === `hc-${id}`);
          if (match) {
            if (updates.waterTemp !== undefined) match.waterTemp = updates.waterTemp;
            if (updates.tempUnit !== undefined) match.tempUnit = updates.tempUnit;
            localStorage.setItem('zen_wimhof_store', JSON.stringify(store));
            window.dispatchEvent(new CustomEvent('zen-store-update'));
          }
        }
      } catch (e) {}
      return updated;
    });
  };

  const removeSession = (id: string) => {
    setHistory(prev => prev.filter(session => session.id !== id));
  };

  const clearHistory = () => {
    setHistory([]);
    setCurrentStreak(0);
    setLongestStreak(0);
  };

  return (
    <HistoryContext.Provider value={{ history, currentStreak, longestStreak, addSession, updateSession, removeSession, clearHistory }}>
      {children}
    </HistoryContext.Provider>
  );
};

export const useHistory = () => {
  const context = useContext(HistoryContext);
  if (!context) throw new Error('useHistory must be used within HistoryProvider');
  return context;
};
