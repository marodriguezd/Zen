# 🤖 Zen — Agent Operating System & Repository Guidelines

Welcome to **Zen** (repository `marodriguezd/Zen`). This document provides authoritative guidelines, architectural context, and development rules for AI coding agents operating on this repository.

---

## 🎯 1. Project Overview & Philosophy

**Zen** is a production-grade, offline-first multiplatform application unifying the **Wim Hof Method** with sacred geometry, 432Hz soundscapes, and advanced vitality tracking.

- **Stack**: React 19, TypeScript, Vite, custom CSS design tokens (`src/styles/` — no Tailwind).
- **Targets**: Android (Capacitor 9), Desktop (Tauri v2 for macOS, Windows, Linux), and Modern Web (PWA + GitHub Pages Demo).
- **Vendored modules** (in-tree since Dec 2026; formerly git submodules):
  - `Bubble-Breathing/`: Rhythmic breathing, retention open stopwatch, and recovery breath holds. Vendored from [`marodriguezd/Bubble-Breathing`](https://github.com/marodriguezd/Bubble-Breathing) at commit `76c909e` (Apache-2.0).
  - `Hydrocicle/`: Contrast shower protocols, 20-day cold challenge, and water temperature tracking. Vendored from [`marodriguezd/Hydrocicle`](https://github.com/marodriguezd/Hydrocicle) at commit `c5f41f1` (Apache-2.0).
  - The standalone Bubble-Breathing and Hydrocicle repositories are **legacy**: no new development happens there. Zen is the single living repository; edit the modules here, in-tree, like any other Zen code.
- **Local Agent Context**: Stored in [`.agents/`](file:///.agents/) (gitignored; includes original prompts, test infra notes, and scratchpads).

---

## ⚡ 2. Rules of Engagement for Agents

1. **RTK Command Prefix**: Always prefix terminal commands with `rtk` (e.g. `rtk pnpm run test`, `rtk git status`).
2. **ADHD Output Style**:
   - Lead with the answer, command, path, or code snippet first.
   - Number multi-step work with one bounded action per step.
   - Conclude each response with one next action doable in under 2 minutes.
   - Cap lists to 5 items.
   - No conversational fluff, preamble, recaps, or sign-offs.
3. **Documentation & Comment Integrity**: Preserve existing comments, docstrings, and architectural rationale unless specifically asked to refactor them.
4. **Zero-Drift Architecture**: Any timer or interval must calculate elapsed time using monotonic timestamp deltas (`performance.now()`) to prevent cumulative background lag.
5. **GPU Acceleration**: Animations and visual transitions must strictly use `transform`, `opacity`, and `will-change`. Avoid layout thrashing (`width`, `height`, `margin`, `top`, or `box-shadow` animations).

---

## 🛠️ 3. Core Developer & Verification Commands

All changes must be verified against the test suites before completing a turn:

```bash
# Functional 6-Tier Test Suite (95 tests: Features, Boundaries, Combinations, Scenarios, Store, Sessions)
rtk pnpm run test

# Platform Suite (26 tests: Tauri security, Capacitor config, Native APIs)
rtk node tests/runner-platform.js

# Release & Hardening Suite (45 tests: Metadata, Checksums, Tag guards, Manifests)
rtk node tests/runner-release.js

# Build & Validation
rtk node scripts/validate-build.mjs
rtk pnpm run build
rtk pnpm run android:sync
```

---

## 📁 4. Repository Structure

```text
Zen/
├── .agents/               # 🔒 Local agent memory, prompt history, scratchpads (GITIGNORED)
├── .github/workflows/     # CI/CD pipelines (ci.yml, android.yml, desktop.yml, pages.yml)
├── Bubble-Breathing/      # Vendored module (in-tree): Breathwork engine
├── Hydrocicle/            # Vendored module (in-tree): Cold exposure & contrast shower engine
├── android/               # Capacitor 9 native Android wrapper
├── docs/assets/           # Documentation screenshots & GIFs (kept out of dist/)
├── src-tauri/             # Tauri v2 desktop shell (Rust: window, CSP, keep-awake command)
├── public/                # Static assets, soundscapes, web manifest
├── scripts/               # Build, icon generation, manifest, and checksum tools
├── src/                   # Core application source code
│   ├── components/        # Modals, navigation, charts, badge display
│   ├── hooks/             # Custom React hooks (useZenStats, useTranslation)
│   ├── platform/          # Native hardware abstraction (Haptics, KeepAwake)
│   ├── services/          # Audio engine (zenAudioService) and persistence
│   ├── styles/            # Design tokens, themes, glassmorphism CSS
│   └── types/             # Typed WindowEventMap declarations (events.d.ts)
├── tests/                 # Automated test runners and suites
├── ABOUT.md               # User-facing project description and features
├── AGENTS.md              # 👈 You are here: agent instructions
├── README.md              # Project documentation and installation guides
└── package.json           # Single source of truth for versioning
```

---

## 🚀 5. Release & Versioning Protocol

- **Single Source of Truth**: `package.json` `"version"` (semver).
- **Android Version**: [`android/app/build.gradle`](file:///android/app/build.gradle) `versionName` **must** match `package.json`.
- **Git Tags**: Production releases trigger on `v*` tags (e.g. `v1.1.1`).
- **Concurrent CI Publishes**: Both `android.yml` and `desktop.yml` upload platform-scoped assets (`manifest-android.json`, `SHA256SUMS-android.txt` vs `manifest-*.json`, `SHA256SUMS-desktop.txt`) with race-safe clobbering to GitHub Releases.
- **Signing**: Secrets provide production keys (`ANDROID_KEYSTORE_BASE64`); dev/ephemeral keystores are used automatically when secrets are absent. Never commit private keys or `.jks` files.
