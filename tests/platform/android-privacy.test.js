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
});
