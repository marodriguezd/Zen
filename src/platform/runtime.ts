// Runtime detection: Tauri shell > Capacitor native > Web fallback.
import type { PlatformInfo, RuntimeKind } from './types';
import { getTauriBridge, isTauriRuntime } from './tauri';

export function getRuntimeKind(): RuntimeKind {
  if (isTauriRuntime() && getTauriBridge()?.isTauri === true) {
    return 'tauri';
  }
  try {
    // Detect Capacitor platform without eager plugin imports.
    const cap = (typeof window !== 'undefined' &&
      (window as unknown as Record<string, unknown>).Capacitor) as
      | { getPlatform?: () => string; isNativePlatform?: () => boolean }
      | undefined;
    if (cap?.getPlatform) {
      const p = cap.getPlatform();
      if (p !== 'web') return 'capacitor';
    } else if (cap?.isNativePlatform?.()) {
      return 'capacitor';
    }
  } catch {
    // Fall through to web runtime.
  }
  return 'web';
}

export function isTauri(): boolean {
  return getRuntimeKind() === 'tauri';
}

export function isCapacitorNative(): boolean {
  return getRuntimeKind() === 'capacitor';
}

export function isWeb(): boolean {
  return getRuntimeKind() === 'web';
}

export function getTauriPlatform(): string {
  return getTauriBridge()?.platform ?? 'web';
}

export function getPlatformInfo(): PlatformInfo {
  const runtime = getRuntimeKind();
  const platform =
    runtime === 'tauri'
      ? getTauriPlatform()
      : runtime === 'capacitor'
        ? 'android'
        : 'web';
  const hasVibrate =
    typeof navigator !== 'undefined' &&
    typeof navigator.vibrate === 'function';
  const hasWakeLock =
    typeof navigator !== 'undefined' &&
    'wakeLock' in navigator &&
    typeof (navigator as unknown as { wakeLock?: { request?: unknown } })
      .wakeLock?.request === 'function';
  return {
    runtime,
    platform,
    isNative: runtime === 'capacitor',
    isTauri: runtime === 'tauri',
    // Desktop has no vibration actuators; mobile/web may.
    supportsHaptics: runtime !== 'tauri' && (runtime === 'capacitor' || hasVibrate),
    // Tauri uses the keepawake command bridge; wakeLock flag reports web API only.
    supportsWakeLock:
      runtime === 'tauri' || runtime === 'capacitor' || hasWakeLock,
  };
}
