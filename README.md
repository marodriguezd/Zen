# Zen - Conscious Breathwork & Cold Adaptation Hub

<div align="center">
  <img src="public/assets/icon.svg" alt="Zen Logo" width="128" height="128">
  <h3>Open Source Multiplatform Vitality & Breathwork Suite for Android, Windows, macOS & Linux</h3>

  [![Build & Release Android APK](https://github.com/marodriguezd/Zen/actions/workflows/android.yml/badge.svg)](https://github.com/marodriguezd/Zen/actions/workflows/android.yml)
  [![Build & Release Desktop](https://github.com/marodriguezd/Zen/actions/workflows/desktop.yml/badge.svg)](https://github.com/marodriguezd/Zen/actions/workflows/desktop.yml)
  [![Latest Release](https://img.shields.io/github/v/release/marodriguezd/Zen?color=4ca1af&label=Release)](https://github.com/marodriguezd/Zen/releases/latest)
  [![Capacitor](https://img.shields.io/badge/Capacitor-9-119EFF?logo=capacitor&logoColor=white)](https://capacitorjs.com/)
  [![Tauri](https://img.shields.io/badge/Tauri-Desktop-24C8D8?logo=tauri&logoColor=white)](https://tauri.app/)
  [![License: GPL v3](https://img.shields.io/badge/License-GPLv3-blue.svg)](LICENSE)

  [Overview](#overview) • [Downloads](#multiplatform-downloads-v115) • [Features](#key-features) • [Architecture](#architecture--tech-stack) • [Legal Notice](#legal-notice--trademark-disclaimer) • [License](#license)

  **English** · [Español](README_ES.md) · [Deutsch](README_DE.md) · [Français](README_FR.md) · [Italiano](README_IT.md) · [中文](README_ZH.md)

  [Security policy](SECURITY.md) • [Changelog](CHANGELOG.md)
</div>

---

## Overview

**Zen v1.1.5** is an independent, 100% Free and Open Source production-grade vitality and wellness application available natively across **Android**, **Windows**, **macOS**, and **Linux**. Inspired by the Wim Hof Method, sacred geometry, and 432Hz harmonic acoustic tuning, Zen delivers an offline-first, zero-telemetry private sanctuary combining:

1. 🌬️ **[Bubble Breathing](https://github.com/marodriguezd/Bubble-Breathing)**: Rhythmic deep breathing with multi-layer concentric ripple hexagons, retention apnea open stopwatch, personal best tracking, and recovery breath holds.
2. 🧊 **[HydroCycle](https://github.com/marodriguezd/Hydrocicle)**: Contrast therapy (hot/cold intervals), cold shower tracking, and water temperature logging (°C / °F).
3. ❄️ **20-Day Cold Shower Challenge**: 4-week progressive cold adaptation protocol (15s, 30s, 45s, 60s) with 432Hz Tibetan bowl chimes and calendar streak tracking.
4. 💪 **Apnea Push-Up Test**: Measure muscular endurance and oxygen efficiency during empty-lung retention with timers driven by performance.now() deltas.
5. 📊 **Vitality & Progress Dashboard**: 28-day calendar heatmap with monthly adherence overview, 10 collectible hexagonal achievement badges with live progress bars, and offline JSON backup/restore.

---

## Multiplatform Downloads (v1.1.5)

Pre-compiled native binaries for all major platforms are built and published automatically via GitHub Actions:

| Platform | Package Format | Direct Download Link |
| :--- | :--- | :--- |
| **Android** | APK (Capacitor 9) | 👉 **[Download Zen-1.1.5.apk](https://github.com/marodriguezd/Zen/releases/download/v1.1.5/Zen-1.1.5.apk)** |
| **macOS** | DMG (Apple Silicon & Intel) | 👉 **[Download Zen-1.1.5.dmg](https://github.com/marodriguezd/Zen/releases/download/v1.1.5/Zen-1.1.5.dmg)** |
| **Windows** | MSI Installer | 👉 **[Download Zen-1.1.5.msi](https://github.com/marodriguezd/Zen/releases/download/v1.1.5/Zen-1.1.5.msi)** |
| **Linux** | Universal AppImage | 👉 **[Download Zen-1.1.5.AppImage](https://github.com/marodriguezd/Zen/releases/download/v1.1.5/Zen-1.1.5.AppImage)** |

> **Verification**: Checksums are provided for every artifact. Verify Android downloads with `sha256sum -c SHA256SUMS-android.txt` and desktop binaries with `sha256sum -c SHA256SUMS-desktop.txt`.

## Screenshots

**Desktop**

![Home](docs/assets/screenshot-desktop-home.png)

![Breathing](docs/assets/screenshot-desktop-breathing.png)

![Cold / HydroCycle](docs/assets/screenshot-desktop-cold.png)

![Challenges](docs/assets/screenshot-desktop-challenges.png)

![Progress](docs/assets/screenshot-desktop-progress.png)

**Android**

![Breathing on Android](docs/assets/screenshot-mobile-breathing.png)

![Cold on Android](docs/assets/screenshot-mobile-cold.png)

![Challenges on Android](docs/assets/screenshot-mobile-challenges.png)


---

## Key Features

- **Multiplatform & Responsive**:
  - The layout adapts from mobile touch screens (safe-area insets, 5-tab bottom navigation, haptics) to desktop ultrawide monitors (Navigation Rail, multi-column dashboard, scalable UI factor).
- **Sacred Geometry & 432Hz Soundscapes**:
  - Continuous curvature rounded hexagon visualizer with multi-ring ripple animations and live phase indicators (`Inhale • Hold • Exhale`).
  - Native Web Audio synthesizer generating 432Hz Tibetan singing bowls and meditation chimes without external network requests or audio assets.
- **Multilingual Support (6 Languages)**:
  - English 🇬🇧, Spanish 🇪🇸, French 🇫🇷, German 🇩🇪, Italian 🇮🇹, and Simplified Chinese 🇨🇳.
- **Privacy & 100% Offline-First**:
  - No cloud accounts, zero telemetry, no third-party analytics, and bundled local typography (Outfit). Full JSON export/import for complete user data sovereignty.
- **Native Hardware Integration**:
  - Automatic screen wake lock (`KeepAwake` plugin on Android / `keepawake` crate via the `set_keep_awake` command on desktop) prevents screen dimming during breath retention and showers.
  - Hardware back-button routing with safety exit confirmation modals to protect active timers.

---

## 5-Tab Suite Architecture

| Tab | Feature | Highlights |
| :--- | :--- | :--- |
| **Home** | Overview & Routines | Combined daily streak, quick start actions, routine checklist, and aggregated metrics. |
| **Breathing** | Bubble Breathing | Rhythmic hyperventilation, empty lung retention stopwatch, and 15s recovery breath hold. |
| **Cold** | HydroCycle & Exposure | Hot/cold interval cycles, free cold shower mode, and 432Hz acoustic cues. |
| **Challenges** | 20-Day Challenge & Push-Ups | 4-week cold adaptation schedule and apnea push-up counter. |
| **Progress** | Vitality Dashboard | 28-day heatmap, 10 hexagonal badges, and JSON backup/restore. |

---

## Legal Notice & Trademark Disclaimer

- Independent Project: Zen is an independent open-source project and is **not affiliated, associated, authorized, endorsed by, or in any way officially connected** with Wim Hof, Innerfire B.V., or any of their subsidiaries or affiliates.
- Nominative Fair Use: Any references to the "Wim Hof Method", "Wim Hof", or related terminology are used solely for descriptive, informational, and historical nominative fair use purposes to describe traditional breathwork and cold exposure techniques.
- Health & Safety Advisory: Deep breathing with retention and extreme cold exposure induce powerful physiological effects. Never practice breath retention or hyperventilation in water, while driving, standing up, or operating machinery. Never practice cold immersion alone in open water; exit the cold and breathe normally if you feel dizzy, numb, or unwell. Consult a physician prior to practicing if you have cardiovascular conditions, epilepsy, or are pregnant. These techniques are not medical treatment.

---

## Architecture & Tech Stack

- Structure: a single PNPM project. The breathing and cold-exposure modules — originally the separate `Bubble-Breathing` and `Hydrocicle` projects — were rebuilt natively in `src/components/` for 1.2.0: Zen is the single living repository and the standalone module repos remain as legacy.
- One shared React/Vite layer: `src/` stays platform-agnostic. All native differences live in the small explicit adapter `src/platform/` (`runtime`, `storage`, `keepAwake`, `haptics`, `lifecycle`). `src/services/nativeService.ts` is a thin backward-compatible facade over it, with no duplicated business logic.
- Capacitor 9 Android: Native wrapper generating the standard Android Gradle project in `android/` (`com.marodriguezd.zen`).
- Tauri desktop (macOS / Windows / Linux): A thin Rust shell (`src-tauri/`) around the same web bundle, with no bundled Chromium: the OS webview renders the app. Secure defaults: strict CSP in `tauri.conf.json` (same policy the Electron header used), a minimal capability set (`core:default` + `os:default` only), exactly one allowlisted bridge command (`set_keep_awake`, strictly typed boolean, adapted in `src/platform/tauri.ts` to the same `setKeepAwake` contract), navigation locked to the bundled app (external `https://` opens in the OS browser, everything else denied), release builds compiled without devtools, and the `keepawake` crate for display-sleep inhibition (the `powerSaveBlocker` equivalent). Packaged with the Tauri bundler as DMG / MSI / AppImage (+ deb) with native `.icns` / `.ico` / PNG icons.
- Automated CI/CD: [`android.yml`](.github/workflows/android.yml) builds the release APK on `ubuntu-latest`; [`desktop.yml`](.github/workflows/desktop.yml) builds DMG on `macos-latest`, MSI on `windows-latest`, and AppImage on `ubuntu-latest`. No cross-compilation.

### Platform compatibility matrix

| Capability | Android (Capacitor 9) | macOS (Tauri) | Windows (Tauri) | Linux (Tauri) | Web fallback |
|---|---|---|---|---|---|
| App ID | `com.marodriguezd.zen` | `com.marodriguezd.zen` | `com.marodriguezd.zen` | `com.marodriguezd.zen` | n/a |
| Keep screen awake | KeepAwake plugin | `keepawake` crate via `set_keep_awake` command | `keepawake` crate via `set_keep_awake` command | `keepawake` crate via `set_keep_awake` command | Screen Wake Lock API |
| Haptics | `@capacitor/haptics` | safe no-op | safe no-op | safe no-op | `navigator.vibrate` |
| Back navigation | `App.backButton` → exit/modal | in-app React state | in-app React state | in-app React state | browser history |
| Storage | `localStorage` (WebView) | `localStorage` (webview) | `localStorage` (webview) | `localStorage` (webview) | `localStorage` (+ memory fallback) |
| Audio | Web Audio | Web Audio | Web Audio | Web Audio | Web Audio |
| Safe areas | `viewport-fit=cover` + `env()` | window chrome native | window chrome native | window chrome native | `env()` |
| Offline | 100% offline (bundled Outfit woff2) | 100% offline (bundled Outfit woff2) | 100% offline (bundled Outfit woff2) | 100% offline (bundled Outfit woff2) | 100% offline |
| Artifact | `Zen-<version>.apk` | `Zen-<version>.dmg` | `Zen-<version>.msi` | `Zen-<version>.AppImage` | `dist/` |

### Commands

```bash
pnpm dev              # web development (Vite)
pnpm build            # TypeScript + Vite production build → dist/
pnpm test             # functional suite (90 tests)
pnpm run test:platform # platform suite (28 tests: abstraction, Tauri, packaging, matrix)
pnpm run test:release # release suite (51 tests: metadata, security, icons, checksums, CI)
pnpm run gauntlet      # the full gate: format, lint, types, all three suites, validate, Rust (identical in CI)
pnpm run validate     # fail-fast packaging validator (targets, security, configs)
pnpm run icons        # regenerate native icons from public/assets/icon.png
pnpm run release:meta # print deterministic artifact names for package.json version
pnpm run checksums    # SHA-256 manifest for ./release (usage: pnpm run checksums -- <dir>)
pnpm run tauri:dev    # desktop development (Vite + Tauri shell)
pnpm run tauri:build  # desktop packaging for the current OS (Tauri bundler)
pnpm run dist:mac     # → DMG bundle (run on macOS; CI renames to Zen-<version>.dmg)
pnpm run dist:win     # → MSI bundle (run on Windows; CI renames to Zen-<version>.msi)
pnpm run dist:linux   # → AppImage + deb bundles (run on Linux)
pnpm run android:sync # build web + cap sync android
pnpm run android:build # assemble release APK via Gradle
```

### Release flow (`v*` tags)

1. Tag must match the version: `node scripts/release-meta.mjs --tag=v1.1.5` fails CI otherwise (`package.json` is the single source of truth).
2. Each job runs the full gate: `build` → functional tests (90) → platform tests (28) → release tests (51) → `validate`.
3. `android.yml` (ubuntu): syncs Capacitor, assembles the APK, writes `Zen.apk` + `Zen-<version>.apk` + `SHA256SUMS-android.txt` + `manifest-android.json`. Only `v*` tag runs publish to GitHub Releases (`v*` tags require the `ANDROID_KEYSTORE_BASE64` secret); branch builds upload the APK as a CI workflow artifact for testing and never touch a Release.
4. `desktop.yml`: three native jobs package DMG / MSI / AppImage, each with its own `SHA256SUMS.txt` + `manifest.json` workflow artifact. On tags, `release-desktop` runs when the Windows and Linux jobs succeed: `build-mac` is `continue-on-error`, so a macOS job that fails or never gets a runner does not block publication. The job assembles an allowlisted payload (`*.msi`, `*.AppImage`, `manifest-*.json`, `SHA256SUMS-desktop.txt`); the `*.dmg` and `manifest-mac.json` join only when the macOS artifact carries both files, and the release notes are generated with `--without=mac` when it does not. Both workflows share one race-safe strategy (reuse-or-create with clobber-upload fallback, never delete), and platform-scoped checksum/manifest names keep concurrent publishes from overwriting each other.
5. Verify downloads per platform: `sha256sum -c SHA256SUMS-android.txt` (APK) and `sha256sum -c SHA256SUMS-desktop.txt` (desktop). Each manifest entry records version, commit, platform, filename, SHA-256, signing status, and build timestamp.

### Signing: unsigned by default, opt-in

All artifacts build and run **unsigned** with no secrets configured, and CI reports it explicitly per job. To ship signed builds, configure the secrets documented in [`docs/SIGNING.md`](docs/SIGNING.md):

| Platform | Secrets | Effect when absent |
|---|---|---|
| macOS | `MAC_CSC_LINK`, `MAC_CSC_KEY_PASSWORD` (+ `APPLE_ID`, `APPLE_APP_SPECIFIC_PASSWORD`, `APPLE_TEAM_ID` for notarization) | unsigned DMG |
| Windows | `WIN_CSC_LINK`, `WIN_CSC_KEY_PASSWORD` | unsigned MSI (SmartScreen warns, as expected) |
| Android | `ANDROID_KEYSTORE_BASE64`, `KEYSTORE_PASSWORD`, `KEY_ALIAS`, `KEY_PASSWORD` (mandatory for `v*` tags) | ephemeral dev-keystore APK on branch builds (never released) |
| Linux | none | AppImage ships unsigned by design; verify via checksums |

### Branding source of truth

`public/assets/icon.png` (512×512) is the single authoritative artwork. `pnpm run icons` deterministically generates `build/icon.icns` (macOS), `build/icon.ico` (Windows, 7 sizes), and the `build/icons/` PNG set (Linux). Android adaptive launcher icons live in `android/app/src/main/res/mipmap-*/`.

### Offline guarantee

Outfit (variable wght 100–900, latin + latin-ext) is bundled in `src/assets/fonts/` and emitted into `dist/assets/` with relative URLs, so every target renders identically with no network. No remote stylesheets remain. The system stack in `--zen-font-family` is the deterministic fallback.

### Limitations

- Release artifacts are **unsigned** unless the secrets in [`docs/SIGNING.md`](docs/SIGNING.md) are configured.
- The repository contains **no production signing credentials** (enforced by tests `R17`/`R18`). A historical dev keystore was removed from version control without history rewriting (see [`docs/SIGNING.md`](docs/SIGNING.md)); never use it for production.
- Windows MSI requires WiX tooling on the runner (handled automatically in CI; local Windows builds need WiX installed).
- macOS unsigned DMGs need right-click → Open on first launch (Gatekeeper).

---

## Local Development

### Prerequisites
- [Node.js](https://nodejs.org/) (v24)
- [pnpm](https://pnpm.io/) (v11)

### Clone & Run
```bash
git clone https://github.com/marodriguezd/Zen.git
cd Zen
pnpm install
pnpm test
pnpm dev
```

The last command serves the app at http://localhost:5173.

---

## License

This project is free and open-source software, available under the [GNU General Public License v3.0 only](LICENSE) (GPL-3.0-only). The breathing and cold-exposure modules are based on the Apache-2.0 projects Bubble-Breathing and Hydrocicle (see `THIRD-PARTY-NOTICES.md`).
