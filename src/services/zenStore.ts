// Unified offline-first store for sessions, challenge progression, and badges.
//
// Block 1 (safe persistence) hardening notes:
// - Every byte that comes back from storage or from an imported backup is
//   treated as untrusted: records are sanitized field by field, invalid
//   records are dropped (never "repaired" with today's date or NaN), and a
//   structurally broken payload is quarantined under `<key>_quarantine`
//   (first copy kept) instead of crashing every app start.
// - Imports are validated and atomic: the new store is fully built and its
//   badges evaluated in memory before anything is written, the previous
//   store is kept under `zen_wimhof_store_prev`, and if any write fails
//   every touched key is rolled back to its previous raw value.
// - Storage keys use the `zen_*` prefix since the Omega -> Zen clean rename.
//   Releases up to v1.0.4 wrote `omega_*` keys; platform/storage migrates
//   them automatically at startup (copy + delete), so no user history is
//   lost. The sanitizers below are prefix-agnostic.

export interface BreathingSessionRecord {
  id: string;
  date: number;
  rounds: number;
  retentionTimes: number[];
  totalRetentionTime: number;
  breathsPerRound?: number;
  pace?: string;
  sensations?: string[];
}

export interface ColdSessionRecord {
  id: string;
  date: number;
  type: 'free_shower' | 'contrast' | 'ice_bath' | 'challenge';
  totalColdTime: number;
  totalWarmTime?: number;
  rounds?: number;
  waterTemp?: number;
  tempUnit?: 'C' | 'F';
  challengeDay?: number;
  notes?: string;
  sensations?: string[];
}

export interface PushUpRecord {
  id: string;
  date: number;
  pushUps: number;
  retentionSeconds: number;
}

export interface ChallengeDay {
  day: number;
  targetSec: number;
  completed: boolean;
  completedAt?: number;
  actualSec?: number;
}

export interface BadgeDefinition {
  id: string;
  titleKey: string;
  descKey: string;
  icon: string;
  category: 'breathing' | 'cold' | 'streak' | 'challenge';
  unlocked: boolean;
  unlockedAt?: number;
}

export const INITIAL_CHALLENGE_DAYS: ChallengeDay[] = [
  // Week 1 (days 1-5, 15s)
  { day: 1, targetSec: 15, completed: false },
  { day: 2, targetSec: 15, completed: false },
  { day: 3, targetSec: 15, completed: false },
  { day: 4, targetSec: 15, completed: false },
  { day: 5, targetSec: 15, completed: false },
  // Week 2 (days 6-10, 30s)
  { day: 6, targetSec: 30, completed: false },
  { day: 7, targetSec: 30, completed: false },
  { day: 8, targetSec: 30, completed: false },
  { day: 9, targetSec: 30, completed: false },
  { day: 10, targetSec: 30, completed: false },
  // Week 3 (days 11-15, 45s)
  { day: 11, targetSec: 45, completed: false },
  { day: 12, targetSec: 45, completed: false },
  { day: 13, targetSec: 45, completed: false },
  { day: 14, targetSec: 45, completed: false },
  { day: 15, targetSec: 45, completed: false },
  // Week 4 (days 16-20, 60s)
  { day: 16, targetSec: 60, completed: false },
  { day: 17, targetSec: 60, completed: false },
  { day: 18, targetSec: 60, completed: false },
  { day: 19, targetSec: 60, completed: false },
  { day: 20, targetSec: 60, completed: false },
];

export const INITIAL_BADGES: BadgeDefinition[] = [
  {
    id: 'first_breath',
    titleKey: 'badgeFirstBreath',
    descKey: 'badgeFirstBreathDesc',
    icon: '🫁',
    category: 'breathing',
    unlocked: false,
  },
  {
    id: 'first_ice',
    titleKey: 'badgeFirstIce',
    descKey: 'badgeFirstIceDesc',
    icon: '❄️',
    category: 'cold',
    unlocked: false,
  },
  {
    id: 'retention_2m',
    titleKey: 'badgeRetention2m',
    descKey: 'badgeRetention2mDesc',
    icon: '⏱️',
    category: 'breathing',
    unlocked: false,
  },
  {
    id: 'retention_3m',
    titleKey: 'badgeRetention3m',
    descKey: 'badgeRetention3mDesc',
    icon: '🌟',
    category: 'breathing',
    unlocked: false,
  },
  {
    id: 'pushup_apnea',
    titleKey: 'badgePushUp',
    descKey: 'badgePushUpDesc',
    icon: '💪',
    category: 'breathing',
    unlocked: false,
  },
  {
    id: 'ice_plunge',
    titleKey: 'badgeIcePlunge',
    descKey: 'badgeIcePlungeDesc',
    icon: '🧊',
    category: 'cold',
    unlocked: false,
  },
  {
    id: 'streak_7',
    titleKey: 'badgeStreak7',
    descKey: 'badgeStreak7Desc',
    icon: '🔥',
    category: 'streak',
    unlocked: false,
  },
  {
    id: 'streak_21',
    titleKey: 'badgeStreak21',
    descKey: 'badgeStreak21Desc',
    icon: '🏆',
    category: 'streak',
    unlocked: false,
  },
  {
    id: 'challenge_week1',
    titleKey: 'badgeChallengeW1',
    descKey: 'badgeChallengeW1Desc',
    icon: '🛡️',
    category: 'challenge',
    unlocked: false,
  },
  {
    id: 'challenge_completed',
    titleKey: 'badgeChallengeDone',
    descKey: 'badgeChallengeDoneDesc',
    icon: '👑',
    category: 'challenge',
    unlocked: false,
  },
];

export interface WimHofStoreData {
  version: number;
  breathingHistory: BreathingSessionRecord[];
  coldHistory: ColdSessionRecord[];
  pushUpHistory: PushUpRecord[];
  challengeDays: ChallengeDay[];
  badges: BadgeDefinition[];
}

import { storageGetItem, storageGetJson, storageRemoveItem, storageSetItem, storageSetJson } from '../platform/storage';
import { computeStreaks } from './streak';

export const STORE_VERSION = 1;

// Size caps for untrusted data (audit M-01). A real session holds a few
// dozen rounds and a handful of sensations, so these bounds are generous;
// anything beyond them is a corrupt or hostile payload, not user data.
// Arrays inside a record are truncated to the cap on the load path (a
// poisoned store must never brick the app) and rejected wholesale on the
// import path (a bad backup is refused whole, with an explanation, before
// anything is built or written).
const MAX_RECORD_ARRAY_LENGTH = 1000;
const MAX_HISTORY_RECORDS = 100000;

