import { platformStorage } from './storage';

// Shared per-module session history (escoba piece 3, Miguel's express
// verdict 25 Dec 2026). The breathing and hydro modules kept two
// near-identical history implementations — same load with quarantine,
// same persist with newest-half degradation on quota errors, same
// add/update/remove/clear with a 500-session cap, same dual sync
// events. This factory is that shape, once; each module's history.ts
// is now a thin adapter binding its entry type, storage key and app
// name. Behavior is deliberately unchanged: same keys, same events,
// same fallback messages.

export interface HistoryEntryBase {
  id: string;
  date: string;
}

export interface ModuleHistory<T extends HistoryEntryBase> {
  load: () => T[];
  add: (session: Omit<T, 'id' | 'date'>) => string;
  update: (id: string, updates: Partial<T>) => void;
  remove: (id: string) => void;
  clear: () => void;
  dispatchSync: () => void;
}

const MAX_HISTORY_SESSIONS = 500;

export function createModuleHistory<T extends HistoryEntryBase>(key: string, app: string): ModuleHistory<T> {
  function dispatchSync(): void {
    window.dispatchEvent(new CustomEvent('subapp-sync', { detail: { type: 'history', app } }));
    window.dispatchEvent(new CustomEvent('zen-sync'));
  }

  function load(): T[] {
    const saved = platformStorage.getItem(key);
    if (!saved) return [];
    try {
      const parsed: unknown = JSON.parse(saved);
      if (Array.isArray(parsed)) return parsed as T[];
      throw new Error(`Stored ${key} is not an array`);
    } catch (e) {
      console.error(e);
      try {
        const quarantineKey = `${key}_quarantine`;
        if (!platformStorage.getItem(quarantineKey)) {
          platformStorage.setItem(quarantineKey, saved);
        }
      } catch {
        // Quarantine is best-effort: never throw while recovering.
      }
      return [];
    }
  }

  function persist(sessions: T[]): void {
    try {
      platformStorage.setItem(key, JSON.stringify(sessions));
    } catch (e) {
      try {
        const newestHalf = sessions.slice(0, Math.ceil(sessions.length / 2));
        platformStorage.setItem(key, JSON.stringify(newestHalf));
        console.warn(`Could not persist ${key}; saved only the newest half of the history.`, e);
      } catch {
        console.warn(`Could not persist ${key}; history is kept in memory only.`);
      }
    }
  }

  function save(sessions: T[]): void {
    persist(sessions);
    dispatchSync();
  }

  return {
    load,
    dispatchSync,
    add(session) {
      const id = Date.now().toString();
      const entry = { ...session, id, date: new Date().toISOString() } as T;
      save([entry, ...load()].slice(0, MAX_HISTORY_SESSIONS));
      return id;
    },
    update(id, updates) {
      save(load().map((s) => (s.id === id ? { ...s, ...updates } : s)));
    },
    remove(id) {
      save(load().filter((s) => s.id !== id));
    },
    clear() {
      save([]);
    },
  };
}
