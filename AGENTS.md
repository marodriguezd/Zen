# Zen — Repository Manual (deterministic)

This manual is normative. Every rule states its **enforcement**: the exact test, script, or CI step that makes the rule true. If a rule has no mechanism, it is marked **«solo disciplina»** — it binds by agreement, not by automation, and the mark stays until someone writes the mechanism. When you change code that a cited mechanism pins, update the mechanism and this manual in the same change.

Repository: `marodriguezd/Zen`. Current version: **1.1.1**.

---

## 1. What this project is (facts, pinned by tests)

- Zen is an offline-first Wim Hof Method hub: breathing/retention, cold/contrast showers, a 20-day cold challenge, an apnea push-up test, and a vitality dashboard. No accounts, no telemetry, no runtime network.
- Stack, exactly as pinned in `package.json`: React 19.3, Vite 8.4, TypeScript 7.0, Capacitor 9.1.1 (Android), Tauri v2 (desktop), vite-plugin-pwa 2 (web). Custom CSS design tokens under `src/styles/`; no Tailwind, no CSS framework.
  - Enforcement: `tests/release/release-metadata.test.js` **R1** (identity, no Electron remnants in `package.json`), `scripts/validate-build.mjs` (fails if `electron`/`electron-builder` reappear as dependencies or if `@tauri-apps/cli` / `@tauri-apps/api` go missing).
- App identity is one value everywhere: `com.marodriguezd.zen` / `Zen`.
  - Enforcement: **R1** (Tauri `identifier` + `productName`), **R2** (Capacitor `appId`/`appName` in `capacitor.config.ts` must match), platform suite `tests/platform/tauri-security.test.js` **P8**.
- `Bubble-Breathing/` and `Hydrocicle/` are **vendored in-tree** (since Dec 2026). Their standalone repositories are legacy and receive no development. Edit the modules here, like any other Zen code.
  - Enforcement: **R35** (`tests/release/release-metadata.test.js`) — `THIRD-PARTY-NOTICES.md` must document both modules' license status (Apache-2.0, each folder keeps its own `LICENSE`).

## 2. The verification gates (run all of them before claiming done)

```bash
pnpm run test            # tests/runner.js           — 95 tests (tiers T1–T6)
pnpm run test:platform   # tests/runner-platform.js  — 26 tests (P1–P24)
pnpm run test:release    # tests/runner-release.js   — 46 tests (R1–R46)
pnpm run build           # tsc -b && vite build
pnpm run validate        # node scripts/validate-build.mjs
pnpm run typecheck:strict
```

- The three runners discover their suites differently; know which you are extending:
  - `tests/runner.js` lists its tier files **by hand** in `TEST_TIERS` — a new functional test file must be registered there or it never runs. It only counts test names matching `^T[1-6]\.`.
  - `tests/runner-platform.js` and `tests/runner-release.js` **auto-discover** every `*.test.js` in `tests/platform/` / `tests/release/`; they only count names matching `^P\d+\.` / `^R\d+\.`.
- CI is the real gate: `.github/workflows/ci.yml` ("Test suites + web build") runs on **every pull request and every push to `main`**, with `contents: read` only, and executes the three suites, `pnpm run build`, and `scripts/validate-build.mjs`. A change that is green only on your machine is not done.
  - Enforcement: the workflow itself; **R38** (`tests/release/release-race.test.js`) pins least-privilege permissions across workflows.
- Installs are reproducible or they do not happen: every workflow installs with `pnpm install --frozen-lockfile` from the committed `pnpm-lock.yaml`.
  - Enforcement: **R39** (`tests/release/release-race.test.js`) plus the install steps in all four workflows (`ci.yml`, `pages.yml`, `android.yml`, `desktop.yml`).
- CI runs **Node 24** (`node-version: 24`, pnpm 11 via `pnpm/action-setup@v4`) in every workflow. This is load-bearing, not cosmetic: the Capacitor 9 CLI refuses to run on Node < 24, which is how the v1.1.0 APK shipped empty.
  - Enforcement: the `node-version: 24` pin in each workflow's setup step, and the Capacitor CLI's own hard failure below 24. No test pins the number — do not lower it.

## 3. Version and release protocol

- **Single source of truth**: `package.json` → `"version"` (semver). Everything else derives or must match:
  - `src-tauri/tauri.conf.json` → `"version"` equals it. Enforcement: **R3**.
  - `src-tauri/Cargo.toml` → `version` must equal it too, but **no test pins this pair** — keeping them in step is **«solo disciplina»**; check it whenever the version moves.
  - Android `versionName` in `android/app/build.gradle` equals it; `versionCode` derives monotonically from the CI `BUILD_NUMBER`. Enforcement: **R33** (`tests/release/tag-apk-guard.test.js`).
  - `ABOUT.md` header states the same version (`v<version>`). Enforcement: **R46** (`tests/release/release-metadata.test.js`).
  - README download links point at the pinned tag asset `releases/download/v<version>/Zen-<version>.apk`, never at the floating `latest`. Enforcement: **R31**.
  - Artifact names are canonical and computed, never hand-typed: `Zen-<version>.apk/.dmg/.msi/.AppImage` from `scripts/release-meta.mjs`. Enforcement: **R4** (names + `--tag=v<version>` gate: a mismatched tag exits non-zero), **R45** (notes carry the real links).