// History rotation (audit M-03): the unified store is the single source of
// truth for session history, and each of its histories is bounded. 5 000
// sessions of one type is over thirteen years of daily practice; beyond
// the cap the oldest sessions rotate out (every store list is newest-first,
// so rotation keeps the head) instead of the full history living two or
// three times over in localStorage — store, legacy keys and the import
// recovery copy — until the quota fails without warning.
const MAX_STORE_SESSIONS_PER_TYPE = 5000;

function rotateHistory<T>(list: T[]): T[] {
  return list.length > MAX_STORE_SESSIONS_PER_TYPE ? list.slice(0, MAX_STORE_SESSIONS_PER_TYPE) : list;
}

// Trim every history of the store to the rotation cap, in place. Returns
// true when anything was dropped.
function rotateStoreHistories(store: WimHofStoreData): boolean {
  const before = store.breathingHistory.length + store.coldHistory.length + store.pushUpHistory.length;
  store.breathingHistory = rotateHistory(store.breathingHistory);
  store.coldHistory = rotateHistory(store.coldHistory);
  store.pushUpHistory = rotateHistory(store.pushUpHistory);
  return store.breathingHistory.length + store.coldHistory.length + store.pushUpHistory.length !== before;
}

// Backup `appName` values accepted on import. The historical value is kept
// because every backup exported by released versions carries it; it is a
// format identifier, not user-facing branding.
const ACCEPTED_BACKUP_APP_NAMES = ['Omega Wim Hof Method Suite', 'Zen Wim Hof Method Suite'];

const STORAGE_KEYS = {
  STORE: 'zen_wimhof_store',
  STORE_PREV: 'zen_wimhof_store_prev',
  BUBBLE_HISTORY: 'bubbleBreathingHistory',
  HYDRO_HISTORY: 'hydrocicleHistory',
  PUSHUP_HISTORY: 'zen_pushup_history',
  CHALLENGE: 'zen_challenge_days',
  BADGES: 'zen_badges',
};

function safeGetJson<T>(key: string, fallback: T): T {
  return storageGetJson<T>(key, fallback);
}

function safeSetJson(key: string, value: unknown): boolean {
  return storageSetJson(key, value);
}

// ---------------------------------------------------------------------------
// Primitive validators / normalizers
// ---------------------------------------------------------------------------

function isPlainObject(value: unknown): value is Record<string, any> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

// Single date normalizer for the whole store. Accepts epoch milliseconds
// (number or numeric string), ISO strings and Date instances. Returns null
// for anything else: an invalid date is invalid data, never "now".
export function parseDateMs(value: unknown): number | null {
  if (typeof value === 'number') {
    return Number.isFinite(value) && value > 0 ? value : null;
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return null;
    if (/^-?\d+(\.\d+)?$/.test(trimmed)) {
      const asNumber = Number(trimmed);
      return Number.isFinite(asNumber) && asNumber > 0 ? asNumber : null;
    }
    const parsed = Date.parse(trimmed);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  }
  if (value instanceof Date) {
    const ms = value.getTime();
    return Number.isFinite(ms) && ms > 0 ? ms : null;
  }
  return null;
}

// Finite number from a number or numeric string; undefined otherwise.
function finiteNumber(value: unknown): number | undefined {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : undefined;
  }
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  }
  return undefined;
}

function clampedNumber(value: unknown, min: number, max: number): number | undefined {
  const parsed = finiteNumber(value);
  if (parsed === undefined) return undefined;
  return Math.min(max, Math.max(min, parsed));
}

function sanitizeStringArray(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const strings = value.filter((s): s is string => typeof s === 'string').slice(0, MAX_RECORD_ARRAY_LENGTH);
  return strings.length > 0 ? strings : undefined;
}

function sanitizeId(value: unknown, fallback: string): string {
  return typeof value === 'string' && value.trim() !== '' ? value : fallback;
}

// ---------------------------------------------------------------------------
// Record sanitizers. Each returns null when the record is not salvageable
// (not an object, or no valid date) so callers can drop and count it instead
// of persisting raw or NaN-poisoned data.
// ---------------------------------------------------------------------------

export interface SanitizeReport {
  breathingDropped: number;
  coldDropped: number;
  pushUpsDropped: number;
}

function emptySanitizeReport(): SanitizeReport {
  return { breathingDropped: 0, coldDropped: 0, pushUpsDropped: 0 };
}

function sanitizeBreathingRecord(raw: unknown, idx: number): BreathingSessionRecord | null {
  if (!isPlainObject(raw)) return null;
  const date = parseDateMs(raw.date);
  if (date === null) return null;

  let retentionTimes: number[] = [];
  if (Array.isArray(raw.retentionTimes)) {
    retentionTimes = raw.retentionTimes
      .map((t: unknown) => clampedNumber(t, 0, 86400))
      .filter((t: number | undefined): t is number => t !== undefined)
      .slice(0, MAX_RECORD_ARRAY_LENGTH);
  }
  const legacyRetention = clampedNumber(raw.totalRetentionTime ?? raw.retentionSeconds, 0, 604800);
  if (retentionTimes.length === 0) {
    retentionTimes = [legacyRetention ?? 0];
  }
  const totalRetentionTime = legacyRetention ?? retentionTimes.reduce((sum, t) => sum + t, 0);

  return {
    id: sanitizeId(raw.id, `bb-${date}-${idx}`),
    date,
    rounds: Math.round(clampedNumber(raw.rounds ?? raw.roundsCompleted, 1, 100) ?? 1),
    retentionTimes,
    totalRetentionTime,
    breathsPerRound: Math.round(clampedNumber(raw.breathsPerRound ?? raw.breaths, 1, 500) ?? 30),
    pace: typeof raw.pace === 'string' ? raw.pace : typeof raw.speed === 'string' ? raw.speed : 'standard',
    sensations: sanitizeStringArray(raw.sensations),
  };
}

const COLD_TYPES: ColdSessionRecord['type'][] = ['free_shower', 'contrast', 'ice_bath', 'challenge'];

