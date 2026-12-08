import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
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

test('only the exact authorised Red Square map is allowed as external navigation', () => {
  const map = 'https://yandex.ru/maps/?text=%D0%9A%D1%80%D0%B0%D1%81%D0%BD%D0%B0%D1%8F%20%D0%BF%D0%BB%D0%BE%D1%89%D0%B0%D0%B4%D1%8C%2C%20%D0%9C%D0%BE%D1%81%D0%BA%D0%B2%D0%B0';
  assert.doesNotThrow(() => checkDemoFile('assets/index-test.js', `const map="${map}"`));
  assert.throws(() => checkDemoFile('assets/index-test.js', `const map="${map}&redirect=other"`));
  assert.throws(() => checkDemoFile('assets/index-test.js', 'const map="https://yandex.ru/maps/?text=other"'));
});

test('only the exact approved outfit photos and audio pass the media exception', () => {
  const name = 'images/dresscode/dress-beige.jpg';
  const photo = readFileSync(new URL('../public/' + name, import.meta.url));
  assert.doesNotThrow(() => checkDemoFile(name, photo));
  const changed = Buffer.from(photo); changed[changed.length - 1] ^= 1;
  assert.throws(() => checkDemoFile(name, changed), /Approved media changed/);
  assert.throws(() => checkDemoFile('images/personal-portrait.jpg', photo));
});
