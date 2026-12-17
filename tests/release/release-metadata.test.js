import { describe, it } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { PROJECT_ROOT, readProjectFile } from '../helpers/test-utils.js';

describe('Release hardening — metadata, naming and version truth', () => {
  const pkg = JSON.parse(readProjectFile('package.json') || '{}');

  it('R1. release identity is complete (Tauri identifier, names, license, repo)', () => {
    const conf = JSON.parse(readProjectFile('src-tauri/tauri.conf.json') || '{}');
    assert.strictEqual(conf?.identifier, 'com.marodriguezd.zen');
    assert.strictEqual(conf?.productName, 'Zen');
    assert.strictEqual(pkg?.license, 'GPL-3.0-only');
    // The declared license and the shipped LICENSE file must agree:
    // since the Dec 2026 relicense the file carries the GPL v3 text.
    const licenseText = readProjectFile('LICENSE') || '';
    assert.match(licenseText, /GNU GENERAL PUBLIC LICENSE/, 'LICENSE must carry the GPL text');
    assert.match(licenseText, /Version 3, 29 June 2007/, 'LICENSE must be GPL Version 3');
    assert.strictEqual(pkg?.repository?.url, 'https://github.com/marodriguezd/Zen.git');
    assert.strictEqual(pkg?.homepage, 'https://github.com/marodriguezd/Zen');
    // Electron is gone: no builder block, no Electron entry point.
    assert.strictEqual(pkg?.build, undefined, 'electron-builder config must be gone');
    assert.strictEqual(pkg?.main, undefined, 'Electron main entry must be gone');
  });

  it('R2. version is semver and the single source of truth', () => {
    assert.match(pkg?.version ?? '', /^\d+\.\d+\.\d+(-[\w.]+)?$/, 'version must be semver');
    const cap = readProjectFile('capacitor.config.ts') || '';
    assert.match(cap, /appId:\s*['"]com\.marodriguezd\.zen['"]/, 'capacitor appId must match the Tauri identifier');
    assert.match(cap, /appName:\s*['"]Zen['"]/, 'capacitor appName must match productName');
  });

  it('R3. desktop targets and artifact names derive from the single version', () => {
    const conf = JSON.parse(readProjectFile('src-tauri/tauri.conf.json') || '{}');
    assert.strictEqual(conf?.version, pkg?.version, 'tauri.conf.json version must equal package.json version');
    for (const t of ['dmg', 'msi', 'appimage']) {
      assert.ok((conf?.bundle?.targets ?? []).includes(t), `Tauri bundle targets must include ${t}`);
    }
    assert.strictEqual(pkg?.desktopName, 'Zen', 'root desktopName must be Zen for WM_CLASS association');
    // Canonical names come from release-meta's artifact map (R4) and the
    // desktop workflow renames the Tauri bundles to them before publish.
    const desktop = readProjectFile('.github/workflows/desktop.yml') || '';
    assert.match(desktop, /Zen-\$VERSION\.dmg/, 'desktop workflow must rename the DMG to the canonical name');
    assert.match(desktop, /Zen-\$VERSION\.msi/, 'desktop workflow must rename the MSI to the canonical name');
    assert.match(desktop, /Zen-\$VERSION\.AppImage/, 'desktop workflow must rename the AppImage to the canonical name');
  });

  it('R4. release-meta derives deterministic names and gates tag matches', async () => {
    const { execFileSync } = await import('node:child_process');
    const out = execFileSync('node', ['scripts/release-meta.mjs', '--json'], { encoding: 'utf8' });
    const meta = JSON.parse(out);
    assert.strictEqual(meta.version, pkg.version);
    assert.deepStrictEqual(meta.artifacts, {
      apk: `Zen-${pkg.version}.apk`,
      dmg: `Zen-${pkg.version}.dmg`,
      msi: `Zen-${pkg.version}.msi`,
      appimage: `Zen-${pkg.version}.AppImage`,
    });
    // Matching tag passes …
    execFileSync('node', ['scripts/release-meta.mjs', `--tag=v${pkg.version}`], { stdio: 'pipe' });
    // … mismatched tag fails.
    assert.throws(
      () => execFileSync('node', ['scripts/release-meta.mjs', '--tag=v0.0.0-mismatch'], { stdio: 'pipe' }),
      /Command failed/,
      'mismatched tag must exit non-zero',
    );
  });

  it('R35. third-party license status is documented for both upstream modules', () => {
    const notices = readProjectFile('THIRD-PARTY-NOTICES.md') || '';
    assert.ok(notices.length > 0, 'THIRD-PARTY-NOTICES.md must exist for the public release');
    assert.match(notices, /Bubble-Breathing\/LICENSE/, 'Bubble-Breathing Apache-2.0 evidence must be cited');
    assert.match(notices, /Hydrocicle/, 'Hydrocicle status must be documented, not silent');
    // Since Block 4 of the audit (10 Dec 2026) Hydrocicle ships a LICENSE
    // file with the full Apache-2.0 text and declares the license in its
    // package.json, so the old unverified-license flag must be gone and
    // the notices must record the verified state instead.
    assert.doesNotMatch(
      notices,
      /OWNER CONFIRMATION REQUIRED/,
      'the Hydrocicle license gap was closed in Block 4; the flag must not return',
    );
    // Since 1.2.0 the modules are native code based on the two upstream
    // projects (the vendored trees are gone): each section must carry
    // the based-on attribution and the exact upstream commit it derives
    // from, so the credit survives the removal.
    const bubbleStart = notices.indexOf('## Bubble-Breathing');
    assert.ok(bubbleStart !== -1, 'Bubble-Breathing section must exist');
    const bubbleEnd = notices.indexOf('\n## ', bubbleStart + 3);
    const bubble = bubbleEnd === -1 ? notices.slice(bubbleStart) : notices.slice(bubbleStart, bubbleEnd);
    assert.match(bubble, /based on/i, 'Bubble-Breathing section must carry the based-on attribution');
    assert.match(bubble, /76c909e/, 'Bubble-Breathing section must cite the upstream commit');
    const start = notices.indexOf('## Hydrocicle');
    assert.ok(start !== -1, 'Hydrocicle section must exist');
    const next = notices.indexOf('\n## ', start + 3);
    const hydro = next === -1 ? notices.slice(start) : notices.slice(start, next);
    assert.match(hydro, /Hydrocicle\/LICENSE/, 'must cite the Hydrocicle LICENSE file');
    assert.match(hydro, /Apache License, Version 2\.0/, 'must record the Apache-2.0 license text');
    assert.match(hydro, /"license": "Apache-2\.0"/, 'must record the declared package.json license');
    assert.match(hydro, /based on/i, 'Hydrocicle section must carry the based-on attribution');
    assert.match(hydro, /c5f41f1/, 'Hydrocicle section must cite the upstream commit');
  });

  it('R31. public download links resolve to the versioned v1.0.0 release asset', () => {
    // The floating `latest` release carries branch/dev APKs; links labeled
    // with the release version must target the pinned tag asset instead.
    for (const doc of ['README.md', 'README_ES.md', 'README_DE.md', 'README_FR.md', 'README_IT.md', 'README_ZH.md']) {
      const text = readProjectFile(doc) || '';
      assert.doesNotMatch(
        text,
        /releases\/latest\/download\//,
        `${doc} must not link the floating dev 'latest' release as the versioned download`,
      );
      assert.match(
        text,
        new RegExp(`releases/download/v${pkg.version}/Zen-${pkg.version}\\.apk`),
        `${doc} must link the pinned v${pkg.version} release asset`,
      );
    }
  });

  it('R46. ABOUT.md header version matches the package.json version', () => {
    // Real failure this guards: ABOUT.md stayed at v1.0.1 through the
    // 1.1.x releases because nothing tied its header to the source of
    // truth. The header must carry the literal current version.
    const about = readProjectFile('ABOUT.md') || '';
    assert.ok(about.length > 0, 'ABOUT.md must exist');
    const header = about.split('\n').find((line) => line.startsWith('#')) || '';
    assert.ok(header.includes(`v${pkg.version}`), `ABOUT.md header must state v${pkg.version} (found: "${header}")`);
  });

  it('R47. Cargo.toml package version matches the package.json version', () => {
    // The [package] version is the only version in Cargo.toml that is
    // ours; dependency versions live in later sections and must not be
    // mistaken for it. Keeping the two in step used to be «solo
    // disciplina» — a bumped package.json with a stale Cargo.toml would
    // have shipped a desktop binary stamped with the old version.
    const cargo = readProjectFile('src-tauri/Cargo.toml') || '';
    const section = cargo.split(/^\[/m)[1] || '';
    const match = section.match(/^version\s*=\s*"([^"]+)"/m);
    assert.ok(match, 'src-tauri/Cargo.toml must declare a [package] version');
    assert.strictEqual(
      match[1],
      pkg?.version,
      `Cargo.toml version (${match[1]}) must equal package.json version (${pkg?.version})`,
    );
  });

  it('R48. CI runs the gauntlet, and the gauntlet runs the strict typecheck', () => {
    // The strict config covers the data boundary (zenStore + platform);
    // the script existed for months without any workflow invoking it, so
    // strict could rot silently while CI stayed green. Since the gauntlet
    // landed, ci.yml runs exactly `pnpm run gauntlet` — so the invariant
    // moved one level down: ci.yml must invoke the gauntlet AND the
    // gauntlet itself must invoke typecheck:strict as its types stage.
    const ci = readProjectFile('.github/workflows/ci.yml') || '';
    assert.match(ci, /pnpm run gauntlet/, 'ci.yml must run the gauntlet (pnpm run gauntlet)');
    const gauntlet = readProjectFile('scripts/gauntlet.mjs') || '';
    assert.ok(gauntlet.length > 0, 'scripts/gauntlet.mjs must exist');
    assert.match(gauntlet, /typecheck:strict/, 'scripts/gauntlet.mjs must invoke typecheck:strict');
  });

  it('R49. AGENTS.md cites the live suite counts (manual sync is mechanized)', () => {
    // The counts are computed with each runner's own rule, over the same
    // file set each runner executes:
    //  - functional: the files hand-listed in TEST_TIERS of tests/runner.js,
    //    counting declarations whose name matches ^T[1-6]\.
    //  - platform / release: every *.test.js in the suite directory,
    //    counting declarations matching ^P\d+\. / ^R\d+\.
    // If a suite grows or shrinks, AGENTS.md must be updated in the same
    // change — that is what turns "keep the manual in sync" from
    // «solo disciplina» into a mechanism.
    const countDecls = (files, namePattern) => {
      const re = new RegExp(`(?:^|\\n)\\s*(?:it|test)\\(\\s*['"\`]${namePattern}`, 'g');
      return files.reduce((n, f) => n + [...(readProjectFile(f) || '').matchAll(re)].length, 0);
    };
    const runnerSrc = readProjectFile('tests/runner.js') || '';
    const functionalFiles = [...runnerSrc.matchAll(/path\.join\(__dirname, '([^']+)'\)/g)].map((m) => `tests/${m[1]}`);
    assert.ok(functionalFiles.length > 0, 'TEST_TIERS file list must be parseable from tests/runner.js');
    const suiteDir = (dir) =>
      fs
        .readdirSync(path.join(PROJECT_ROOT, dir))
        .filter((f) => f.endsWith('.test.js'))
        .map((f) => `${dir}/${f}`);
    const live = {
      functional: countDecls(functionalFiles, 'T[1-6]\\.'),
      platform: countDecls(suiteDir('tests/platform'), 'P\\d+\\.'),
      release: countDecls(suiteDir('tests/release'), 'R\\d+\\.'),
    };
    const manual = readProjectFile('AGENTS.md') || '';
    const cited = manual.match(/funcional \*\*(\d+)\*\* · plataforma \*\*(\d+)\*\* · release \*\*(\d+)\*\*/);
    assert.ok(cited, 'AGENTS.md must cite the suite counts as «funcional **N** · plataforma **N** · release **N**»');
    const citedCounts = { functional: Number(cited[1]), platform: Number(cited[2]), release: Number(cited[3]) };
    assert.deepStrictEqual(
      citedCounts,
      live,
      `AGENTS.md counts ${JSON.stringify(citedCounts)} != live suite counts ${JSON.stringify(live)} — update the manual in the same change`,
    );
  });

  it('R50. the About panel shows the package.json version via the Vite define (no hardcoded version or license)', () => {
    // Real failure this guards: the About panel hardcoded «v1.0.0» and
    // «Licencia MIT» through two releases and a relicense (device QA,
    // 1.1.2 defect 13). The version must flow from the single source of
    // truth: vite.config.ts reads package.json and injects it as
    // __APP_VERSION__, src/version.ts re-exports it as APP_VERSION, and
    // the panel renders that plus the localized GPL-3.0 license label.
    const viteConfig = readProjectFile('vite.config.ts') || '';
    assert.match(viteConfig, /__APP_VERSION__/, 'vite.config.ts must define __APP_VERSION__');
    assert.match(viteConfig, /package\.json/, 'vite.config.ts must source __APP_VERSION__ from package.json');
    const versionModule = readProjectFile('src/version.ts') || '';
    assert.match(versionModule, /__APP_VERSION__/, 'src/version.ts must consume the injected constant');
    assert.match(versionModule, /APP_VERSION/, 'src/version.ts must export APP_VERSION');
    const about = readProjectFile('src/components/AboutModal.tsx') || '';
    assert.ok(about.length > 0, 'AboutModal.tsx must exist');
    assert.match(about, /APP_VERSION/, 'AboutModal must render APP_VERSION, not a literal');
    assert.doesNotMatch(about, /v\d+\.\d+\.\d+/, 'AboutModal must not contain a hardcoded version literal');
    assert.doesNotMatch(about, /MIT/, 'AboutModal must not mention MIT (the license is GPL-3.0)');
    assert.match(about, /aboutLicenseLabel/, 'AboutModal must use the localized aboutLicenseLabel (GPL-3.0)');
  });

  it('R51. every release is created as a pre-release (never Latest on publish)', () => {
    // Real failure this guards: v1.1.2 was published as «Latest» because
    // neither workflow passed --prerelease to `gh release create`, against
    // the global policy (everything stays pre-release until Miguel tests
    // and approves it) and had to be flipped by hand. Both publishers
    // share the create-once strategy, so both create commands are pinned.
    for (const wf of ['.github/workflows/android.yml', '.github/workflows/desktop.yml']) {
      const lines = (readProjectFile(wf) || '').split('\n');
      const createIdx = lines.map((l, i) => (l.includes('gh release create') ? i : -1)).filter((i) => i >= 0);
      assert.ok(createIdx.length >= 1, `${wf} must contain a gh release create invocation`);
      for (const i of createIdx) {
        // The invocation spans the create line plus its \-continuations.
        const block = lines.slice(i, i + 7).join('\n');
        assert.match(block, /--prerelease/, `${wf}: gh release create must pass --prerelease`);
      }
    }
  });
});
