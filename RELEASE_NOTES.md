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
