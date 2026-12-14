import { describe, it } from 'node:test';
import assert from 'node:assert';
import { readProjectFile } from '../helpers/test-utils.js';

// Audit finding 7: the app promises "100% offline, data never leaves the
// device", but the Android manifest opted INTO Auto Backup with no rules
// and declared INTERNET despite zero remote URLs anywhere in the runtime.
describe('Android privacy posture (audit finding 7)', () => {
  const manifest = readProjectFile('android/app/src/main/AndroidManifest.xml') || '';

  it('P20. Auto Backup is disabled so WebView localStorage stays on-device', () => {
    assert.match(
      manifest,
      /android:allowBackup="false"/,
      'manifest must set allowBackup="false": session history, streaks and badges live in WebView localStorage and must not ride Auto Backup / device transfer',
    );
    assert.doesNotMatch(
      manifest,
      /android:allowBackup="true"/,
      'allowBackup must never be re-enabled without exclusion rules for the WebView storage',
    );
  });

  it('P21. INTERNET is not declared; only the offline runtime permissions remain', () => {
    assert.doesNotMatch(
      manifest,
      /android\.permission\.INTERNET/,
      'no remote URL exists in the app or submodules at runtime, so INTERNET must not be declared',
    );
    // The two permissions the offline runtime genuinely needs stay:
    // WAKE_LOCK (@capacitor-community/keep-awake) and VIBRATE
    // (@capacitor/haptics). No bundled plugin declares INTERNET in its own
    // manifest, so nothing re-adds it via manifest merging.
    assert.match(manifest, /android\.permission\.WAKE_LOCK/, 'keep-awake needs WAKE_LOCK');
    assert.match(manifest, /android\.permission\.VIBRATE/, 'haptics need VIBRATE');
  });

  it('P25. validate-build enforces the same INTERNET policy on the XML, not on its prose', () => {
    // The gauntlet's validate stage is the second gate for this policy, and
    // it must judge the same thing P21 judges. Before M-04 it required the
    // word INTERNET to appear anywhere in the raw manifest — satisfied by
    // the explanatory comment alone, and blind to a real declaration.
    const validator = readProjectFile('scripts/validate-build.mjs') || '';
    assert.ok(
      validator.includes('/<!--[') && validator.includes('-->/g'),
      'validate-build must strip XML comments before judging the manifest',
    );
    assert.ok(
      validator.includes('uses-permission') && validator.includes('android\\.permission\\.INTERNET'),
      'validate-build must look for an INTERNET uses-permission declaration',
    );
    assert.ok(
      !validator.includes('must declare INTERNET'),
      'validate-build must not require INTERNET (the pre-M-04 check was inverted and vacuous)',
    );
  });
});