function sanitizeColdRecord(raw: unknown, idx: number): ColdSessionRecord | null {
  if (!isPlainObject(raw)) return null;
  const date = parseDateMs(raw.date);
  if (date === null) return null;

  const type = COLD_TYPES.includes(raw.type)
    ? (raw.type as ColdSessionRecord['type'])
    : raw.preset === 'cold_shock'
      ? 'free_shower'
      : 'contrast';
  const waterTemp = clampedNumber(raw.waterTemp, -50, 100);
  const challengeDay = clampedNumber(raw.challengeDay, 1, 20);

  return {
    id: sanitizeId(raw.id, `hc-${date}-${idx}`),
    date,
    type,
    totalColdTime: clampedNumber(raw.totalColdTime ?? raw.coldDuration, 0, 86400) ?? 0,
    totalWarmTime: clampedNumber(raw.totalWarmTime ?? raw.hotDuration, 0, 86400) ?? 0,
    rounds: Math.round(clampedNumber(raw.rounds, 1, 100) ?? 1),
    waterTemp,
    tempUnit: raw.tempUnit === 'F' ? 'F' : 'C',
    challengeDay: challengeDay !== undefined ? Math.round(challengeDay) : undefined,
    notes: typeof raw.notes === 'string' ? raw.notes : undefined,
    sensations: sanitizeStringArray(raw.sensations),
  };
}

function sanitizePushUpRecord(raw: unknown, idx: number): PushUpRecord | null {
  if (!isPlainObject(raw)) return null;
  const date = parseDateMs(raw.date);
  if (date === null) return null;
  const pushUps = clampedNumber(raw.pushUps, 0, 100000);
  const retentionSeconds = clampedNumber(raw.retentionSeconds, 0, 86400);
  if (pushUps === undefined || retentionSeconds === undefined) return null;
  return {
    id: sanitizeId(raw.id, `pu-${date}-${idx}`),
    date,
    pushUps: Math.round(pushUps),
    retentionSeconds,
  };
}

function sanitizeChallengeDays(raw: unknown): ChallengeDay[] {
  const rawList = Array.isArray(raw) ? raw : [];
  return INITIAL_CHALLENGE_DAYS.map((template) => {
    const found = rawList.find((d: any) => isPlainObject(d) && Number(d.day) === template.day);
    if (!found) return { ...template };
    const completedAt = parseDateMs(found.completedAt);
    const actualSec = clampedNumber(found.actualSec, 0, 86400);
    return {
      day: template.day,
      targetSec: clampedNumber(found.targetSec, 1, 86400) ?? template.targetSec,
      completed: found.completed === true,
      completedAt: completedAt !== null ? completedAt : undefined,
      actualSec,
    };
  });
}

function sanitizeBadges(raw: unknown): BadgeDefinition[] {
  const rawList = Array.isArray(raw) ? raw : [];
  return INITIAL_BADGES.map((template) => {
    const found = rawList.find((b: any) => isPlainObject(b) && b.id === template.id);
    if (!found) return { ...template };
    const unlockedAt = parseDateMs(found.unlockedAt);
    return {
      ...template,
      unlocked: found.unlocked === true,
      unlockedAt: unlockedAt !== null ? unlockedAt : undefined,
    };
  });
}

function sanitizeHistory<T>(raw: unknown, sanitize: (item: unknown, idx: number) => T | null, onDrop: () => void): T[] {
  if (!Array.isArray(raw)) return [];
  const result: T[] = [];
  raw.slice(0, MAX_HISTORY_RECORDS).forEach((item, idx) => {
    const clean = sanitize(item, idx);
    if (clean) result.push(clean);
    else onDrop();
  });
  return result;
}

// Build a fully valid store from arbitrary parsed data, section by section.
export function normalizeStoreData(raw: unknown, report?: SanitizeReport): WimHofStoreData {
  const rep = report ?? emptySanitizeReport();
  if (!isPlainObject(raw)) {
    return {
      version: STORE_VERSION,
      breathingHistory: [],
      coldHistory: [],
      pushUpHistory: [],
      challengeDays: sanitizeChallengeDays(undefined),
      badges: sanitizeBadges(undefined),
    };
  }
  return {
    version: STORE_VERSION,
    breathingHistory: rotateHistory(
      sanitizeHistory(raw.breathingHistory, sanitizeBreathingRecord, () => rep.breathingDropped++),
    ),
    coldHistory: rotateHistory(sanitizeHistory(raw.coldHistory, sanitizeColdRecord, () => rep.coldDropped++)),
    pushUpHistory: rotateHistory(sanitizeHistory(raw.pushUpHistory, sanitizePushUpRecord, () => rep.pushUpsDropped++)),
    challengeDays: sanitizeChallengeDays(raw.challengeDays),
    badges: sanitizeBadges(raw.badges),
  };
}

// ---------------------------------------------------------------------------
// Raw storage access with quarantine
// ---------------------------------------------------------------------------

type RawJsonResult =
  { status: 'absent' } | { status: 'ok'; value: unknown; raw: string } | { status: 'corrupt'; raw: string };

// Move a structurally broken raw payload aside, keeping the first copy.
function quarantineRaw(key: string, raw: string): void {
  const quarantineKey = `${key}_quarantine`;
  if (storageGetItem(quarantineKey) === null) {
    storageSetItem(quarantineKey, raw);
  }
  storageRemoveItem(key);
}

function readRawJson(key: string): RawJsonResult {
  const raw = storageGetItem(key);
  if (raw === null) return { status: 'absent' };
  try {
    return { status: 'ok', value: JSON.parse(raw), raw };
  } catch {
    quarantineRaw(key, raw);
    return { status: 'corrupt', raw };
  }
}

// Read a key that must hold an array; anything else is quarantined as corrupt.
function readRawArray(key: string): unknown[] {
  const result = readRawJson(key);
  if (result.status !== 'ok') return [];
  if (!Array.isArray(result.value)) {
    quarantineRaw(key, result.raw);
    return [];
  }
  return result.value;
}

// ---------------------------------------------------------------------------
// Atomic multi-key persistence with rollback
// ---------------------------------------------------------------------------

interface RawSnapshotEntry {
  key: string;
  raw: string | null;
}

function captureRawValues(keys: string[]): RawSnapshotEntry[] {
  return keys.map((key) => ({ key, raw: storageGetItem(key) }));
}

function restoreRawValues(snapshot: RawSnapshotEntry[]): void {
  for (const entry of snapshot) {
    if (entry.raw === null) storageRemoveItem(entry.key);
    else storageSetItem(entry.key, entry.raw);
  }
}