- **Releases happen only from `v*` tags.** Branch and manual (workflow_dispatch) runs never publish.
  - Enforcement: **R32** (publish step gated on `startsWith(github.ref, 'refs/tags/v')`, no `latest` fallback, no dispatch input selects a target), **R34** (publish refuses non-version tags), **R30** (publish step is fail-closed), **R24/R28** (tag builds run only `assembleRelease`; a failed release build fails the job — no silent debug fallback).
- **The two publishers share one release, race-safely.** `android.yml` and `desktop.yml` upload disjoint asset sets to the same tag's release with `--clobber`; neither may delete the release the other is writing.
  - Enforcement: **R29** (release step never deletes the shared release), **R36** (both workflows use the same view-then-create strategy), **R37** (asset sets are disjoint), **R23** (the published payload is exactly the expected set), **R20/R21/R22** (manifest + SHA-256 checksums agree and are deterministic), **R13/R14** (`scripts/make-checksums.mjs` emits verifiable manifests and fails loudly on empty input).
- **Release notes are generated**, from `scripts/release-meta.mjs --notes`, by both workflows — never hand-edited per workflow. Enforcement: **R44**, **R45**.
- **Publish permissions are minimal**: workflows default to `contents: read`; `contents: write` exists only inside the tag-gated publish job of `android.yml`. Enforcement: **R38**, **R43**.
- **Production signing comes only from secrets.** Tag builds require `ANDROID_KEYSTORE_BASE64` (+ password/alias secrets) and fail fast without them; the ephemeral dev keystore is for branch builds only. The decoded keystore is `android/app/ci-release-key.jks`, gitignored, never committed.
  - Enforcement: **R41** (test) and the "Guard — production tags require the production keystore" step in `android.yml`; **R15** (signing is optional overall: unsigned builds still work), **R25/R26/R27** (prepare/manifest guards reject debug APKs on tags).
- **An APK without the web bundle is a failed build.** After `cap sync`, `android.yml` asserts `android/app/src/main/assets/public/index.html` exists and fails the job otherwise (the v1.1.0 incident: sync died silently and Gradle packaged an empty shell).
  - Enforcement: the "Guard — web bundle present in Android assets" step in `.github/workflows/android.yml` (runs on every Android build; no unit test pins it).
- **GitHub Actions are pinned to the majors the tests expect.** In particular `actions/upload-artifact@v7` is asserted literally by **R32** and **R42**; bumping an Action means updating its pinning tests in the same change. Pipeline logs ship as bounded artifacts (7-day retention), never as telemetry branch pushes. Enforcement: **R42**, **R16**.
- Desktop bundles: Tauri targets `dmg`, `msi`, `appimage`, `deb` (`src-tauri/tauri.conf.json` → `bundle.targets`); the canonical published downloads are DMG/MSI/AppImage, renamed to the release-meta names by `desktop.yml`. Enforcement: **R3**, **R9/R10/R11** (per-target and per-density icons exist with genuine native magic bytes), platform **P11**.

## 4. Platform and security invariants

- **One shared React layer; platform differences live only behind `src/platform/`.** Runtime detection (`tauri` / `capacitor` / `web`) is centralized in `src/platform/runtime.ts`; storage, haptics, keep-awake, and lifecycle go through that barrel — no per-platform business-logic forks.
  - Enforcement: platform suite `tests/platform/platform-abstraction.test.js` **P1–P7**, `tests/platform/cross-platform-matrix.test.js` **P15–P19** (single storage abstraction, platform-agnostic audio/haptics, deterministic runtime matrix, persistence never requires network).
- **Persistence flows through `src/platform/storage.ts`** (localStorage with in-memory fallback and JSON safety) into the unified store `src/services/zenStore.ts`. Backup import is a validated, atomic operation: foreign/future/malformed payloads are rejected or sanitized, a failed import rolls back, and legacy `omega_*` keys migrate to `zen_*` exactly once.
  - Enforcement: **P2**, and the functional suite Tier 5 (`tests/store/zen-store.test.js`, T5.S1–S12, T5.M1–M5) and Tier 6 (`tests/sessions/block2-sessions.test.js`).
- **CSP is strict and identical in spirit everywhere**: `default-src 'self'`, `script-src 'self'` in `index.html` and in the Tauri shell (`src-tauri/tauri.conf.json` → `app.security.csp`). Enforcement: **P22**, **P23** (`tests/platform/csp.test.js`).
- **The Tauri shell is a locked-down single window**: stable identifier, navigation locked to the bundled app, no dev-server URL in production, and exactly one allowlisted bridge command (keep-awake) with strict boolean payload validation — no raw IPC surface.
  - Enforcement: `tests/platform/tauri-security.test.js` **P8–P10**, release suite `tests/release/tauri-production.test.js` **R5–R8**, **P24**.
