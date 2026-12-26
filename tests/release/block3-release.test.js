import { describe, it } from 'node:test';
import assert from 'node:assert';
import { execFileSync } from 'node:child_process';
import { readProjectFile } from '../helpers/test-utils.js';

// Block 3 (privacy & release): audit findings 8, 9 and 10. These tests pin
// the block-3 workflow pack (android.yml / desktop.yml). The workflows are
// applied to the branch by the maintainer alongside this suite, exactly as
// with the earlier workflow-carrying blocks.
const android = readProjectFile('.github/workflows/android.yml') || '';
const desktop = readProjectFile('.github/workflows/desktop.yml') || '';
const code = (yml) =>
  yml
    .split('\n')
    .filter((l) => !/^\s*#/.test(l))
    .join('\n');

describe('Release hardening — block 3: signing guard, generated notes, no telemetry', () => {
  it('R41. tag builds fail fast when the production keystore secret is missing (finding 8)', () => {
    const guardAt = android.indexOf('Guard — production tags require the production keystore');
    assert.ok(guardAt !== -1, 'android.yml must carry the signing guard step');
    const buildAt = android.indexOf('Build Android APK', guardAt);
    assert.ok(buildAt > guardAt, 'the guard must run BEFORE the Build Android APK step');
    const guard = android.slice(guardAt, buildAt);
    assert.match(
      guard,
      /if:\s*startsWith\(github\.ref,\s*['"]refs\/tags\/v['"]\)/,
      'guard must be gated to v* tags (branch builds keep the dev fallback)',
    );
    assert.match(guard, /ANDROID_KEYSTORE_BASE64/, 'guard must inspect the production secret');
    assert.match(guard, /-z "\$ANDROID_KEYSTORE_BASE64"/, 'guard must trigger on an empty secret');
    assert.match(guard, /exit 1/, 'guard must fail the job, not warn');
    assert.match(guard, /refusing to sign a production release with the ephemeral dev keystore/, 'guard must say why');
  });

  it('R42. ci-feedback/ci-release telemetry push is gone; logs are bounded artifacts (finding 10)', () => {
    assert.doesNotMatch(android, /Report pipeline telemetry/, 'the telemetry step must be deleted');
    assert.doesNotMatch(code(android), /git push/, 'no step may push from the Android workflow anymore');
    assert.doesNotMatch(code(android), /checkout -B ci-/, 'no step may check out a telemetry branch');
    assert.doesNotMatch(code(android), /refs\/heads\/ci-(feedback|release)/, 'no force-push targets may remain');
    const logsAt = android.indexOf('Upload pipeline logs as workflow artifact');
    assert.ok(logsAt !== -1, 'pipeline logs must be uploaded as a workflow artifact instead');
    const logsStep = android.slice(logsAt, logsAt + 700);
    assert.match(logsStep, /if:\s*always\(\)/, 'log upload must run even when the build fails');
    assert.match(logsStep, /actions\/upload-artifact@v7/, 'logs must use upload-artifact');
    assert.match(logsStep, /retention-days:\s*7/, 'log retention must be bounded (7 days)');
  });

  it('R43. Android contents:write lives only in the tag-gated publish job (finding 10)', () => {
    const yml = code(android);
    assert.match(yml, /permissions:\s*\n\s*contents:\s*read/, 'workflow default must stay read-only');
    const jobAt = yml.indexOf('release-android:');
    assert.ok(jobAt !== -1, 'a dedicated release-android publish job must exist');
    assert.doesNotMatch(
      yml.slice(0, jobAt),
      /contents:\s*write/,
      'the build job (and everything before the publish job) must hold no write grant',
    );
    const publishJob = yml.slice(jobAt);
    assert.match(publishJob, /contents:\s*write/, 'the publish job needs contents:write');
    assert.match(publishJob, /needs:\s*build-apk/, 'publish job must depend on the build job');
    assert.match(
      publishJob,
      /if:\s*startsWith\(github\.ref,\s*['"]refs\/tags\/v['"]\)/,
      'publish job must be gated to v* tags',
    );
  });

  it('R44. both workflows generate release notes from release-meta.mjs (finding 9)', () => {
    assert.match(
      android,
      /release-meta\.mjs --tag="\$RELEASE_TAG" --notes > \/tmp\/release_notes\.md/,
      'android must generate its notes with release-meta --notes',
    );
    assert.doesNotMatch(
      android,
      /cat << 'EOF' > \/tmp\/release_notes\.md/,
      'the hand-written notes heredoc (source of the 404 links) must be gone',
    );
    assert.match(android, /--notes-file \/tmp\/release_notes\.md/, 'android create must consume the generated notes');
    assert.match(
      desktop,
      /release-meta\.mjs --tag="\$RELEASE_TAG" --notes=desktop \$WITHOUT_MAC > \/tmp\/desktop_release_notes\.md/,
      'desktop must generate its notes with release-meta --notes=desktop',
    );
    assert.match(
      desktop,
      /if \[ "\$MAC_PRESENT" != "true" \]; then WITHOUT_MAC="--without=mac"; fi/,
      'desktop must pass --without=mac exactly when no DMG is published (truthful notes)',
    );
    assert.match(
      desktop,
      /--notes-file \/tmp\/desktop_release_notes\.md/,
      'desktop create must consume the generated notes',
    );
    assert.doesNotMatch(desktop, /--notes "Zen \$RELEASE_TAG/, 'the inline desktop notes string must be gone');
  });

  it('R45. release-meta --notes emits the real Zen artifact links for the current version', () => {
    const pkg = JSON.parse(readProjectFile('package.json') || '{}');
    const v = pkg.version;
    const notes = execFileSync('node', ['scripts/release-meta.mjs', '--notes'], { encoding: 'utf8' });
    assert.ok(
      notes.includes(`releases/download/v${v}/Zen-${v}.apk`),
      'android notes must link the versioned APK that the build actually publishes',
    );
    assert.ok(
      notes.includes(`releases/download/v${v}/Zen.apk`),
      'android notes must link the compat alias the prepare step publishes',
    );
    assert.doesNotMatch(notes, /Omega/, 'generated notes must never resurrect the old name');
    const desk = execFileSync('node', ['scripts/release-meta.mjs', '--notes=desktop'], { encoding: 'utf8' });
    for (const ext of ['dmg', 'msi', 'AppImage']) {
      assert.ok(
        desk.includes(`releases/download/v${v}/Zen-${v}.${ext}`),
        `desktop notes must link the versioned ${ext}`,
      );
    }
    // --without=mac: when the best-effort macOS build produced no DMG,
    // the notes must not announce it — no DMG link, a plain notice, and
    // the Windows/Linux links untouched.
    const noMac = execFileSync('node', ['scripts/release-meta.mjs', '--notes=desktop', '--without=mac'], {
      encoding: 'utf8',
    });
    assert.doesNotMatch(noMac, new RegExp(`Zen-${v}\\.dmg`), 'notes without mac must not link the DMG');
    assert.doesNotMatch(noMac, /DMG \/ MSI/, 'notes without mac must not list the DMG among the artifacts');
    assert.match(noMac, /No macOS build in this release/, 'notes without mac must say the macOS build is missing');
    for (const ext of ['msi', 'AppImage']) {
      assert.ok(
        noMac.includes(`releases/download/v${v}/Zen-${v}.${ext}`),
        `notes without mac must still link the versioned ${ext}`,
      );
    }
    // Tag/notes composition: a mismatched tag must still fail in notes mode.
    assert.throws(
      () => execFileSync('node', ['scripts/release-meta.mjs', '--tag=v0.0.0-mismatch', '--notes'], { stdio: 'pipe' }),
      /Command failed/,
      'notes mode must keep the tag/version gate',
    );
    // Escoba D1 (25 Dec 2026): the "What's new" section is read from
    // RELEASE_NOTES.md — the current version's own entry — never from a
    // template baked into the script. The probe line is taken from the
    // file itself, so this test tracks whatever the current entry says.
    const notesFile = readProjectFile('RELEASE_NOTES.md') || '';
    const entryStart = notesFile.indexOf(`## Zen v${v}`);
    assert.ok(entryStart !== -1, `RELEASE_NOTES.md must carry an entry for the current version (v${v})`);
    const entryBody = notesFile.slice(entryStart).split('\n').slice(1).join('\n').split('\n## ')[0];
    const probeLine = entryBody
      .split('\n')
      .map((l) => l.trim())
      .find((l) => l.length > 40);
    assert.ok(probeLine, 'the current RELEASE_NOTES.md entry must have a substantive line to probe');
    assert.ok(notes.includes(probeLine), 'android notes must embed the current RELEASE_NOTES.md entry verbatim');
    assert.ok(desk.includes(probeLine), 'desktop notes must embed the current RELEASE_NOTES.md entry verbatim');
  });
});
