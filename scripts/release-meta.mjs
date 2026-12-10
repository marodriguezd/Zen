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
 *   node scripts/release-meta.mjs [--tag=v1.0.0] --notes[=android|desktop]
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

function buildReleaseNotes(platform, tag = releaseTag) {
  const download = (name) => `https://github.com/${repoSlug}/releases/download/${tag}/${name}`;
  if (platform === 'desktop') {
    return `## 🌌 Zen ${tag} — Desktop

Zen ${tag} — desktop artifacts (DMG / MSI / AppImage) with per-platform manifests and SHA-256 checksums. Android APK assets are published to this same release by the Android workflow.

### 📥 Downloads
- macOS: **[${artifacts.dmg}](${download(artifacts.dmg)})**
- Windows: **[${artifacts.msi}](${download(artifacts.msi)})**
- Linux: **[${artifacts.appimage}](${download(artifacts.appimage)})**

Verify downloads against \`SHA256SUMS-desktop.txt\`, attached to this release.`;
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
- 🧊 **20-Day Cold Shower Challenge**: 4 progressive weeks (15s to 60s) with 432Hz audio feedback and calendar completion tracking.
- 💪 **Apnea Push-Up Test**: Wim Hof retention push-up counter, elapsed stopwatch, and auto-logging.
- 📊 **Vitality & Progress Screen**: 28-day activity heatmap, 10 unlockable hexagonal badges, and full JSON backup/restore.
- 🔷 **Wim Hof Sacred Geometry**: Rounded hexagon SVG (\`R=86, cr=14\`) with glassmorphism sheen, pulsating halos, and continuous perimeter progress ring.
- 🎵 **432Hz Zen Audio Engine**: Web Audio synthesizer with Tibetan singing bowls, smooth bells, and native tactile haptics.
- 📱 **5-Tab Navigation**: Fluid switching between Hub, Breathing, Cold Exposure, Challenges, and Progress.
- 🛡️ **Zero-Drift Architecture**: Monotonic performance.now() timers immune to background throttling.`;
}

if (notesArg) {
  const platform = notesArg.includes('=') ? notesArg.slice('--notes='.length) : 'android';
  if (platform !== 'android' && platform !== 'desktop') {
    console.error(`FATAL: --notes platform "${platform}" is not one of: android, desktop`);
    process.exit(1);
  }
  console.log(buildReleaseNotes(platform));
} else if (args.includes('--json')) {
  console.log(JSON.stringify({ version, appId: tauriConf?.identifier ?? null, artifacts }, null, 2));
} else {
  console.log(`Zen release metadata (version ${version})`);
  for (const [kind, name] of Object.entries(artifacts)) {
    console.log(`  ${kind.padEnd(9)} ${name}`);
  }
}

export { version, artifacts, buildReleaseNotes };