- **Android is offline by construction**: no `INTERNET` permission, `allowBackup=false` so WebView localStorage is never cloud-backed. Enforcement: `tests/platform/android-privacy.test.js` **P20**, **P21**.
- **No credentials in the repo, ever.** `.gitignore` blocks keystores (`*.jks`, `*.keystore`, `android/app/ci-release-key.jks`) and agent state (`.agents/`, `.opencode/`).
  - Enforcement: **R17** (no signing credentials tracked), **R18** (`.gitignore` blocks future credential commits), **R40** (`.opencode/` state is never tracked product content), **R19** (release scripts and workflows contain no machine-specific paths).

## 5. Engineering rules for the app code

- **Timers never count ticks.** Every timer/interval computes elapsed time from monotonic timestamp deltas (`performance.now()` accumulators), so background throttling cannot accumulate drift.
  - Enforcement: functional suite `tests/tier1-features/r2-gpu-performance.test.js` **T1.R2.5**, `tests/tier2-boundaries/r2-perf-boundaries.test.js` **T2.R2.2** (long-duration drift simulation), `tests/sessions/block2-sessions.test.js` **T6.5** (hub timers on `performance.now()` accumulators).
- **Animations mutate only `transform`, `opacity`, and `will-change`.** No animated `width`/`height`/`margin`/`top`, no `box-shadow` keyframes — layout thrash and paint storms are treated as defects.
  - Enforcement: **T1.R2.1–T1.R2.4** (`tests/tier1-features/r2-gpu-performance.test.js`), frame budgets in **T2.R2.1**.
- **Design tokens are the only styling source**: `src/styles/tokens.css` (+ `glassmorphism.css`, `animations.css`, `hub.css`, `responsive.css`, `fonts.css`). Fonts are bundled locally; no remote font or asset dependency at runtime.
  - Enforcement: `tests/tier1-features/r1-design-tokens.test.js`, `tests/tier2-boundaries/r1-design-boundaries.test.js`, **R12** (fonts bundled, no remote dependency), **T2.R2.5** (typography clamp bounds).
- **Strict TypeScript covers the data boundary**: `src/services/zenStore.ts` and `src/platform/` compile under `strict: true` via `tsconfig.strict.json`; the base config stays non-strict for the rest of the app. Widen the strict `include` list module by module as code is cleaned.
  - Enforcement: `pnpm run typecheck:strict` (script exists and must stay green) — **but no workflow invokes it**; CI runs `tsc -b` (base config) via `pnpm run build`. Keeping strict green on changes to those modules is **«solo disciplina»** until it is wired into `ci.yml`.
- **Health warnings are product content, not decoration.** The localized safety warnings (`safetyWarningShort` / `safetyWarningFull` in `src/translations.ts`, all 7 languages) ship with the breathing and cold features and are shown before practice; the challenge runner gates each day behind its safety check (`src/components/ChallengesScreen.tsx`).
  - Enforcement: functional suite coverage of the challenge and session flows (`tests/tier4-scenarios/wim-hof-suite.test.js` T4.S6, T4.S11); the exact wording of the warnings is **«solo disciplina»** — review it like medical copy, because it is.

## 6. Repository structure (as built, not as imagined)

```text
src/                  React app: components/, hooks/, platform/, services/, styles/, types/, translations.ts, App.tsx
Bubble-Breathing/     Vendored breathing module (Apache-2.0, own LICENSE)
Hydrocicle/           Vendored cold/contrast module (Apache-2.0, own LICENSE)
android/              Capacitor 9 Android project (minSdk 26, compileSdk 37 — android/variables.gradle)
src-tauri/            Tauri v2 shell (Rust): tauri.conf.json, capabilities/, src/
public/               Static assets: soundscapes (ocean/rain/whitenoise .mp3), icons, manifest
scripts/              validate-build.mjs, release-meta.mjs, make-checksums.mjs, make-manifest.mjs, generate-icons.py
tests/                runner.js (T1–T6, hand-registered), runner-platform.js (P), runner-release.js (R) + helpers/
.github/workflows/    ci.yml (PR + main gate), android.yml, desktop.yml, pages.yml (GitHub Pages demo)
docs/                 SIGNING.md and doc assets only
```

- The web build is a real PWA: `vite.config.ts` precaches the full bundle (`registerType: 'autoUpdate'`) and `pages.yml` deploys it to GitHub Pages. Enforcement: **P14** (icons, Vite base, validator present), `scripts/validate-build.mjs`.

## 7. Rules that are «solo disciplina» (no mechanism yet)

Be honest about these; do not cite them as enforced:

1. Running `pnpm run typecheck:strict` before merging changes to `src/services/zenStore.ts` or `src/platform/` — the script exists, CI does not call it (§5).
2. The exact wording of the localized health warnings (§5).
3. Preserving existing comments and architectural rationale when editing — no lint or test checks this.
4. Keeping this manual in sync when a pinned mechanism changes — the tests will fail, but nothing fails *because the manual went stale*; R46 covers only the `ABOUT.md` version header.
5. Local scratch and agent state live in `.agents/` / `.opencode/` (both gitignored; only `.opencode/` tracking is test-pinned by R40).
6. `src-tauri/Cargo.toml` → `version` matching `package.json` (§3) — no test pins the pair.
