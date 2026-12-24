# 🌌 About Zen — v1.3.1

**Zen** is a free, open-source, offline-first hub for the **Wim Hof Method**: guided breathing and retention, cold exposure and contrast showers, an apnea push-up test, and a vitality dashboard that tracks it all. It runs 100% on-device — no accounts, no telemetry, no network at runtime — on Android, Windows, macOS, Linux, and the web.

Built with React 19, Vite 8, and TypeScript 7. Native shells: Capacitor 9 (Android) and Tauri v2 (desktop). License: GPL-3.0-only.

---

## 🧭 The five tabs

Zen is organized into five tabs (`src/components/BottomNav.tsx`):

1. **Hub** — the home dashboard: today's state, quick entry into each practice, and the hexagonal vitality summary.
2. **Breathing** — the native breathing module, based on Bubble-Breathing (see below).
3. **Cold** — the native cold-exposure module, based on Hydrocicle (see below).
4. **Challenges** — the 20-day cold shower challenge, with a safety check before each day's session.
5. **Progress** — history, the 28-day activity heatmap, badges, and data backup.

## 🌬️ Breathing (based on Bubble-Breathing)

- Guided rhythmic breathing rounds with concentric hexagonal ripple animation.
- Open retention stopwatch with personal-best detection and a round-by-round retention bar chart.
- Recovery breath hold, selectable at 10, 15, 20, or 30 seconds.
- Post-round somatic sensation check-ins.
- Soundscapes (ocean, rain, white noise) bundled with the app — they work offline.

## 🧊 Cold exposure (based on Hydrocicle)

- Contrast shower protocols (hot/cold intervals) with guided pacing.
- Calming breath pacing during cold phases (4 s inhale / 6 s exhale).
- Water temperature logging with °C/°F conversion.
- Blind (eyes-free) shower mode: a 5-second preparation buffer and 432 Hz milestone chimes guide the session acoustically.

## 🏆 Challenges and tests

- **20-day cold shower challenge** (`INITIAL_CHALLENGE_DAYS` in `src/services/zenStore.ts`): daily targets progress from 15 s in week 1 to 60 s by day 20, each day gated by a safety reminder.
- **Apnea push-up test** (`src/components/PushUpModal.tsx`): push-ups performed on an empty-lung breath hold, recorded against your retention history.

## 📊 Progress, badges, and your data

- **28-day activity heatmap** aligned to calendar weeks, plus full session history with per-round breakdowns (`src/components/ProgressScreen.tsx`).
- **10 achievement badges** (`INITIAL_BADGES` in `src/services/zenStore.ts`) with live progress toward each unlock.
- **JSON backup**: export your complete store from the Progress tab and import it back (merge or overwrite), on any platform. Imports are validated and legacy Omega-era backups are migrated automatically.
- Everything persists locally through a single storage abstraction — the app never requires a network connection.

## 🎵 Audio, language, and safety

- **432 Hz audio engine** (`src/services/zenAudioService.ts`): a Web Audio synthesizer generating singing-bowl and chime harmonics tuned to 432 Hz — no audio files needed for tones.
- **6 languages**, fully localized: English, Spanish, French, German, Italian, and Simplified Chinese (`src/translations.ts`).
- **Localized safety warnings** in all 6 languages: never practise breath holds or hyperventilation in water, while driving, or standing; never immerse alone in open water; consult a physician first with cardiovascular conditions, epilepsy, or pregnancy.

## 📱 Platforms

- **Android** — signed APK via Capacitor 9 (Android 8.0+, API 26+). The Android build declares no INTERNET permission and disables cloud backup of app data: your practice data stays on the device.
- **Windows** — MSI installer (Tauri v2).
- **macOS** — DMG installer for Apple Silicon and Intel (Tauri v2).
- **Linux** — AppImage portable binary (Tauri v2).
- **Web** — installable PWA with a service worker that precaches the full bundle (code, fonts, and soundscapes) for offline use; the live demo runs on GitHub Pages.

Downloads for the current version are linked from the README; every release ships SHA-256 checksums and per-platform manifests.

## 📜 Licensing

- **Zen** — GNU General Public License v3.0 only (GPL-3.0-only; see `LICENSE`).
- **Bubble-Breathing** and **Hydrocicle** — the breathing and cold-exposure modules are Zen's own native code, based on these Apache-2.0 upstream projects (credited in `THIRD-PARTY-NOTICES.md`). Their standalone repositories are legacy; Zen is the single living codebase.
- Full third-party attribution: `THIRD-PARTY-NOTICES.md`.
