// Haptic feedback abstraction for Capacitor, Web, and Tauri.
import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import type { HapticType } from './types';
import { isTauri } from './runtime';

export type { HapticType };

export async function triggerHaptic(
  type: HapticType = 'light',
  pattern?: number | number[],
): Promise<void> {
  // Desktop has no vibration actuators.
  if (isTauri()) return;

  // Capacitor native haptics.
  try {
    if (Capacitor.isNativePlatform()) {
      if (pattern !== undefined) {
        if (typeof pattern === 'number' && Number.isFinite(pattern) && pattern > 0) {
          await Haptics.vibrate({ duration: pattern });
          return;
        } else if (Array.isArray(pattern) && pattern.length > 0) {
          let delay = 0;
          for (let i = 0; i < pattern.length; i++) {
            const dur = pattern[i];
            if (i % 2 === 0 && dur > 0) {
              setTimeout(() => {
                Haptics.vibrate({ duration: dur }).catch(() => {});
              }, delay);
            }
            delay += dur;
          }
          return;
        }
      }

      switch (type) {
        case 'light':
          await Haptics.impact({ style: ImpactStyle.Light });
          return;
        case 'medium':
          await Haptics.impact({ style: ImpactStyle.Medium });
          return;
        case 'heavy':
          await Haptics.impact({ style: ImpactStyle.Heavy });
          return;
        case 'selection':
          await Haptics.selectionChanged();
          return;
        case 'success':
          await Haptics.notification({ type: NotificationType.Success });
          return;
        case 'warning':
          await Haptics.notification({ type: NotificationType.Warning });
          return;
        default:
          await Haptics.impact({ style: ImpactStyle.Light });
          return;
      }
    }
  } catch {
    // Fallback to web vibration.
  }

  // Web browser vibration fallback.
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      if (pattern !== undefined) {
        navigator.vibrate(pattern);
      } else {
        const fallbackDurations: Record<HapticType, number | number[]> = {
          light: 15,
          medium: 30,
          heavy: 50,
          selection: 10,
          success: [15, 50, 15],
          warning: [30, 50, 30],
        };
        navigator.vibrate(fallbackDurations[type] ?? 15);
      }
    } catch {
      // Silent no-op on platforms without vibration
    }
  }
}
