// Persistent key-value storage abstraction with in-memory fallback.

type StorageBackend = Pick<Storage, 'getItem' | 'setItem' | 'removeItem' | 'clear' | 'key' | 'length'>;

class MemoryBackend implements StorageBackend {
  private store = new Map<string, string>();

  getItem(key: string): string | null {
    const value = this.store.get(key);
    return value === undefined ? null : value;
  }
  setItem(key: string, value: string): void {
    this.store.set(String(key), String(value));
  }
  removeItem(key: string): void {
    this.store.delete(String(key));
  }
  clear(): void {
    this.store.clear();
  }
  key(index: number): string | null {
    return Array.from(this.store.keys())[index] ?? null;
  }
  get length(): number {
    return this.store.size;
  }
}

function resolveBackend(): StorageBackend {
  try {
    if (typeof localStorage !== 'undefined' && localStorage !== null) {
      // Probe availability for private browsing mode.
      const probe = '__zen_probe__';
      localStorage.setItem(probe, '1');
      localStorage.removeItem(probe);
      return localStorage as StorageBackend;
    }
  } catch {
    // Fallback to in-memory store if localStorage throws.
  }
  return new MemoryBackend();
}

let backend: StorageBackend | null = null;

function getBackend(): StorageBackend {
  if (!backend) backend = resolveBackend();
  return backend;
}

// Reset storage backend for test isolation.
export function __resetStorageBackend(): void {
  backend = null;
}

// ---------------------------------------------------------------------------
// Legacy key migration (Omega -> Zen clean rename)
// ---------------------------------------------------------------------------

// Storage keys carried the `omega_*` prefix in every release up to v1.0.4.
// On the first start after the rename, each legacy value is copied to its
// `zen_*` key (only when the new key does not exist yet) and the legacy key
// is removed, so existing users keep their history and settings. The copy is
// best-effort per key: a failed write never deletes the legacy value, and a
// second start finds no legacy keys and changes nothing (idempotent).
const LEGACY_KEY_MIGRATIONS: ReadonlyArray<readonly [legacyKey: string, newKey: string]> = [
  ['omega_wimhof_store', 'zen_wimhof_store'],
  ['omega_wimhof_store_prev', 'zen_wimhof_store_prev'],
  ['omega_wimhof_store_quarantine', 'zen_wimhof_store_quarantine'],
  ['omega_pushup_history', 'zen_pushup_history'],
  ['omega_challenge_days', 'zen_challenge_days'],
  ['omega_badges', 'zen_badges'],
  ['omega_language', 'zen_language'],
  ['omega_theme', 'zen_theme'],
  ['omega_zoom', 'zen_zoom'],
  ['omega_cold_pacing', 'zen_cold_pacing'],
];

export function migrateLegacyStorageKeys(): void {
  const store = getBackend();
  for (const [legacyKey, newKey] of LEGACY_KEY_MIGRATIONS) {
    try {
      const legacyValue = store.getItem(legacyKey);
      if (legacyValue === null) continue;
      if (store.getItem(newKey) !== null) continue;
      store.setItem(newKey, legacyValue);
      store.removeItem(legacyKey);
    } catch {
      // Never block app start on a migration failure; the legacy value is
      // left in place so a later start can retry.
    }
  }
}

// This module is evaluated before any hub code reads storage (App.tsx, the
// store service and translations all reach storage through or after it), so
// migrating at module scope guarantees every later read sees `zen_*` keys.
migrateLegacyStorageKeys();

export function storageGetItem(key: string): string | null {
  try {
    return getBackend().getItem(key);
  } catch {
    return null;
  }
}

export function storageSetItem(key: string, value: string): boolean {
  try {
    getBackend().setItem(key, value);
    return true;
  } catch (err: unknown) {
    if ((err as { name?: string })?.name === 'QuotaExceededError') {
      console.warn('Storage quota exceeded for key:', key);
    }
    return false;
  }
}

export function storageRemoveItem(key: string): void {
  try {
    getBackend().removeItem(key);
  } catch {
    // Safe ignore if remove fails.
  }
}

export function storageGetJson<T>(key: string, fallback: T): T {
  try {
    const raw = storageGetItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function storageSetJson(key: string, value: unknown): boolean {
  try {
    return storageSetItem(key, JSON.stringify(value));
  } catch {
    return false;
  }
}

// Storage adapter object.
export const platformStorage = {
  getItem: storageGetItem,
  setItem: storageSetItem,
  removeItem: storageRemoveItem,
  getJson: storageGetJson,
  setJson: storageSetJson,
};
