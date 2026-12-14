#!/usr/bin/env node
/**
 * Zen release metadata — single source of truth for versioning.
 *
 * Source of truth: package.json "version".
 * Derives the deterministic artifact names for all four targets:
 *   Zen-<version>.apk / .dmg / .msi / .AppImage
 *
 * Usage:
 *   node scripts/release-meta.mjs [--tag=v1.0.0] [--json]
 *   node scripts/release-meta.mjs [--tag=v1.0.0] --notes[=android|desktop] [--without=mac]
 *
 * With --tag, exits 1 when the Git tag does not match package.json
 * (tag "v1.0.0" must equal version "1.0.0"). CI calls this on every
 * v* tag build to guarantee artifact versions match the Git tag.
 *
 * With --notes, prints the GitHub Release notes body for the platform
 * (default: android) to stdout and nothing else, so workflows can do
 * `--notes-file` straight from the script. This replaced the hand-written
 * note text embedded in the workflow YAML, which had drifted and linked
 * artifacts that do not exist (audit finding 9): every name and link here
 * is derived from the same `artifacts` map the builds publish.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const version = pkg.version;
// Desktop appId lives in the Tauri shell config since the Electron ->
// Tauri migration (package.json no longer carries a builder block).
let tauriConf = {};
try {
  tauriConf = JSON.parse(fs.readFileSync(path.join(ROOT, 'src-tauri/tauri.conf.json'), 'utf8'));
} catch {
  tauriConf = {};
}
if (!/^\d+\.\d+\.\d+(-[\w.]+)?$/.test(version ?? '')) {
  console.error(`FATAL: package.json version "${version}" is not semver`);
  process.exit(1);
}

const artifacts = {
  apk: `Zen-${version}.apk`,
  dmg: `Zen-${version}.dmg`,
  msi: `Zen-${version}.msi`,
  appimage: `Zen-${version}.AppImage`,
};

// Repository slug ("owner/repo") for release download links, derived from
// package.json so the notes can never point at a stale repository name.
const repoSlug = String(pkg?.repository?.url ?? '')
  .replace(/^git\+/, '')
  .replace(/^https?:\/\/github\.com\//, '')
  .replace(/\.git$/, '');

const args = process.argv.slice(2);
const notesArg = args.find((a) => a === '--notes' || a.startsWith('--notes='));
const tagArg = args.find((a) => a.startsWith('--tag='));
let releaseTag = `v${version}`;
if (tagArg) {
  const tag = tagArg.slice('--tag='.length);
  const tagVersion = tag.startsWith('v') ? tag.slice(1) : tag;
  if (tagVersion !== version) {
    console.error(`FATAL: Git tag "${tag}" does not match package.json version "${version}"`);
    process.exit(1);
  }
  releaseTag = tag;
  // In --notes mode stdout must carry ONLY the notes body (workflows pipe
  // it into a file), so the confirmation line goes to stderr there.
  const log = notesArg ? console.error : console.log;
  log(`Tag ${tag} matches package.json version ${version}.`);
}

function buildReleaseNotes(platform, tag = releaseTag, { withoutMac = false } = {}) {
  const download = (name) => `https://github.com/${repoSlug}/releases/download/${tag}/${name}`;
  if (platform === 'desktop') {
    // --without=mac (desktop.yml, when the best-effort macOS build did
    // not produce a DMG): the notes must only announce artifacts that
    // are actually attached, and say plainly that macOS is missing.
    const artifactList = withoutMac ? 'MSI / AppImage' : 'DMG / MSI / AppImage';
    const macNotice = withoutMac
      ? '\n> ⚠️ **No macOS build in this release.** The macOS build is best-effort and did not make it this time — if that gives you trouble, please open an issue.\n'
      : '';
    const macDownload = withoutMac ? '' : `- macOS: **[${artifacts.dmg}](${download(artifacts.dmg)})**\n`;
    return `## 🌌 Zen ${tag} — Desktop

Zen ${tag} — desktop artifacts (${artifactList}) with per-platform manifests and SHA-256 checksums. Android APK assets are published to this same release by the Android workflow.
${macNotice}
### 📥 Downloads
${macDownload}- Windows: **[${artifacts.msi}](${download(artifacts.msi)})**
- Linux: **[${artifacts.appimage}](${download(artifacts.appimage)})**

Verify downloads against \`SHA256SUMS-desktop.txt\`, attached to this release.

### ⚠️ Upgrading from a 1.0.x desktop build?
The 1.0.x desktop app was built on Electron; this version is built on Tauri and **cannot read the old app's locally stored data**. Before upgrading, open your current app and export a JSON backup (Settings → Backup), then import that file in this version. Android and web versions are not affected.`;
  }
  return `## 🌌 Zen ${tag} — Wim Hof Method Suite & Sacred Geometry

Comprehensive Open Source release featuring the **Wim Hof Method suite**: breathing retention timelines, 4-week progressive cold shower challenges, apnea push-up counter, and offline-first vitality dashboard.

### 📥 Direct APK Download
Download the attached pre-compiled APK directly:
👉 **[${artifacts.apk}](${download(artifacts.apk)})**
(compat alias: [Zen.apk](${download('Zen.apk')}))

### 🚀 Installation Instructions
1. Download \`Zen.apk\` on your Android device.
2. Tap the downloaded file to install (enable "Allow from this source" if prompted).
3. Open Zen and experience the full Wim Hof breathwork, cold exposure, and progress tracking!

### ✨ What's New in ${tag}
- 🖥️ **New desktop shell (Tauri)**: the desktop app is rebuilt on Tauri — a ~19 MB binary instead of the old Electron runtime, same features, lighter footprint. Desktop downloads are attached to this same release; upgraders should read the migration note in the desktop section.
- 📱 **Android modernized**: Capacitor 9, Android 16 (SDK 37) support and an optimized (R8) release build.
- 🎨 **Refreshed interface**: the same glass aesthetic, with a new type and spacing scale, an ambient background and one unified palette across Hub, Breathing and Cold.
- 🧩 **One repository**: the Breathing and Cold modules now live inside Zen itself — one codebase, one release.
- 🧊 **Still here**: the 20-Day Cold Shower Challenge, the Apnea Push-Up Test, the 28-day Vitality heatmap with 10 badges, the 432Hz audio engine and full JSON backup/restore — 100% offline and free, as always.`;
}

if (notesArg) {
  const platform = notesArg.includes('=') ? notesArg.slice('--notes='.length) : 'android';
  if (platform !== 'android' && platform !== 'desktop') {
    console.error(`FATAL: --notes platform "${platform}" is not one of: android, desktop`);
    process.exit(1);
  }
  console.log(buildReleaseNotes(platform, releaseTag, { withoutMac: args.includes('--without=mac') }));
} else if (args.includes('--json')) {
  console.log(JSON.stringify({ version, appId: tauriConf?.identifier ?? null, artifacts }, null, 2));
} else {
  console.log(`Zen release metadata (version ${version})`);
  for (const [kind, name] of Object.entries(artifacts)) {
    console.log(`  ${kind.padEnd(9)} ${name}`);
  }
}

export { version, artifacts, buildReleaseNotes };
