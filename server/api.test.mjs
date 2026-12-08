import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { once } from 'node:events';

test('RSVP API stores responses, accepts the dev proxy and protects private data', async t => {
  const directory = await mkdtemp(resolve(tmpdir(), 'wedding-api-'));
  const child = spawn(process.execPath, ['server/index.mjs'], { env: { ...process.env, HOST: '127.0.0.1', PORT: '0', DATA_DIR: directory, WEDDING_DEV: '1' }, stdio: ['ignore', 'pipe', 'pipe'] });
  t.after(async () => { const closed = once(child, 'close'); child.kill(); await closed; await rm(directory, { recursive: true, force: true }); });
  const origin = await new Promise((resolveOrigin, reject) => {
    const timer = setTimeout(() => reject(new Error('API startup timed out')), 8000);
    child.stdout.on('data', chunk => { const match = chunk.toString().match(/http:\/\/127\.0\.0\.1:\d+/); if (match) { clearTimeout(timer); resolveOrigin(match[0]); } });
    child.on('error', error => { clearTimeout(timer); reject(error); });
  });
  const payload = { name: 'Проверочный Гость', attendance: 'yes', registryAttendance: true, registryApproved: true, drinks: ['Шампанское'], comment: 'Тест в изолированном каталоге', website: '' };
  const post = (body, requestOrigin = 'http://127.0.0.1:5173') => fetch(`${origin}/api/rsvp`, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: requestOrigin }, body: JSON.stringify(body) });
  await t.test('sanitised illustration is served as SVG with bounded caching', async () => {
    const manifest = JSON.parse(await readFile(new URL('../src/photos.json', import.meta.url), 'utf8'));
    const file = manifest['couple-by-water.jpg'].variants[0].file;
    const response = await fetch(`${origin}/${file}`);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('content-type'), 'image/svg+xml');
    assert.equal(response.headers.get('cache-control'), 'public, max-age=3600');
    const bytes = Buffer.from(await response.arrayBuffer());
    assert.ok(bytes.toString('utf8').startsWith('<svg'));
    assert.ok(bytes.length < 40000, 'illustration remains inexpensive on a slow connection');
  });
  await t.test('saves a valid response from the Vite origin', async () => {
    const response = await post(payload); assert.equal(response.status, 201);
    const result = await response.json(); assert.equal(result.ok, true);
    const saved = JSON.parse((await readFile(resolve(directory, 'rsvps.jsonl'), 'utf8')).trim());
    assert.equal(saved.registryAttendance, true); assert.equal(Object.hasOwn(saved, 'registryApproved'), false, 'public form must not grant organizer approval'); assert.equal(saved.id, result.id); assert.equal(saved.name, payload.name); assert.deepEqual(saved.drinks, payload.drinks);
  });
  await t.test('rejects invalid data and unrelated origins', async () => {
    assert.equal((await post({ ...payload, name: '' })).status, 400);
    assert.equal((await post(payload, 'https://unrelated.example')).status, 403);
    assert.equal((await fetch(`${origin}/api/rsvp`)).status, 405);
  });
  await t.test('does not expose stored guest data', async () => {
    assert.equal((await fetch(`${origin}/data/rsvps.jsonl`)).status, 404);
    assert.equal((await readFile(resolve(directory, 'rsvps.jsonl'), 'utf8')).trim().split('\n').length, 1);
  });
});
