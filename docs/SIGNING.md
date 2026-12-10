# Zen signing and release procedure

## Credential policy

The repository contains **no production signing credentials**. No
`.jks`, `.keystore`, `.p12`, `.pfx`, `.pem`, or `.key` file is tracked
(`R17` regression test), and `.gitignore` blocks them from ever being
committed (`R18`).

- Android production signing comes **only** from the `ANDROID_KEYSTORE_BASE64`
  CI secret. `v*` tag builds **fail fast** without it — dev-signed APKs can
  never be published as releases.
- Desktop signing/notarization is optional and secret-driven (tables below).
- Unsigned local builds are **development artifacts**, never releases.

Historical note: an early development keystore
(`android/app/omega-release-key.jks`) was once committed and was removed
from version control without replacement. It may still exist in Git history
(upstream commit `195b009`). History was deliberately **not** rewritten, so
treat that key as public: never use it for production signing. If the key
was ever used for a public release, rotate the signing identity and, only
after coordinating with all clone owners, consider a history purge with
`git filter-repo` — this is documented, not performed, here.

Never commit keystores, `.p12`/`.pfx` certificates, passwords, or Apple
credentials to the repository.

## Local Android development (no secrets needed)

Generate a throwaway local dev keystore once (gitignored, never committed):

```bash
keytool -genkeypair -keystore android/app/dev-local-key.jks \
  -alias zen-dev -keyalg RSA -keysize 2048 -validity 365 \
  -storepass zen-dev-local -keypass zen-dev-local \
  -dname "CN=Zen Dev, OU=Dev, O=Zen, C=US"
pnpm run android:build
```

(CI branch builds generate an equivalent ephemeral keystore automatically.)

## macOS (Developer ID + notarization)

| Secret | Contents |
|---|---|
| `MAC_CSC_LINK` | base64 of your Developer ID Application `.p12` |
| `MAC_CSC_KEY_PASSWORD` | password for the `.p12` |
| `APPLE_ID` | Apple ID enrolled in the Developer Program |
| `APPLE_APP_SPECIFIC_PASSWORD` | app-specific password for that Apple ID |
| `APPLE_TEAM_ID` | 10-character Team ID |

```bash
base64 -i DeveloperID.p12 | pbcopy   # paste into MAC_CSC_LINK
```

Without these secrets the DMG builds unsigned (ad-hoc). The desktop
workflow maps these same secrets onto Tauri's signing environment
(`APPLE_CERTIFICATE` ← `MAC_CSC_LINK`, `APPLE_CERTIFICATE_PASSWORD` ←
`MAC_CSC_KEY_PASSWORD`); notarization runs automatically via the Tauri
bundler only when `APPLE_ID`, `APPLE_APP_SPECIFIC_PASSWORD`, and
`APPLE_TEAM_ID` are all present.

## Windows (code signing)

| Secret | Contents |
|---|---|
| `WIN_CSC_LINK` | base64 of your code-signing `.pfx`/`.p12` |
| `WIN_CSC_KEY_PASSWORD` | password for the certificate file |

```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes("cert.pfx")) | Set-Clipboard
```

Without these secrets the MSI builds unsigned (Windows SmartScreen will
warn on install — expected for unsigned builds). When present, the
workflow imports the `.pfx` into the runner's certificate store and
passes its thumbprint to the Tauri bundler via a temporary `--config`
override; the committed `tauri.conf.json` never carries a thumbprint.

## Android (release keystore)

| Secret | Contents |
|---|---|
| `ANDROID_KEYSTORE_BASE64` | base64 of your private release `.jks` |
| `KEYSTORE_PASSWORD` | keystore password |
| `KEY_ALIAS` | key alias |
| `KEY_PASSWORD` | key password |

Required for `v*` tags. Branch builds use an ephemeral dev keystore.

## Linux (AppImage)

AppImages ship unsigned by design; no secrets apply. Users verify
authenticity via the published `SHA256SUMS-desktop.txt` and `manifest-*.json`.

## Release procedure (maintainers)

```bash
# 1. Set the single source of truth, then commit it.
#    Edit package.json "version", e.g. "1.0.0".

# 2. Full local gate (must all pass):
pnpm install --frozen-lockfile
pnpm run build
pnpm run test                  # 95 core tests
node tests/runner-platform.js  # 26 platform tests
node tests/runner-release.js   # 45 release tests
node scripts/validate-build.mjs
node scripts/release-meta.mjs --tag=v1.0.0

# 3. Commit, then tag exactly matching package.json:
git tag v1.0.0
git push origin main v1.0.0
```

CI then validates the tag, runs every suite, builds APK (ubuntu),
DMG (macOS), MSI (Windows), AppImage (Linux), and publishes:

- `Zen-<version>.apk`, `Zen.apk` (compat alias), `SHA256SUMS-android.txt`, `manifest-android.json`
- `Zen-<version>.dmg`, `Zen-<version>.msi`, `Zen-<version>.AppImage`
- `manifest-mac.json`, `manifest-windows.json`, `manifest-linux.json`, `SHA256SUMS-desktop.txt`

Checksum/manifest names are platform-scoped on purpose: both workflows
publish to the same tag concurrently, and a shared `SHA256SUMS.txt` /
`manifest.json` name would let the last uploader destroy the other
platform's verification data. Verify each platform file next to the
artifacts it covers.

Each `manifest*.json` entry carries `{ version, commit, platform,
artifact, sha256, signing, builtAt }` — the `signing` field tells you
exactly how that artifact was signed.

## Verifying a release

```bash
sha256sum -c SHA256SUMS-android.txt   # APK + manifest-android.json
sha256sum -c SHA256SUMS-desktop.txt   # DMG + MSI + AppImage + manifest-*.json
```
