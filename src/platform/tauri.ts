// Tauri desktop bridge: the counterpart of the old Electron preload.
//
// The Tauri shell (src-tauri/) exposes exactly one application command,
// `set_keep_awake`, mirroring the Electron IPC channel
// `zen:set-keep-awake` / powerSaveBlocker contract: a boolean in, the
// resulting state out, non-boolean payloads rejected. This module detects
// the shell and adapts that command to the TauriBridgeAPI shape the rest
// of the platform layer consumes, so nothing outside src/platform needs
// to know the desktop shell changed.
import { invoke } from '@tauri-apps/api/core';
import { platform as osPlatform } from '@tauri-apps/plugin-os';
import type { TauriBridgeAPI } from './types';

// Tauri v2 always injects `__TAURI_INTERNALS__` into the webview; its
// presence is the canonical runtime signal (the Electron preload used to
// inject `window.electronAPI` the same way).
export function isTauriRuntime(): boolean {
  return (
    typeof window !== 'undefined' &&
    ('__TAURI_INTERNALS__' in window || '__TAURI__' in window)
  );
}

function getDesktopPlatform(): string {
  try {
    // plugin-os reports 'macos' | 'windows' | 'linux'; map to the
    // process.platform-style names the platform layer has always used.
    const p = osPlatform();
    if (p === 'macos') return 'darwin';
    if (p === 'windows') return 'win32';
    return p;
  } catch {
    return 'unknown';
  }
}

let cachedBridge: TauriBridgeAPI | undefined;

export function getTauriBridge(): TauriBridgeAPI | undefined {
  if (!isTauriRuntime()) return undefined;
  if (!cachedBridge) {
    cachedBridge = {
      isTauri: true,
      platform: getDesktopPlatform(),
      setKeepAwake: async (enable: boolean) => {
        if (typeof enable !== 'boolean') {
          throw new TypeError('tauriAPI.setKeepAwake expects a boolean');
        }
        return invoke<boolean>('set_keep_awake', { enable });
      },
    };
    // Mirror the old preload global for feature detection parity.
    if (typeof window !== 'undefined') {
      window.tauriAPI = cachedBridge;
    }
  }
  return cachedBridge;
}
