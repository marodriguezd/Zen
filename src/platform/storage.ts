// Persistent key-value storage: synchronous facade, two backing layers.
//
// The facade (storageGetItem / storageSetItem / storageRemoveItem / the
// JSON helpers / platformStorage) is synchronous and its signatures never
// change, because every consumer (zenStore, the breathing/hydro configs
// and histories, the hub) reads and writes inline. Behind it:
//
// 1. The sync layer — localStorage with an in-memory fallback, resolved
//    lazily exactly as this module always behaved. It is the only layer
//    until initStorage() runs, and the permanent layer wherever the
//    Preferences plugin cannot answer (Node test harnesses, exotic
//    runtimes): in that mode the facade is a pass-through to the sync
//    backend, byte for byte the pre-Preferences behaviour.
//
// 2. The Preferences layer — @capacitor/preferences, the platform store
//    the Capacitor skill prescribes (Android SharedPreferences; the OS
//    cannot evict it the way it can evict WebView localStorage).
//    initStorage() — awaited by main.tsx before the first render —
//    hydrates an in-memory cache from the plugin, migrates the app's
//    existing localStorage data into it (see the migration rules below)
//    and flips the facade to cache-backed mode: reads hit the cache,
//    writes update the cache instantly and write through to the plugin
//    on a serialized async queue. A failed write-through is logged and
//    the cache stays authoritative for the session; nothing ever blocks
//    a read on the plugin.
//
// The plugin is loaded with a dynamic import on purpose: this module
// must stay import-free at the top level so the test suites can
// transpile and require it standalone in Node, where the plugin package
// is not resolvable and must never be touched.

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

// ---------------------------------------------------------------------------
// Sync layer (localStorage -> memory), as before.
// ---------------------------------------------------------------------------

let syncBackend: StorageBackend | null = null;
let syncBackendIsLocalStorage = false;

function getSyncBackend(): StorageBackend {
  if (syncBackend) return syncBackend;
  try {
    if (typeof localStorage !== 'undefined' && localStorage !== null) {
      // Probe availability for private browsing mode.
      const probe = '__zen_probe__';
      localStorage.setItem(probe, '1');
      localStorage.removeItem(probe);
      syncBackend = localStorage as StorageBackend;
      syncBackendIsLocalStorage = true;
      return syncBackend;
    }
  } catch {
    // Fallback to in-memory store if localStorage throws.
  }
  syncBackend = new MemoryBackend();
  syncBackendIsLocalStorage = false;
  return syncBackend;
}

// ---------------------------------------------------------------------------
// Preferences layer (hydrated cache + serialized write-through).
// ---------------------------------------------------------------------------

// Structural view of the plugin, so this module needs no static import
// of @capacitor/preferences (see the header note).
interface PreferencesPlugin {
  get(options: { key: string }): Promise<{ value: string | null }>;
  set(options: { key: string; value: string }): Promise<void>;
  remove(options: { key: string }): Promise<void>;
  keys(): Promise<{ keys: string[] }>;
}

let preferences: PreferencesPlugin | null = null;
let cache: Map<string, string> | null = null;
let preferencesActive = false;
let initPromise: Promise<void> | null = null;
let writeChain: Promise<void> = Promise.resolve();

function enqueuePreferenceWrite(op: (prefs: PreferencesPlugin) => Promise<void>): void {
  const prefs = preferences;
  if (!prefs) return;
  writeChain = writeChain
    .then(() => op(prefs))
    .catch((err: unknown) => {
      // A failed write-through never surfaces to callers: the cache holds
      // the value for the rest of the session and the next write retries
      // the plugin with a fresh operation.
      console.warn('Preferences write failed; the in-memory cache remains authoritative:', err);
    });
}

// Reset storage state for test isolation.
export function __resetStorageBackend(): void {
  syncBackend = null;
  syncBackendIsLocalStorage = false;
  preferences = null;
  cache = null;
  preferencesActive = false;
  initPromise = null;
  writeChain = Promise.resolve();
}

// ---------------------------------------------------------------------------
// Legacy localStorage -> Preferences migration (first start after update)
// ---------------------------------------------------------------------------

// App-owned keys outside the zen_*/omega_* prefixes: the vendored
// sub-apps' config/history keys, which predate the zen_ naming.
const EXTRA_APP_KEYS: ReadonlySet<string> = new Set([
  'bubbleBreathingConfig',
  'bubbleBreathingHistory',
  'hydrocicleConfig',
  'hydrocicleHistory',
]);

function isAppStorageKey(key: string): boolean {
  return key.startsWith('zen_') || key.startsWith('omega_') || EXTRA_APP_KEYS.has(key);
}