// Write a set of JSON values as one logical operation: if any write fails,
// every key is restored to its previous raw value and false is returned.
function persistAtomically(entries: { key: string; value: unknown }[]): boolean {
  const snapshot = captureRawValues(entries.map((e) => e.key));
  for (const entry of entries) {
    if (!storageSetJson(entry.key, entry.value)) {
      restoreRawValues(snapshot);
      return false;
    }
  }
  return true;
}

// ---------------------------------------------------------------------------
// Legacy sub-app formats (Bubble-Breathing / Hydrocicle localStorage keys)
// ---------------------------------------------------------------------------

// Bubble-Breathing reads `date` as an ISO string and expects
// `retentionSeconds`/`speed`; write the complete legacy shape.
function toLegacyBubbleRecord(session: BreathingSessionRecord): Record<string, unknown> {
  return {
    id: session.id,
    date: new Date(session.date).toISOString(),
    rounds: session.rounds,
    roundsCompleted: session.rounds,
    retentionTimes: session.retentionTimes,
    retentionSeconds: session.totalRetentionTime,
    totalRetentionTime: session.totalRetentionTime,
    breaths: session.breathsPerRound || 30,
    breathsPerRound: session.breathsPerRound || 30,
    speed: session.pace || 'standard',
    pace: session.pace || 'standard',
    sensations: session.sensations,
  };
}

// Hydrocicle reads `hotDuration`/`coldDuration`/`totalTime` alongside
// `totalColdTime`; write the complete legacy shape.
function toLegacyHydroRecord(session: ColdSessionRecord): Record<string, unknown> {
  const warm = session.totalWarmTime || 0;
  return {
    id: session.id,
    date: new Date(session.date).toISOString(),
    preset: session.type === 'contrast' ? 'classic' : 'cold_shock',
    type: session.type,
    rounds: session.rounds || 1,
    hotDuration: warm,
    coldDuration: session.totalColdTime,
    totalColdTime: session.totalColdTime,
    totalWarmTime: warm,
    totalTime: warm + session.totalColdTime,
    waterTemp: session.waterTemp,
    tempUnit: session.tempUnit,
    sensations: session.sensations,
  };
}

function emptyStore(): WimHofStoreData {
  return {
    version: STORE_VERSION,
    breathingHistory: [],
    coldHistory: [],
    pushUpHistory: [],
    challengeDays: sanitizeChallengeDays(undefined),
    badges: sanitizeBadges(undefined),
  };
}

// Load unified store with migration from legacy sub-app keys. Defensive by
// construction: any malformed section is rebuilt, corrupt payloads are
// quarantined, and the caller always receives a valid store.
export function loadWimHofStore(): WimHofStoreData {
  try {
    return loadWimHofStoreInternal();
  } catch {
    return emptyStore();
  }
}

function loadWimHofStoreInternal(): WimHofStoreData {
  const storeResult = readRawJson(STORAGE_KEYS.STORE);
  let store: WimHofStoreData;
  let storeRepaired = false;

  if (storeResult.status === 'ok' && isPlainObject(storeResult.value)) {
    // Present but possibly partial or mistyped: rebuild every section.
    store = normalizeStoreData(storeResult.value);
    storeRepaired = JSON.stringify(store) !== JSON.stringify(storeResult.value);
  } else {
    // Absent or corrupt (corrupt payloads were quarantined by readRawJson):
    // build from the backward-compatible legacy keys.
    if (storeResult.status === 'ok') {
      // Parsed but not an object (e.g. a bare number): quarantine it too.
      quarantineRaw(STORAGE_KEYS.STORE, storeResult.raw);
    }
    store = {
      version: STORE_VERSION,
      breathingHistory: sanitizeHistory(readRawArray(STORAGE_KEYS.BUBBLE_HISTORY), sanitizeBreathingRecord, () => {}),
      coldHistory: sanitizeHistory(readRawArray(STORAGE_KEYS.HYDRO_HISTORY), sanitizeColdRecord, () => {}),
      pushUpHistory: sanitizeHistory(readRawArray(STORAGE_KEYS.PUSHUP_HISTORY), sanitizePushUpRecord, () => {}),
      challengeDays: sanitizeChallengeDays(
        readRawArray(STORAGE_KEYS.CHALLENGE).length ? readRawArray(STORAGE_KEYS.CHALLENGE) : undefined,
      ),
      badges: sanitizeBadges(readRawArray(STORAGE_KEYS.BADGES).length ? readRawArray(STORAGE_KEYS.BADGES) : undefined),
    };
    storeRepaired = true;
  }

  if (storeRepaired) {
    safeSetJson(STORAGE_KEYS.STORE, store);
  }

  // Reconcile sessions recorded directly by the sub-apps into legacy keys.
  let storeChanged = false;
  const legacyBubble = sanitizeHistory(readRawArray(STORAGE_KEYS.BUBBLE_HISTORY), sanitizeBreathingRecord, () => {});
  if (legacyBubble.length > 0) {
    const existingIds = new Set(store.breathingHistory.map((b) => String(b.id)));
    for (const record of legacyBubble) {
      if (!existingIds.has(String(record.id))) {
        store.breathingHistory.push(record);
        existingIds.add(String(record.id));
        storeChanged = true;
      }
    }
  }
  const legacyHydro = sanitizeHistory(readRawArray(STORAGE_KEYS.HYDRO_HISTORY), sanitizeColdRecord, () => {});
  if (legacyHydro.length > 0) {
    const existingIds = new Set(store.coldHistory.map((c) => String(c.id)));
    for (const record of legacyHydro) {
      if (!existingIds.has(String(record.id))) {
        store.coldHistory.push(record);
        existingIds.add(String(record.id));
        storeChanged = true;
      }
    }
  }

  if (storeChanged) {
    store.breathingHistory.sort((a, b) => b.date - a.date);
    store.coldHistory.sort((a, b) => b.date - a.date);
  }
  // Rotation is the last word before persisting: reconciliation can push a
  // history past the cap when the legacy keys held many sessions the store
  // had never absorbed.
  const rotated = rotateStoreHistories(store);
  if (storeChanged || rotated) {
    safeSetJson(STORAGE_KEYS.STORE, store);
  }

  evaluateAndPersistBadges(store);
  return store;
}

// Compute active habit streak from all recorded sessions in store.
// Delegates to the canonical civil-day algorithm in services/streak
// (audit V-11): this function only gathers the session dates, so the
// hub's streak and the submodules' streaks share one implementation.
export function computeStoreStreak(store: WimHofStoreData): number {
  const dates: Date[] = [
    ...(Array.isArray(store.breathingHistory) ? store.breathingHistory : []).map((b) => new Date(b.date)),
    ...(Array.isArray(store.coldHistory) ? store.coldHistory : []).map((c) => new Date(c.date)),
    ...(Array.isArray(store.pushUpHistory) ? store.pushUpHistory : []).map((p) => new Date(p.date)),
  ].filter((d) => !Number.isNaN(d.getTime()));

  return computeStreaks(dates).currentStreak;
}

