import { describe, it } from 'node:test';
import assert from 'node:assert';
import { readProjectFile } from '../helpers/test-utils.js';

// Audit finding 22: no Content-Security-Policy existed on web or desktop,
// and Electron's navigation allowlist accepted ANY file:// URL. The app is
// fully self-contained (no remote assets, no inline scripts, no innerHTML),
// so a strict 'self' policy is defence in depth that costs nothing. The
// desktop shell is Tauri since the migration: the policy lives in
// src-tauri/tauri.conf.json (app.security.csp) and the navigation lockdown
// in src-tauri/src/lib.rs.
describe('Content-Security-Policy (audit finding 22)', () => {
  const indexHtml = readProjectFile('index.html') || '';
  const conf = JSON.parse(readProjectFile('src-tauri/tauri.conf.json') || '{}');
  const lib = readProjectFile('src-tauri/src/lib.rs') || '';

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

  it('P23. Tauri shell enforces the same CSP for the packaged app', () => {
    const policy = conf?.app?.security?.csp ?? '';
    assert.ok(policy.length > 0, 'tauri.conf.json must declare app.security.csp');
    assert.match(policy, /default-src 'self'/, 'shell policy must keep default-src self');
    assert.match(policy, /script-src 'self'(;|$)/, 'shell policy must keep script-src self-only');
    assert.doesNotMatch(policy, /script-src[^;]*'unsafe-inline'/, 'shell scripts must never regain unsafe-inline');
    assert.doesNotMatch(policy, /script-src[^;]*'unsafe-eval'/, 'shell scripts must never regain unsafe-eval');
    assert.match(policy, /frame-ancestors 'none'/, 'shell policy adds frame-ancestors (meta cannot)');
    assert.match(policy, /style-src 'self' 'unsafe-inline'/, 'style-src exception must stay explicit');
  });

  it('P24. Tauri navigation allows only the bundled app, not arbitrary URLs', () => {
    assert.match(lib, /on_navigation/, 'the shell must intercept navigation');
    assert.match(lib, /fn is_allowed_navigation/, 'the shell must centralise the navigation allowlist');
    assert.match(lib, /tauri:\/\/localhost/, 'only the bundled app origin (and the dev server) may pass');
    assert.doesNotMatch(lib, /starts_with\("file:/, 'no blanket file:// allow may exist in the shell');
    assert.match(
      lib,
      /url\.scheme\(\) == "https"/,
      'external https links must be handed to the OS browser, not navigated to',
    );
  });
});
