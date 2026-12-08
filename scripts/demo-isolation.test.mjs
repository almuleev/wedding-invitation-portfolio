import test from 'node:test';
import assert from 'node:assert/strict';
import { addDemoPolicy, checkDemoFile, validateDemoBase } from './demo-isolation.mjs';

test('demo rejects remote bases and traversal instead of publishing remote asset paths', () => {
  assert.equal(validateDemoBase('/wedding-invitation-portfolio/'), '/wedding-invitation-portfolio/');
  assert.equal(validateDemoBase('/'), '/');
  for (const base of ['https://unrelated.example/', '//unrelated.example/', '/../', '/%2e%2e/', '/demo?target=other']) {
    assert.throws(() => validateDemoBase(base));
  }
});

test('demo requires browser restrictions even if JavaScript form handling fails', () => {
  const html = '<head><meta charset="UTF-8" /><script src="/assets/index-test.js"></script></head>';
  assert.throws(() => checkDemoFile('index.html', html));
  const protectedHtml = addDemoPolicy(html);
  assert.doesNotThrow(() => checkDemoFile('index.html', protectedHtml));
  assert.match(protectedHtml, /connect-src 'none'; form-action 'none'/);
  assert.ok(protectedHtml.indexOf('Content-Security-Policy') < protectedHtml.indexOf('<script'));
});

test('demo rejects external links, remote resources, API calls and persistent form storage', () => {
  for (const text of [
    'fetch("/api/rsvp")', 'fetch("/api/admin/session")',
    'const host="https://unrelated.example"', '<a href="//unrelated.example">link</a>',
    '<a href="mailto:person@example.test">contact</a>', 'navigator.sendBeacon("/collect", data)',
    'localStorage.setItem("reply", data)', 'sessionStorage.setItem("reply", data)',
  ]) assert.throws(() => checkDemoFile('assets/index-test.js', text));
});

test('demo rejects server code, private storage, original raster media and organiser bundles', () => {
  for (const file of ['server/index.mjs', 'data/replies.jsonl', 'images/photo.jpg', 'assets/Admin-test.js', 'backup.zip']) {
    assert.throws(() => checkDemoFile(file, ''));
  }
  assert.doesNotThrow(() => checkDemoFile('images/example.svg', '<svg xmlns="http://www.w3.org/2000/svg"/>'));
});