// Evaluate and unlock badges based on session metrics and streak.
export function evaluateBadges(store: WimHofStoreData, currentStreak: number): boolean {
  let changed = false;
  const now = Date.now();

  const unlock = (badgeId: string) => {
    const b = store.badges.find((x) => x.id === badgeId);
    if (b && !b.unlocked) {
      b.unlocked = true;
      b.unlockedAt = now;
      changed = true;
    }
  };

  if (store.breathingHistory.length > 0) unlock('first_breath');
  if (store.coldHistory.length > 0) unlock('first_ice');

  const maxRetention = store.breathingHistory.reduce((max, s) => {
    const times = Array.isArray(s.retentionTimes) && s.retentionTimes.length > 0 ? s.retentionTimes : [0];
    // Reduce, never Math.max(...times): a spread over an unbounded array
    // throws RangeError once it grows past the engine's argument limit.
    const highestInSession = times.reduce((m, t) => Math.max(m, t), 0);
    return Math.max(max, highestInSession);
  }, 0);

  if (maxRetention >= 120) unlock('retention_2m');
  if (maxRetention >= 180) unlock('retention_3m');

  if (store.pushUpHistory.length > 0) unlock('pushup_apnea');

  if (store.coldHistory.some((c) => c.type === 'ice_bath')) unlock('ice_plunge');

  if (currentStreak >= 7) unlock('streak_7');
  if (currentStreak >= 21) unlock('streak_21');

  const completedCount = store.challengeDays.filter((d) => d.completed).length;
  if (completedCount >= 5) unlock('challenge_week1');
  if (completedCount >= 20) unlock('challenge_completed');

  return changed;
}

// Evaluate badges and immediately persist state to storage if changed.
export function evaluateAndPersistBadges(store: WimHofStoreData, currentStreak?: number): boolean {
  const streak = currentStreak !== undefined ? currentStreak : computeStoreStreak(store);
  const changed = evaluateBadges(store, streak);
  if (changed) {
    safeSetJson(STORAGE_KEYS.BADGES, store.badges);
    safeSetJson(STORAGE_KEYS.STORE, store);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('zen-badge-unlocked', { detail: { badges: store.badges } }));
    }
  }
  return changed;
}

// Record breathing session in the unified store, the single source of
// truth (audit M-03): the hub no longer mirrors the session into the
// legacy `bubbleBreathingHistory` key. That key is Bubble-Breathing's own
// persistence — the sub-app writes its own sessions there and the hub
// absorbs them by reconciliation on load — so hub writes to it only
// duplicated the store's history a second time, unbounded.
// Returns false when any persistence write fails (e.g. quota exceeded)
// instead of reporting a success that never reached storage.
export function recordBreathingSession(session: BreathingSessionRecord): boolean {
  const store = loadWimHofStore();
  store.breathingHistory.unshift(session);
  rotateStoreHistories(store);

  let ok = true;
  ok = safeSetJson(STORAGE_KEYS.STORE, store) && ok;
  evaluateAndPersistBadges(store);
  if (ok) broadcastStoreUpdate();
  return ok;
}

// Update existing breathing session record.
export function updateBreathingSession(id: string, updates: Partial<BreathingSessionRecord>): boolean {
  const store = loadWimHofStore();
  const session = store.breathingHistory.find((s) => s.id === id);
  if (!session) return false;

  Object.assign(session, updates);
  const ok = safeSetJson(STORAGE_KEYS.STORE, store);
  evaluateAndPersistBadges(store);
  if (ok) broadcastStoreUpdate();
  return ok;
}

// Record cold session and update corresponding challenge day if present.
// Like recordBreathingSession, the store is the only write (audit M-03):
// `hydrocicleHistory` is Hydrocicle's own persistence, not a hub mirror.
export function recordColdSession(session: ColdSessionRecord): boolean {
  const store = loadWimHofStore();
  store.coldHistory.unshift(session);
  rotateStoreHistories(store);

  let ok = true;
  if (session.challengeDay && session.challengeDay >= 1 && session.challengeDay <= 20) {
    const dayItem = store.challengeDays.find((d) => d.day === session.challengeDay);
    if (dayItem) {
      dayItem.completed = true;
      dayItem.completedAt = session.date;
      dayItem.actualSec = session.totalColdTime;
      ok = safeSetJson(STORAGE_KEYS.CHALLENGE, store.challengeDays) && ok;
    }
  }

  ok = safeSetJson(STORAGE_KEYS.STORE, store) && ok;
  evaluateAndPersistBadges(store);
  if (ok) broadcastStoreUpdate();
  return ok;
}

// Update existing cold session record.
export function updateColdSession(id: string, updates: Partial<ColdSessionRecord>): boolean {
  const store = loadWimHofStore();
  const session = store.coldHistory.find((s) => s.id === id);
  if (!session) return false;

  Object.assign(session, updates);
  const ok = safeSetJson(STORAGE_KEYS.STORE, store);
  evaluateAndPersistBadges(store);
  if (ok) broadcastStoreUpdate();
  return ok;
}

// Record push-up session.
export function recordPushUpSession(record: PushUpRecord): boolean {
  const store = loadWimHofStore();
  store.pushUpHistory.unshift(record);
  rotateStoreHistories(store);
  let ok = true;
  ok = safeSetJson(STORAGE_KEYS.PUSHUP_HISTORY, store.pushUpHistory) && ok;
  ok = safeSetJson(STORAGE_KEYS.STORE, store) && ok;
  evaluateAndPersistBadges(store);
  if (ok) broadcastStoreUpdate();
  return ok;
}

// Update challenge day progress.
export function updateChallengeDay(dayNumber: number, completed: boolean, actualSec?: number): boolean {
  const store = loadWimHofStore();
  const dayItem = store.challengeDays.find((d) => d.day === dayNumber);
  if (!dayItem) return false;

  dayItem.completed = completed;
  dayItem.completedAt = completed ? Date.now() : undefined;
  if (actualSec !== undefined) {
    dayItem.actualSec = actualSec;
  }

  let ok = true;
  ok = safeSetJson(STORAGE_KEYS.CHALLENGE, store.challengeDays) && ok;
  ok = safeSetJson(STORAGE_KEYS.STORE, store) && ok;
  evaluateAndPersistBadges(store);
  if (ok) broadcastStoreUpdate();
  return ok;
}

