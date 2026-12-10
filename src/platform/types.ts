// Shared platform type definitions for Web, Capacitor, and Tauri runtimes.

export type RuntimeKind = 'tauri' | 'capacitor' | 'web';

export type DesktopPlatform = 'darwin' | 'win32' | 'linux' | 'unknown';

export interface PlatformInfo {
  runtime: RuntimeKind;
  /** Platform identifier ('android', 'web', or OS platform). */
  platform: string;
  isNative: boolean;
  isTauri: boolean;
  supportsHaptics: boolean;
  supportsWakeLock: boolean;
}

// Tauri bridge interface: the desktop shell's only frontend surface
// (src/platform/tauri.ts adapts the shell's `set_keep_awake` command).
export interface TauriBridgeAPI {
  isTauri?: boolean;
  platform?: string;
  setKeepAwake?: (enable: boolean) => Promise<boolean | void>;
}

export type HapticType =
  | 'light'
  | 'medium'
  | 'heavy'
  | 'selection'
  | 'success'
  | 'warning';

declare global {
  interface Window {
    tauriAPI?: TauriBridgeAPI;
    Capacitor?: unknown;
  }
}
