// Platform capability facade delegating to ../platform.
// Routes KeepAwake (Tauri set_keep_awake command -> Capacitor plugin ->
// Web WakeLock) and Haptics. The Window bridge declarations live in
// ../platform/types (tauriAPI / Capacitor).
export type { HapticType } from '../platform/types';
export {
  enableKeepAwake,
  disableKeepAwake,
  triggerHaptic,
  registerBackButtonHandler,
} from '../platform/index';
