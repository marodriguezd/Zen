import { describe, it } from 'node:test';
import assert from 'node:assert';
import { readProjectFile } from '../helpers/test-utils.js';

// Audit finding 22: no Content-Security-Policy existed on web or Electron,
// and Electron's navigation allowlist accepted ANY file:// URL. The app is
// fully self-contained (no remote assets, no inline scripts, no innerHTML),
// so a strict 'self' policy is defence in depth that costs nothing.
describe('Content-Security-Policy (audit finding 22)', () => {
  const indexHtml = readProjectFile('index.html') || '';
  const main = readProjectFile('electron/main.cjs') || '';

  it('P22. index.html declares a CSP meta with default-src self and strict script-src', () => {
    const meta = indexHtml.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/);
    assert.ok(meta, 'index.html must declare a Content-Security-Policy meta tag');
    const policy = meta[1];
    assert.match(policy, /default-src 'self'/, 'default-src must be self-only');
    assert.match(policy, /script-src 'self'(;|$)/, 'script-src must be self-only (no inline scripts exist)');
    assert.doesNotMatch(policy, /script-src[^;]*'unsafe-inline'/, 'scripts must never regain unsafe-inline');
    assert.doesNotMatch(policy, /script-src[^;]*'unsafe-eval'/, 'scripts must never regain unsafe-eval');
    assert.match(policy, /object-src 'none'/, 'plugins/objects must be disabled');
    // style-src is the ONE documented exception: React renders style
    // attributes per component, so it carries 'unsafe-inline' — and only it.
    assert.match(policy, /style-src 'self' 'unsafe-inline'/, 'style-src exception must stay explicit');
  });

  it('P23. Electron main sends the same CSP as a header for its own content', () => {
    assert.match(main, /onHeadersReceived/, 'main must register an onHeadersReceived handler');
    assert.match(main, /'Content-Security-Policy':\s*\[CSP_POLICY\]/, 'handler must set the CSP header');
    assert.match(main, /urls:\s*\['file:\/\/\/\*'\]/, 'header applies to the bundled file content only');
    assert.match(main, /const CSP_POLICY = \[/, 'policy must be a single named constant');
    assert.match(main, /"default-src 'self'"/, 'header policy must keep default-src self');
    assert.match(main, /"script-src 'self'"/, 'header policy must keep script-src self-only');
    assert.match(main, /frame-ancestors 'none'/, 'header policy adds frame-ancestors (meta cannot)');
    assert.match(main, /installContentSecurityPolicy\(\)/, 'handler must be installed at startup');
  });

  it('P24. Electron navigation allows only the bundled index, not any file://', () => {
    assert.doesNotMatch(
      main,
      /url\.startsWith\('file:\/\/'\) return true/,
      'the blanket file:// allow from the audit must be gone',
    );
    assert.match(main, /pathToFileURL\(path\.join\(__dirname, '\.\.\/dist\/index\.html'\)\)/, 'allowlist must be built from the packaged index path');
    assert.match(main, /url === BUNDLED_INDEX_URL/, 'only the exact bundled index URL may pass');
  });
});
