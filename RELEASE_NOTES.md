## Zen v1.4.0

Zen 1.4.0 is the Neon release: a full visual redesign of every screen, with no change to how anything works.

The interface now speaks the house language end to end. Dark mode settles into Verdigrís Nocturno — deep green-tinted surfaces with a soft pistachio accent — and light mode gains a proper palette of its own, Verdigrís Mineral, instead of the generic grays it shipped with before. Headlines and figures are set in Syne, body text in Inter, both bundled with the app so they render identically offline.

Each practice keeps its color meaning, re-tuned as tonal palettes: amber for breathing, cyan for apnea, green for recovery, red and blue for the hot and cold phases of the shower. The actions that start a practice — Begin on the hub, Start in the breathing and cold setups, Pause inside a session — share one deep green treatment, and the floating navigation bar's selector is a true squircle, matching the geometry of the rest of the interface.

Sessions, timings, sounds, settings and histories are untouched: everything recorded with earlier versions carries over exactly as it was.

## Zen v1.3.1

Zen 1.3.1 is a one-detail visual fix on the 1.3.0 finura release, spotted in daily use on a real device.

In the breathing session screens, the hexagon breathes with you: at the top of each inhale it swells to 1.35 times its resting size. That growth used to eat into the instruction above it and the phase pills below — Respiration, Apnea, Recovery — because the swell had no room of its own. The hexagon now carries a little more air above and below it in all three session screens (exercise, retention and recovery), sized to the swell itself, so the animated hexagon never touches its neighbours at peak inhale.

Nothing else changes: no behavior, timing, setting or data is touched, and configurations and histories from earlier versions carry over as they are.

## Zen v1.3.0

Zen 1.3.0 is the visual finura release: the interface completes its move to the fleet's Verdigrís line, and the details that used to drift apart become single shared pieces.

The frosted glass is now one recipe everywhere — hub cards, dialogs and menus share the same blur and tint instead of hand-mixed variants. The language menu is the system's dropdown component, the challenge progress bar is the shared progress component, and the bottom navigation bar and the desktop rail are one module, with a spring-animated traveling pill that follows the current destination in both layouts.

Breathing gains a cue shaped by daily practice: a short beep marks the start of the last breath before each apnea, so a round can be followed with your eyes closed. Underneath, settings and history move to the platform's preferences store, and every screen respects the device's safe areas.

Nothing about sessions, timings or data changes: configurations and histories from earlier versions carry over as they are.

## Zen v1.2.4

Zen 1.2.4 fixes a visual defect in the breathing session, spotted on a real device.

In the breathing phase, the phase indicator is a row of bordered pills and the shortcut action is an outlined capsule button. The apnea and recovery phases never received that treatment in the new design line: their indicator fell back to plain text separated by dots, and their actions — Inhale and Recover, Skip Recovery — were plain text too.

All three phases now share the same pill component, with the active phase lit in its own color, and the same capsule button, so the indicator cannot drift apart again. Nothing else changes: session behavior, timings and data are untouched, and configurations and histories from earlier versions carry over as they are.

## Zen v1.2.3

Zen 1.2.3 is a polish release shaped by daily use of the new design.

The estimated session time now reads the same in Breathing and Cold: one format, in the same place — a single line below the settings, right above the start actions, in both modules.

The cold shower loses its ambient sound. The soundscape selector and its rain, ocean and wind tracks are gone from HydroCycle: background music belongs in your own player. The beeps stay, and the volume slider stays with them, because it drives every session cue, from the phase transitions to the final fanfare.

Every screen now shares the same wide layout. Cards run closer to the edges with a small, uniform margin on all five tabs; Challenges, which used to sit noticeably narrower, now spans the same width as the rest.

No behavior, data or settings change beyond the removed soundscape option: configurations saved by earlier versions load as before.

## Zen v1.2.2

Zen 1.2.2 is a visual release: the whole interface moves to the new Mountain design line, with no changes to behavior, data or settings.

**New**

- The bottom navigation is now a floating frosted-glass capsule, detached from the screen edges, with the current destination in a dark green pill; the desktop rail follows the same line.
- The hub is rebuilt around a hero card: the amber breathing hexagon, today's breathing summary and a Start pill, with the streak as a pill in the header and filter chips over the module grid.
- Breathing and cold configuration adopt the new grammar: a session focus card up top, each control in its own rounded card and a solid start pill.
- Sessions are immersive and hide the navigation: breathing keeps its hexagon with the Verdigrís arc, and HydroCycle gains a giant ring whose arc and glow turn red in the hot phase and blue in the cold phase, while controls stay Verdigrís.
- Challenges and Progress follow the same grammar, with an active-challenge focus card and a progress summary card.

Everything else — sessions, records, challenges and backups — works exactly as in 1.2.1.

## Zen v1.2.1

### Fixed

- On Android, the first launch after updating the app could still show the previous version. A service worker that only makes sense for the web app was also registering inside the Android shell, because the shell serves the interface over https://localhost, and it kept serving its cached copy of the old interface until the app was closed completely and reopened. Zen 1.2.1 registers the service worker only in the web runtime and removes any worker or cache an earlier build left inside the native shells, so from now on an update is what you see the first time you open the app after installing it. Nothing else changes: your sessions, history, settings and backups are exactly as they were, and no user data was affected by the bug or by this fix.

The packages for this version (Android APK, macOS DMG, Windows MSI and Linux AppImage) are attached to this release.

## Zen v1.2.0

### Changed

- The whole interface has been rebuilt on Tailwind CSS 4 with shadcn/Radix components. The Hub, both navigation bars, Challenges, Progress, the About dialog and the Apnea Push-Up Test are new code on the new stack, with the same flows, texts and behaviour as before.
- Bubble Breathing and Hydrocicle are no longer bundled sub-apps. Both are now native Zen modules, rewritten in-house and checked session by session against the originals: timings, sounds, records and statistics match, and existing configurations, history and settings carry over untouched — no migration, nothing to set up again.
- Zen now wears Verdigrís, the house theme sampled pixel by pixel from the reference app's real interface: deep slate surfaces, a green primary and frosted-glass dialogs. The breathing hexagon's progress arc and the retention bars have joined the palette, and the cold phase is labelled “Ducha Fría” consistently everywhere.
- Every dependency sits on its latest stable release, among them Capacitor 9.2, Tauri 2.13.1 and Vite 8.4.4.

Zen remains fully offline-first, with zero telemetry: no accounts, no network at runtime, and all of your data stays on your device.

The packages for this version (Android APK, macOS DMG, Windows MSI and Linux AppImage) are attached to this release.

## Zen v1.0.0

First public release of the app, published under its original name, Omega. Zen is an offline-first breathwork and cold exposure hub: all data stays on the device and there is no telemetry.

### Added

- 20-Day Cold Shower Challenge: four progressive weeks from 15 to 60 seconds, with 432 Hz audio cues and calendar completion tracking.
- Apnea Push-Up Test: push-up counter during breath retention, with stopwatch and automatic logging of the result.
- Progress screen: 28-day activity heatmap, 10 hexagonal badges, and JSON backup export and import.
- Rounded hexagon as the visual identity, with a perimeter progress ring.
- 432 Hz audio engine built on Web Audio, with singing bowl and bell tones and haptic feedback.
- Five-tab navigation: Hub, Breathing, Cold, Challenges and Progress.
- Monotonic timers based on performance.now(), so sessions keep time when the app is in the background.
- Interface in six languages: English, Spanish, French, German, Italian and Simplified Chinese.

The packages for this version (Android APK, macOS DMG, Windows MSI and Linux AppImage) are attached to this release.
