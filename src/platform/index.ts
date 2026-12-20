// Platform abstraction entry point.
export type { RuntimeKind, PlatformInfo, TauriBridgeAPI, HapticType, DesktopPlatform } from './types';
export {
  getRuntimeKind,
  isTauri,
  isCapacitorNative,
  isWeb,
  getTauriPlatform,
  getPlatformInfo,
} from './runtime';
export { getTauriBridge, isTauriRuntime } from './tauri';
export {
  platformStorage,
  storageGetItem,
  storageSetItem,
  storageRemoveItem,
  storageGetJson,
  storageSetJson,
  initStorage,
  __resetStorageBackend,
} from './storage';
export {
  enableKeepAwake,
  disableKeepAwake,
  isKeepAwakeActive,
  __resetKeepAwakeForTests,
} from './keepAwake';
export { triggerHaptic } from './haptics';
export { registerBackButtonHandler } from './lifecycle';
export type { BackButtonHandler } from './lifecycle';
