import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve, join } from 'node:path';
import { once } from 'node:events';
import { matchesRegistryFilter } from '../src/admin/registryFilter.ts';
import { prepareReport } from './admin-data.mjs';

const sample = [
  { id: 'a', name: 'Анна Иванова', attendance: 'yes', registryAttendance: true, drinks: ['Белое вино', 'Шампанское'], comment: '', submittedAt: '2026-12-01T10:00:00Z' },
  { id: 'b', name: 'Иван Алексейов', attendance: 'no', registryAttendance: true, drinks: ['Виски'], comment: '', submittedAt: '2026-12-02T10:00:00Z' },
  { id: 'c', name: 'АННА  ИВАНОВА', attendance: 'yes', registryAttendance: false, drinks: ['Не пью алкоголь'], comment: '=HYPERLINK("test") <tag>', submittedAt: '2026-12-03T10:00:00Z' },
  { id: 'd', name: 'Анна Тестовая', attendance: 'yes', drinks: [], comment: '', submittedAt: '2026-12-04T10:00:00Z' },
];

test('statistics use confirmed guests, explicit latest-name grouping and drink preferences', () => {
  const report = prepareReport(sample);
  assert.equal(report.stats.registryAttending, 0);
  assert.equal(report.stats.total, 3); assert.equal(report.stats.attending, 2); assert.equal(report.stats.declined, 1);
  assert.equal(report.stats.nondrinkers, 1); assert.equal(report.stats.unspecified, 1); assert.equal(report.repeatedResponses, 1);
  assert.equal(report.stats.drinks.find(row => row.name === 'Виски').count, 0);
  assert.equal(report.stats.drinks.find(row => row.name === 'Шампанское').count, 0);
  const all = prepareReport(sample, 'all');
  assert.equal(all.stats.registryAttending, 1);
  assert.equal(all.stats.total, 4); assert.equal(all.stats.attending, 3); assert.equal(all.stats.drinks.find(row => row.name === 'Шампанское').count, 1);
});