// FACT the migration is built on (verified in the installed
// @capacitor/preferences@9.0.2, dist/esm/web.js): the web implementation
// stores values in window.localStorage under keys prefixed with the
// plugin group — 'CapacitorStorage.' by default — and the native
// implementation uses the platform store (Android SharedPreferences).
// In BOTH cases a Preferences entry never lives under the plain legacy
// key, so removing a legacy localStorage key after a verified copy can
// never delete the Preferences value. The hard rule is still enforced
// literally: a legacy key is removed only after Preferences reads the
// copied value back, the removal is re-verified afterwards, and any
// surprise restores the value (and keeps the legacy copy) instead of
// losing data. The migration is per-key best-effort and idempotent: a
// failed copy leaves the legacy value in place for the next start.
async function migrateLocalStorageToPreferences(
  prefs: PreferencesPlugin,
  sync: StorageBackend,
  hydrated: Map<string, string>,
): Promise<void> {
  const legacyKeys: string[] = [];
  for (let i = 0; i < sync.length; i++) {
    const key = sync.key(i);
    if (key !== null && isAppStorageKey(key)) legacyKeys.push(key);
  }
  for (const key of legacyKeys) {
    try {
      const value = sync.getItem(key);
      if (value === null) continue;
      if (!hydrated.has(key)) {
        await prefs.set({ key, value });
        const check = await prefs.get({ key });
        if (check.value !== value) continue; // Not verified: keep the legacy copy, retry next start.
        hydrated.set(key, value);
      }
      sync.removeItem(key);
      const after = await prefs.get({ key });
      if (after.value !== value) {
        // Cannot happen with the prefixed/native stores above; restore
        // rather than ever lose the value.
        await prefs.set({ key, value });
        try {
          sync.setItem(key, value);
        } catch {
          // Best effort: the Preferences copy above is already restored.
        }
        console.warn('Storage migration: value missing after legacy cleanup, restored:', key);
      }
    } catch {
      // Never block app start on a migration failure; the legacy value
      // is left in place so a later start can retry.
    }
  }
}

// ---------------------------------------------------------------------------
// Hydration: Preferences -> cache, then migration, then the facade flips.
// ---------------------------------------------------------------------------

async function doInitStorage(): Promise<void> {
  let prefs: PreferencesPlugin;
  try {
    const mod = await import('@capacitor/preferences');
    prefs = mod.Preferences as unknown as PreferencesPlugin;
  } catch {
    // Plugin not resolvable (Node tests, exotic runtimes): the sync
    // layer stays in charge, exactly as before this migration existed.
    return;
  }
  try {
    // Probe + hydrate. The plugin store is app-dedicated (native group /
    // web prefix), so every key it reports belongs to the app.
    const { keys } = await prefs.keys();
    const hydrated = new Map<string, string>();
    for (const key of keys) {
      const { value } = await prefs.get({ key });
      if (value !== null) hydrated.set(key, value);
    }
    // Existing localStorage data survives the switch: copy it up before
    // the facade flips (only a real localStorage has anything to copy;
    // the memory fallback holds nothing persistent).
    const sync = getSyncBackend();
    if (syncBackendIsLocalStorage) {
      await migrateLocalStorageToPreferences(prefs, sync, hydrated);
    }
    cache = hydrated;
    preferences = prefs;
    preferencesActive = true;
    // The omega_* -> zen_* rename now runs over the hydrated cache, so
    // legacy keys that only ever existed in Preferences are renamed too;
    // its writes go through the facade and persist via the write queue.
    migrateLegacyStorageKeys();
  } catch (err: unknown) {
    // Any failure leaves the facade on the sync layer, untouched: the
    // app starts exactly as it did before this migration existed, and
    // the next start retries hydration from scratch.
    console.warn('Preferences hydration failed; staying on the sync storage layer:', err);
  }
}

// Hydrate the Preferences layer. Awaited by main.tsx before the first
// render; safe to call again (the same promise is returned). Never
// rejects: every failure mode degrades to the sync layer.
export function initStorage(): Promise<void> {
  if (!initPromise) initPromise = doInitStorage();
  return initPromise;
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
  for (const [legacyKey, newKey] of LEGACY_KEY_MIGRATIONS) {
    try {
      const legacyValue = storageGetItem(legacyKey);
      if (legacyValue === null) continue;
      if (storageGetItem(newKey) !== null) continue;
      if (storageSetItem(newKey, legacyValue)) {
        storageRemoveItem(legacyKey);
      }
    } catch {
      // Never block app start on a migration failure; the legacy value is
      // left in place so a later start can retry.
    }
  }
}

// This module is evaluated before any hub code reads storage (App.tsx, the
// store service and translations all reach storage through or after it), so
// migrating at module scope guarantees every later read on the sync layer
// sees `zen_*` keys. initStorage() repeats the pass over the hydrated
// Preferences cache for keys that live only there.
migrateLegacyStorageKeys();

export function storageGetItem(key: string): string | null {
  try {
    if (preferencesActive && cache) {
      const value = cache.get(key);
      return value === undefined ? null : value;
    }
    return getSyncBackend().getItem(key);
  } catch {
    return null;
  }
}

export function storageSetItem(key: string, value: string): boolean {
  if (preferencesActive && cache) {
    // The cache accepts the write instantly; persistence to Preferences
    // happens on the serialized queue and its failure is logged there,
    // never reported as a synchronous failure the caller cannot act on.
    cache.set(String(key), String(value));
    const stored = String(value);
    enqueuePreferenceWrite((prefs) => prefs.set({ key, value: stored }));
    return true;
  }
  try {
    getSyncBackend().setItem(key, value);
    return true;
  } catch (err: unknown) {
    if ((err as { name?: string })?.name === 'QuotaExceededError') {
      console.warn('Storage quota exceeded for key:', key);
    }
    return false;
  }
}

export function storageRemoveItem(key: string): void {
  if (preferencesActive && cache) {
    cache.delete(key);
    enqueuePreferenceWrite((prefs) => prefs.remove({ key }));
    return;
  }
  try {
    getSyncBackend().removeItem(key);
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