// Reset 20-day challenge back to day 1. Returns false if persistence fails.
export function resetChallenge(): boolean {
  const store = loadWimHofStore();
  store.challengeDays = INITIAL_CHALLENGE_DAYS.map((d) => ({ ...d }));
  let ok = true;
  ok = safeSetJson(STORAGE_KEYS.CHALLENGE, store.challengeDays) && ok;
  ok = safeSetJson(STORAGE_KEYS.STORE, store) && ok;
  if (ok) broadcastStoreUpdate();
  return ok;
}

// Dispatch cross-view sync events.
export function broadcastStoreUpdate(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent('zen-sync'));
  window.dispatchEvent(new CustomEvent('zen-store-update'));
}

// Export state and settings as JSON string.
export function exportBackupJson(): string {
  const store = loadWimHofStore();
  const exportPayload = {
    appName: 'Zen Wim Hof Method Suite',
    exportedAt: new Date().toISOString(),
    version: store.version,
    data: store,
    configs: {
      zen_language: storageGetItem('zen_language') || 'es',
      zen_theme: storageGetItem('zen_theme') || 'dark',
      zen_zoom: storageGetItem('zen_zoom') || '100',
      bubbleBreathingConfig: safeGetJson('bubbleBreathingConfig', {}),
      hydrocicleConfig: safeGetJson('hydrocicleConfig', {}),
      // Safety acknowledgements (escoba D2): the keys are the modules'
      // SAFETY_ACK_KEY constants (breathing/config.ts, hydro/config.ts).
      // Only a given ack travels — the stored value is exactly 'true';
      // an absent key in the backup means "not acked there" and must
      // never revoke an ack already given on the importing device.
      ...(storageGetItem('zen_safety_ack_breathing') === 'true' ? { zen_safety_ack_breathing: 'true' } : {}),
      ...(storageGetItem('zen_safety_ack_cold') === 'true' ? { zen_safety_ack_cold: 'true' } : {}),
    },
  };
  return JSON.stringify(exportPayload, null, 2);
}

// Copy state and settings JSON to clipboard (universal offline fallback).
export async function copyBackupJsonToClipboard(): Promise<boolean> {
  try {
    const jsonStr = exportBackupJson();
    if (
      typeof navigator !== 'undefined' &&
      navigator.clipboard &&
      typeof navigator.clipboard.writeText === 'function'
    ) {
      await navigator.clipboard.writeText(jsonStr);
      return true;
    }
    if (typeof document !== 'undefined') {
      const textArea = document.createElement('textarea');
      textArea.value = jsonStr;
      textArea.style.position = 'fixed';
      textArea.style.opacity = '0';
      document.body.appendChild(textArea);
      textArea.select();
      const success = document.execCommand('copy');
      document.body.removeChild(textArea);
      return success;
    }
    return false;
  } catch (err) {
    console.error('Failed to copy backup to clipboard:', err);
    return false;
  }
}

// Share backup JSON via native Web Share API (mobile/Android compatible).
export async function shareBackupJson(): Promise<boolean> {
  try {
    const jsonStr = exportBackupJson();
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      const dateStr = new Date().toISOString().split('T')[0];
      const filename = `zen_wimhof_backup_${dateStr}.json`;
      if (typeof File !== 'undefined' && typeof navigator.canShare === 'function') {
        const file = new File([jsonStr], filename, { type: 'application/json' });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: 'Zen Wim Hof Backup',
            files: [file],
          });
          return true;
        }
      }
      await navigator.share({
        title: 'Zen Wim Hof Backup',
        text: jsonStr,
      });
      return true;
    }
    return false;
  } catch (err) {
    console.warn('Web Share API not supported or cancelled:', err);
    return false;
  }
}