test('organizer authentication, protected exports, backups and session invalidation', async t => {
  const directory = await mkdtemp(resolve(tmpdir(), 'wedding-admin-'));
  const password = 'Test-only-organizer-Password-673';
  const env = { ...process.env, HOST: '127.0.0.1', PORT: '0', DATA_DIR: directory, WEDDING_DEV: '1', NODE_ENV: 'test' };
  const setup = reset => spawnSync(process.execPath, ['server/admin-password.mjs', '--stdin', ...(reset ? ['--reset'] : [])], { env, input: password + '\n', encoding: 'utf8' });
  assert.equal(setup(false).status, 0);
  assert.notEqual(setup(false).status, 0, 'does not silently replace an existing password');
  assert.ok(!(await readFile(join(directory, 'admin-auth.json'), 'utf8')).includes(password));
  await writeFile(join(directory, 'rsvps.jsonl'), sample.map(row => JSON.stringify(row)).join('\n') + '\n');
  const child = spawn(process.execPath, ['server/index.mjs'], { env, stdio: ['ignore', 'pipe', 'pipe'] });
  t.after(async () => { const closed = once(child, 'close'); child.kill(); await closed; await rm(directory, { recursive: true, force: true }); });
  const origin = await new Promise((resolveOrigin, reject) => {
    const timer = setTimeout(() => reject(new Error('API startup timed out')), 8000);
    child.stdout.on('data', chunk => { const match = chunk.toString().match(/http:\/\/127\.0\.0\.1:\d+/); if (match) { clearTimeout(timer); resolveOrigin(match[0]); } });
    child.on('error', error => { clearTimeout(timer); reject(error); });
  });
  const login = (value, requestOrigin = origin) => fetch(origin + '/api/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: requestOrigin }, body: JSON.stringify({ password: value }) });
  let cookie, csrf;
  await t.test('blocks data/export without login and rejects cross-origin login', async () => {
    for (const path of ['responses', 'export.xlsx']) assert.equal((await fetch(origin + '/api/admin/' + path)).status, 401);
    assert.equal((await login(password, 'https://other.example')).status, 403);
    assert.equal((await login('wrong-password')).status, 401);
    const response = await login(password);
    assert.equal(response.status, 200);
    const setCookie = response.headers.get('set-cookie');
    assert.match(setCookie, /HttpOnly/); assert.match(setCookie, /SameSite=Strict/);
    cookie = setCookie.split(';')[0]; csrf = (await response.json()).csrf;
    assert.ok(cookie.length > 50);
  });
  await t.test('returns accurate statistics and an actual XLSX workbook', async () => {
    const response = await fetch(origin + '/api/admin/responses', { headers: { Cookie: cookie } });
    assert.equal(response.status, 200); assert.equal(response.headers.get('cache-control'), 'no-store');
    const report = await response.json(); assert.equal(report.rows.find(row => row.id === 'd').registryAttendance, null, 'old responses must not be treated as an explicit refusal'); assert.equal(report.rows.find(row => row.id === 'c').registryAttendance, false); assert.equal(report.rows.length, 3); assert.equal(report.stats.nondrinkers, 1);
    const download = await fetch(origin + '/api/admin/export.xlsx', { headers: { Cookie: cookie } });
    assert.equal(download.status, 200); assert.match(download.headers.get('content-type'), /spreadsheetml/);
    const bytes = Buffer.from(await download.arrayBuffer()); assert.equal(bytes.readUInt32LE(0), 0x04034b50);
    assert.ok(bytes.includes(Buffer.from('xl/worksheets/sheet3.xml')));
    assert.ok(bytes.includes(Buffer.from('Хочет прийти в ЗАГС')));
    assert.ok(bytes.includes(Buffer.from('ЗАГС согласован организатором')));
    assert.ok(bytes.includes(Buffer.from('Не указано')));
    assert.ok(bytes.includes(Buffer.from('=HYPERLINK(&quot;test&quot;) &lt;tag&gt;')));
    assert.ok(!bytes.includes(Buffer.from('<f>')));
    await writeFile(join(directory, 'export.xlsx'), bytes);
    const python = process.platform === 'win32' ? 'python' : 'python3';
    const inspected = spawnSync(python, ['-c', 'import zipfile,sys,xml.etree.ElementTree as ET; z=zipfile.ZipFile(sys.argv[1]); assert z.testzip() is None; [ET.fromstring(z.read(n)) for n in z.namelist()]; print("Valid ZIP CRCs and XML")', join(directory, 'export.xlsx')], { encoding: 'utf8' });
    assert.equal(inspected.status, 0, inspected.stderr);
  });
  await t.test('registry approval is protected, durable and independent of the guest response', async () => {
    const source = await readFile(join(directory, 'rsvps.jsonl'), 'utf8');
    const patch = (id, body, headers = { Cookie: cookie, Origin: origin, 'X-CSRF-Token': csrf }) => fetch(origin + '/api/admin/responses/' + id + '/registry', { method: 'PATCH', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
    assert.equal((await patch('a', { approved: true }, { Origin: origin })).status, 401);
    assert.equal((await patch('a', { approved: true }, { Cookie: cookie, Origin: origin })).status, 403);
    assert.equal((await patch('a', { approved: true }, { Cookie: cookie, Origin: 'https://other.example', 'X-CSRF-Token': csrf })).status, 403);
    assert.equal((await patch('a', { approved: 'true' })).status, 400);
    assert.equal((await patch('a', { approved: true, registryAttendance: false })).status, 400);
    assert.equal((await patch('missing', { approved: true })).status, 404);
    assert.equal((await patch('b', { approved: true })).status, 409);
    const get = async (mode = 'all') => (await fetch(origin + '/api/admin/responses?mode=' + mode, { headers: { Cookie: cookie } })).json();
    assert.equal((await patch('a', { approved: true })).status, 200);
    let report = await get();
    assert.equal(report.rows.find(row => row.id === 'a').registryAttendance, true);
    assert.equal(report.rows.find(row => row.id === 'a').registryApproved, true);
    assert.equal((await get('latest')).rows.find(row => row.id === 'c').registryApproved, false, 'same-name repeated submissions have independent agreements');
    assert.equal((await patch('a', { approved: false })).status, 200);
    report = await get();
    assert.equal(report.rows.find(row => row.id === 'a').registryAttendance, true, 'unchecking approval must not uncheck guest intent');
    assert.equal(report.rows.find(row => row.id === 'a').registryApproved, false);
    assert.equal((await patch('d', { approved: true })).status, 200);
    report = await get('latest');
    assert.equal(report.rows.find(row => row.id === 'd').registryAttendance, null, 'organizer approval must not invent an answer for an old guest');
    assert.equal(report.stats.registryApproved, 1);
    assert.equal(report.stats.registryAttending, 0);
    const saved = JSON.parse(await readFile(join(directory, 'registry-approvals.json'), 'utf8'));
    assert.equal(saved.a.approved, false); assert.equal(saved.d.approved, true);
    assert.ok(Date.parse(saved.d.updatedAt));
    assert.equal(await readFile(join(directory, 'rsvps.jsonl'), 'utf8'), source, 'guest responses remain byte-for-byte unchanged');
    assert.equal((await fetch(origin + '/registry-approvals.json')).status, 404);
    const concurrent = await Promise.all([patch('d', { approved: false }), patch('a', { approved: true })]);
    assert.ok(concurrent.every(response => response.status === 200));
    const afterConcurrent = JSON.parse(await readFile(join(directory, 'registry-approvals.json'), 'utf8'));
    assert.equal(afterConcurrent.a.approved, true); assert.equal(afterConcurrent.d.approved, false);
    assert.equal(await readFile(join(directory, 'rsvps.jsonl'), 'utf8'), source);
  });
  await t.test('requires CSRF on logout and invalidates the session afterwards', async () => {
    const post = headers => fetch(origin + '/api/admin/logout', { method: 'POST', headers: { Origin: origin, Cookie: cookie, ...headers } });
    assert.equal((await post({})).status, 403);
    assert.equal((await post({ 'X-CSRF-Token': csrf })).status, 200);
    assert.equal((await fetch(origin + '/api/admin/responses', { headers: { Cookie: cookie } })).status, 401);
  });
  await t.test('password reset invalidates existing sessions without touching responses', async () => {
    const response = await login(password); cookie = response.headers.get('set-cookie').split(';')[0];
    assert.equal(setup(true).status, 0);
    assert.equal((await fetch(origin + '/api/admin/responses', { headers: { Cookie: cookie } })).status, 401);
    assert.equal((await readFile(join(directory, 'rsvps.jsonl'), 'utf8')).trim().split('\n').length, 4);
    const snapshots = (await readdir(join(directory, 'backups'))).filter(name => /^responses-\d{4}-\d{2}-\d{2}\.jsonl$/.test(name));
    assert.equal(snapshots.length, 1);
    assert.equal((await readFile(join(directory, 'backups', snapshots[0]), 'utf8')).trim().split('\n').length, 4);
    assert.equal((await fetch(origin + '/data/admin-auth.json')).status, 404);
  });
  await t.test('deletes only an authorized selected response, updates reports and keeps concurrent arrivals', async () => {
    const loggedIn = await login(password);
    cookie = loggedIn.headers.get('set-cookie').split(';')[0];
    csrf = (await loggedIn.json()).csrf;
    const remove = (id, headers = { Origin: origin, Cookie: cookie, 'X-CSRF-Token': csrf }) => fetch(origin + '/api/admin/responses/' + id, { method: 'DELETE', headers });
    const original = await readFile(join(directory, 'rsvps.jsonl'), 'utf8');
    assert.equal((await remove('c', { Origin: origin })).status, 401);
    assert.equal((await remove('c', { Origin: origin, Cookie: cookie })).status, 403);
    assert.equal((await remove('c', { Origin: 'https://other.example', Cookie: cookie, 'X-CSRF-Token': csrf })).status, 403);
    assert.equal(await readFile(join(directory, 'rsvps.jsonl'), 'utf8'), original);
    assert.equal((await remove('c')).status, 200);
    assert.equal((await remove('c')).status, 404);
    const report = await (await fetch(origin + '/api/admin/responses', { headers: { Cookie: cookie } })).json();
    assert.equal(report.totalResponses, 3);
    assert.equal(report.stats.nondrinkers, 0);
    assert.equal(report.stats.registryAttending, 1);
    assert.equal(report.rows.find(row => row.id === 'a').registryAttendance, true);
    assert.ok(report.rows.some(row => row.id === 'a'), 'previous answer survives deleting the newest one');
    assert.ok(!report.rows.some(row => row.id === 'c'));
    const snapshots = await readdir(join(directory, 'backups', 'before-deletion'));
    assert.equal(snapshots.length, 1);
    assert.equal(await readFile(join(directory, 'backups', 'before-deletion', snapshots[0]), 'utf8'), original);
    const workbook = Buffer.from(await (await fetch(origin + '/api/admin/export.xlsx?mode=all', { headers: { Cookie: cookie } })).arrayBuffer());
    assert.ok(!workbook.includes(Buffer.from('HYPERLINK')), 'deleted response is removed from history export too');
    const [deleted, arrived] = await Promise.all([
      remove('b'),
      fetch(origin + '/api/rsvp', { method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'Новый гость', attendance: 'yes', drinks: ['Белое вино'], comment: '', website: '' }) }),
    ]);
    assert.equal(deleted.status, 200); assert.equal(arrived.status, 201);
    const newId = (await arrived.json()).id;
    const rows = (await readFile(join(directory, 'rsvps.jsonl'), 'utf8')).trim().split('\n').map(line => JSON.parse(line));
    assert.deepEqual(new Set(rows.map(row => row.id)), new Set(['a', 'd', newId]));
    assert.equal((await fetch(origin + '/data/backups/before-deletion/' + snapshots[0])).status, 404);
  });
  await t.test('limits password guessing', async () => {
    for (let i = 0; i < 5; i++) assert.equal((await login('wrong-password')).status, 401);
    assert.equal((await login(password)).status, 429);
  });
});


test('registry filter distinguishes guest intent, approval and awaiting agreement', () => {
  const waiting = { attendance: 'yes', registryAttendance: true, registryApproved: false };
  const approved = { ...waiting, registryApproved: true };
  const declined = { ...waiting, registryAttendance: false };
  const unknown = { ...waiting, registryAttendance: null };
  const absent = { ...approved, attendance: 'no' };
  assert.equal(matchesRegistryFilter(waiting, 'wants'), true);
  assert.equal(matchesRegistryFilter(waiting, 'pending'), true);
  assert.equal(matchesRegistryFilter(approved, 'pending'), false);
  assert.equal(matchesRegistryFilter(approved, 'approved'), true);
  assert.equal(matchesRegistryFilter(declined, 'declined'), true);
  assert.equal(matchesRegistryFilter(unknown, 'unknown'), true);
  assert.equal(matchesRegistryFilter(unknown, 'declined'), false);
  assert.equal(matchesRegistryFilter(absent, 'approved'), false);
  assert.equal(matchesRegistryFilter(absent, ''), true);
});