// Trigger file download of backup JSON.
export function triggerBackupDownload(): boolean {
  try {
    const jsonStr = exportBackupJson();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const dateStr = new Date().toISOString().split('T')[0];
    const link = document.createElement('a');
    link.href = url;
    link.download = `zen_wimhof_backup_${dateStr}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    return true;
  } catch (err) {
    console.error('Failed to trigger backup download:', err);
    return false;
  }
}

export interface ImportBackupResult {
  success: boolean;
  message?: string;
  dropped?: SanitizeReport;
}

// Pre-import size validation (audit M-01): a backup whose records carry
// oversized arrays — or whose histories carry an absurd number of records —
// is rejected whole, before anything is sanitized, merged or persisted.
// Without this, a crafted `retentionTimes` with hundreds of thousands of
// entries sailed through sanitization unbounded and the old
// `Math.max(...times)` spread in badge evaluation blew the stack mid-import,
// silently killing the import; had it been persisted, every later load
// would have thrown the same way and the store would have been reset.
function findImportSizeViolation(data: Record<string, unknown>): string | null {
  const histories: [string, unknown][] = [
    ['breathingHistory', data.breathingHistory],
    ['coldHistory', data.coldHistory],
    ['pushUpHistory', data.pushUpHistory],
  ];
  for (const [name, list] of histories) {
    if (Array.isArray(list) && list.length > MAX_HISTORY_RECORDS) {
      return `La copia contiene demasiados registros en ${name} (${list.length}; el máximo admitido es ${MAX_HISTORY_RECORDS}).`;
    }
  }
  const checkRecordArrays = (list: unknown, fields: string[]): string | null => {
    if (!Array.isArray(list)) return null;
    for (const record of list) {
      if (!isPlainObject(record)) continue;
      for (const field of fields) {
        const value = record[field];
        if (Array.isArray(value) && value.length > MAX_RECORD_ARRAY_LENGTH) {
          return `La copia contiene un registro con el campo ${field} demasiado grande (${value.length} elementos; el máximo admitido es ${MAX_RECORD_ARRAY_LENGTH}).`;
        }
      }
    }
    return null;
  };
  return (
    checkRecordArrays(data.breathingHistory, ['retentionTimes', 'sensations']) ??
    checkRecordArrays(data.coldHistory, ['sensations'])
  );
}

// Import state from a JSON backup. The payload is fully validated and the
// merged store is built and badge-evaluated in memory before anything is
// persisted; the previous store is kept under `zen_wimhof_store_prev`
// (see restorePreviousStore) and every write is rolled back if one fails,
// so a rejected or half-written import never touches the live data.
export function importBackupJson(rawJson: string, mode: 'merge' | 'overwrite' = 'merge'): ImportBackupResult {
  try {
    return importBackupJsonInternal(rawJson, mode);
  } catch {
    // Safety net (audit M-01): no unexpected failure may cross into the UI
    // as an uncaught throw. Writes only happen at the very end, atomically
    // with rollback, so reaching this point leaves the live data untouched.
    return {
      success: false,
      message: 'La importación falló por un error inesperado. Tus datos actuales no se han modificado.',
    };
  }
}

function importBackupJsonInternal(rawJson: string, mode: 'merge' | 'overwrite'): ImportBackupResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { success: false, message: 'El archivo no contiene JSON válido.' };
  }
  if (!isPlainObject(parsed)) {
    return { success: false, message: 'Formato JSON inválido: se esperaba un objeto de copia de seguridad.' };
  }

  // Envelope validation: reject foreign backups and future versions clearly
  // instead of importing whatever happens to carry two history arrays.
  if (parsed.appName !== undefined && !ACCEPTED_BACKUP_APP_NAMES.includes(String(parsed.appName))) {
    return { success: false, message: 'El archivo no es una copia de seguridad de Zen (Wim Hof Method Suite).' };
  }
  const versionRaw =
    parsed.version !== undefined ? parsed.version : isPlainObject(parsed.data) ? parsed.data.version : undefined;
  if (versionRaw !== undefined) {
    const version = finiteNumber(versionRaw);
    if (version === undefined || version < 1) {
      return { success: false, message: 'Formato de copia no reconocido (versión inválida).' };
    }
    if (version > STORE_VERSION) {
      return {
        success: false,
        message: `La copia es de una versión más reciente (v${version}) que esta app (v${STORE_VERSION}); actualiza Zen antes de importarla.`,
      };
    }
  } else if (parsed.appName === undefined) {
    // No envelope at all: only accept a bare store that carries the full
    // shape, so an unrelated JSON with two arrays is not mistaken for a backup.
    const bare = parsed as Record<string, unknown>;
    const looksLikeStore =
      Array.isArray(bare.breathingHistory) &&
      Array.isArray(bare.coldHistory) &&
      (Array.isArray(bare.pushUpHistory) || Array.isArray(bare.challengeDays) || Array.isArray(bare.badges));
    if (!looksLikeStore) {
      return { success: false, message: 'El archivo no parece una copia de seguridad de Zen.' };
    }
  }

  const data = isPlainObject(parsed.data) ? parsed.data : parsed;
  if (!Array.isArray(data.breathingHistory) || !Array.isArray(data.coldHistory)) {
    return { success: false, message: 'Formato JSON inválido: faltan campos de historial.' };
  }

  // Size validation runs before any sanitizing, merging or loading of the
  // live store: an oversized backup is rejected whole, with an explanation,
  // and nothing — not even the recovery copy — is written.
  const sizeViolation = findImportSizeViolation(data);
  if (sizeViolation) {
    return {
      success: false,
      message: `${sizeViolation} La importación se ha rechazado entera y tus datos actuales no se han modificado.`,
    };
  }

  // Sanitize imported records, counting what had to be dropped.
  const report = emptySanitizeReport();
  const sanitizedBreathing = sanitizeHistory(
    data.breathingHistory,
    sanitizeBreathingRecord,
    () => report.breathingDropped++,
  );
  const sanitizedCold = sanitizeHistory(data.coldHistory, sanitizeColdRecord, () => report.coldDropped++);
  const sanitizedPushUps = sanitizeHistory(data.pushUpHistory, sanitizePushUpRecord, () => report.pushUpsDropped++);
  const sanitizedChallenge = sanitizeChallengeDays(data.challengeDays);
  const sanitizedBadges = sanitizeBadges(data.badges);

  let finalBreathing = sanitizedBreathing;
  let finalCold = sanitizedCold;
  let finalPushUps = sanitizedPushUps;
  let finalChallenge = sanitizedChallenge;
  let finalBadges = sanitizedBadges;

  // The store as it stands before the import: also the recovery copy.
  const existing = loadWimHofStore();

  if (mode === 'merge') {
    // Merge breathing sessions deduplicating by ID or timestamp
    const breathingMap = new Map<string, BreathingSessionRecord>();
    existing.breathingHistory.forEach((b) => {
      breathingMap.set(String(b.id), b);
    });
    sanitizedBreathing.forEach((b) => {
      const id = String(b.id);
      const dupByDate = existing.breathingHistory.some((eb) => Math.abs(eb.date - b.date) < 1000);
      if (!breathingMap.has(id) && !dupByDate) {
        breathingMap.set(id, b);
      }
    });
    finalBreathing = Array.from(breathingMap.values()).sort((a, b) => b.date - a.date);

    // Merge cold sessions deduplicating by ID or timestamp
    const coldMap = new Map<string, ColdSessionRecord>();
    existing.coldHistory.forEach((c) => {
      coldMap.set(String(c.id), c);
    });
    sanitizedCold.forEach((c) => {
      const id = String(c.id);
      const dupByDate = existing.coldHistory.some((ec) => Math.abs(ec.date - c.date) < 1000);
      if (!coldMap.has(id) && !dupByDate) {
        coldMap.set(id, c);
      }
    });
    finalCold = Array.from(coldMap.values()).sort((a, b) => b.date - a.date);

    // Merge push-ups
    const pushUpMap = new Map<string, PushUpRecord>();
    existing.pushUpHistory.forEach((p) => {
      pushUpMap.set(String(p.id), p);
    });
    sanitizedPushUps.forEach((p) => {
      const id = String(p.id);
      if (!pushUpMap.has(id)) {
        pushUpMap.set(id, p);
      }
    });
    finalPushUps = Array.from(pushUpMap.values()).sort((a, b) => b.date - a.date);

    // Merge challenge days (keep completed days)
    finalChallenge = existing.challengeDays.map((exDay) => {
      const impDay = sanitizedChallenge.find((d) => d.day === exDay.day);
      if (!impDay) return exDay;
      const isCompleted = exDay.completed || impDay.completed;
      return {
        day: exDay.day,
        targetSec: exDay.targetSec,
        completed: isCompleted,
        completedAt: exDay.completedAt || impDay.completedAt,
        actualSec: Math.max(exDay.actualSec || 0, impDay.actualSec || 0) || undefined,
      };
    });

    // Merge badges (keep unlocked badges)
    finalBadges = existing.badges.map((exBadge) => {
      const impBadge = sanitizedBadges.find((b) => b.id === exBadge.id);
      const unlocked = exBadge.unlocked || (impBadge ? impBadge.unlocked : false);
      return {
        ...exBadge,
        unlocked,
        unlockedAt: exBadge.unlockedAt || (impBadge ? impBadge.unlockedAt : undefined),
      };
    });
  }

  const store: WimHofStoreData = {
    version: STORE_VERSION,
    breathingHistory: finalBreathing,
    coldHistory: finalCold,
    pushUpHistory: finalPushUps,
    challengeDays: finalChallenge,
    badges: finalBadges,
  };

  // Rotation also binds the import: merging two long histories must not
  // resurrect an unbounded store (audit M-03). The recovery copy below is
  // the pre-import store as loaded — already rotated by the load path —
  // so the cap covers it too.
  rotateStoreHistories(store);

  // Evaluate badges on the in-memory store BEFORE persisting anything: a
  // failure here must never leave a half-imported store behind.
  evaluateBadges(store, computeStoreStreak(store));

  // Build the full write set, including the previous-store recovery copy and
  // the legacy keys in their complete legacy formats. The legacy writes here
  // (and in restorePreviousStore) are NOT the per-record mirror removed from
  // record*/update* (audit M-03): an import replaces the store wholesale, so
  // the sub-apps' own keys must be replaced with it — otherwise their lists
  // would keep showing the pre-import history and the next load would
  // reconcile those stale sessions back into the imported store.
  const entries: { key: string; value: unknown }[] = [
    { key: STORAGE_KEYS.STORE_PREV, value: existing },
    { key: STORAGE_KEYS.STORE, value: store },
    { key: STORAGE_KEYS.CHALLENGE, value: store.challengeDays },
    { key: STORAGE_KEYS.PUSHUP_HISTORY, value: store.pushUpHistory },
    { key: STORAGE_KEYS.BADGES, value: store.badges },
    { key: STORAGE_KEYS.BUBBLE_HISTORY, value: store.breathingHistory.map(toLegacyBubbleRecord) },
    { key: STORAGE_KEYS.HYDRO_HISTORY, value: store.coldHistory.map(toLegacyHydroRecord) },
  ];

  // Restore configs if included and well-formed.
  if (isPlainObject(parsed.configs)) {
    const configs = parsed.configs;
    // Config keys are accepted in both spellings: backups exported before
    // the rename carry `omega_*`, current ones carry `zen_*`. Values are
    // always written under the new `zen_*` keys.
    const language = configs.zen_language ?? configs.omega_language;
    const theme = configs.zen_theme ?? configs.omega_theme;
    const zoom = configs.zen_zoom ?? configs.omega_zoom;
    if (typeof language === 'string') entries.push({ key: 'zen_language', value: language });
    if (typeof theme === 'string') entries.push({ key: 'zen_theme', value: theme });
    if (typeof zoom === 'string' || typeof zoom === 'number') entries.push({ key: 'zen_zoom', value: String(zoom) });
    if (isPlainObject(configs.bubbleBreathingConfig))
      entries.push({ key: 'bubbleBreathingConfig', value: configs.bubbleBreathingConfig });
    if (isPlainObject(configs.hydrocicleConfig))
      entries.push({ key: 'hydrocicleConfig', value: configs.hydrocicleConfig });
    // Safety acknowledgements (escoba D2): restore only a given ack.
    // Anything other than the exact 'true' is ignored, and a backup
    // without the keys leaves the device's own acks untouched — an old
    // backup must never revoke a safety ack given on this device.
    if (configs.zen_safety_ack_breathing === 'true')
      entries.push({ key: 'zen_safety_ack_breathing', value: 'true' });
    if (configs.zen_safety_ack_cold === 'true') entries.push({ key: 'zen_safety_ack_cold', value: 'true' });
  }

  // Config values are plain strings, not JSON: write them through setItem
  // within the same rollback protection.
  const jsonEntries = entries.filter((e) => typeof e.value !== 'string');
  const stringEntries = entries.filter((e) => typeof e.value === 'string');
  const snapshot = captureRawValues([...jsonEntries.map((e) => e.key), ...stringEntries.map((e) => e.key)]);
  let persisted = true;
  for (const entry of jsonEntries) {
    if (!storageSetJson(entry.key, entry.value)) {
      persisted = false;
      break;
    }
  }
  if (persisted) {
    for (const entry of stringEntries) {
      if (!storageSetItem(entry.key, entry.value as string)) {
        persisted = false;
        break;
      }
    }
  }
  if (!persisted) {
    restoreRawValues(snapshot);
    return {
      success: false,
      message:
        'No se pudo guardar la copia importada (almacenamiento lleno o no disponible). Tus datos anteriores no se han modificado.',
      dropped: report,
    };
  }

  broadcastStoreUpdate();
  const droppedTotal = report.breathingDropped + report.coldDropped + report.pushUpsDropped;
  return {
    success: true,
    message:
      droppedTotal > 0 ? `Copia importada; se descartaron ${droppedTotal} registros con datos inválidos.` : undefined,
    dropped: report,
  };
}

// Restore the store kept aside by the last successful import. The current
// store and the previous one are swapped atomically, so restoring is itself
// undoable by restoring again.
export function restorePreviousStore(): boolean {
  const prevResult = readRawJson(STORAGE_KEYS.STORE_PREV);
  if (prevResult.status !== 'ok' || !isPlainObject(prevResult.value)) {
    return false;
  }
  const previous = normalizeStoreData(prevResult.value);
  evaluateBadges(previous, computeStoreStreak(previous));
  const current = loadWimHofStore();

  const ok = persistAtomically([
    { key: STORAGE_KEYS.STORE_PREV, value: current },
    { key: STORAGE_KEYS.STORE, value: previous },
    { key: STORAGE_KEYS.CHALLENGE, value: previous.challengeDays },
    { key: STORAGE_KEYS.PUSHUP_HISTORY, value: previous.pushUpHistory },
    { key: STORAGE_KEYS.BADGES, value: previous.badges },
    { key: STORAGE_KEYS.BUBBLE_HISTORY, value: previous.breathingHistory.map(toLegacyBubbleRecord) },
    { key: STORAGE_KEYS.HYDRO_HISTORY, value: previous.coldHistory.map(toLegacyHydroRecord) },
  ]);
  if (ok) broadcastStoreUpdate();
  return ok;
}
