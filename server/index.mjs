import { withResponsesLock } from './response-storage.mjs';
import { serveAudio } from './media.mjs';
import http from 'node:http';
import { randomUUID } from 'node:crypto';
import { appendFile, mkdir, readFile, stat } from 'node:fs/promises';
import { dirname, extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateRsvp } from './validation.mjs';
import { createAdmin } from './admin.mjs';
import { backupResponses } from './admin-data.mjs';
import { clientIp } from './http.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = resolve(root, 'dist');
const dataDirectory = resolve(process.env.DATA_DIR || resolve(root, 'data'));
const port = Number(process.env.PORT || 3001);
const host = process.env.HOST || '127.0.0.1';
const handleAdmin = createAdmin(dataDirectory);
const limit = new Map();
const mime = { '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.png': 'image/png', '.ico': 'image/x-icon' };
function json(res, code, payload) { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(payload)); }
setInterval(() => { const now = Date.now(); for (const [ip, item] of limit) if (now > item.until) limit.delete(ip); }, 60000).unref();

const server = http.createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  const url = new URL(req.url || '/', 'http://localhost');
  if (url.pathname === '/api/admin' || url.pathname.startsWith('/api/admin/')) return handleAdmin(req, res, url);
  const adminPage = url.pathname === '/admin' || url.pathname.startsWith('/admin/');
  if (adminPage) {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow'); res.setHeader('Cache-Control', 'no-store'); res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'");
  }
  if (url.pathname === '/api/rsvp') {
    if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return json(res, 405, { error: 'Метод не поддерживается.' }); }
    if (!req.headers['content-type']?.startsWith('application/json')) return json(res, 415, { error: 'Ожидается JSON.' });
    if (req.headers.origin) {
      try {
        const origin = new URL(req.headers.origin);
        const devOrigin = process.env.WEDDING_DEV === '1' && ['http://127.0.0.1:5173', 'http://localhost:5173'].includes(origin.origin);
        const configuredOrigin = (process.env.ALLOWED_ORIGINS || '').split(',').map(value => value.trim()).includes(origin.origin);
        if (origin.host !== req.headers.host && !devOrigin && !configuredOrigin) return json(res, 403, { error: 'Отправьте анкету со страницы приглашения.' });
      }
      catch { return json(res, 403, { error: 'Неверный источник запроса.' }); }
    }
    const ip = clientIp(req);
    const bucket = limit.get(ip);
    if (bucket && bucket.until > Date.now() && bucket.count >= 20) return json(res, 429, { error: 'Слишком много попыток. Пожалуйста, повторите через несколько минут.' });
    limit.set(ip, bucket && bucket.until > Date.now() ? { ...bucket, count: bucket.count + 1 } : { count: 1, until: Date.now() + 300000 });
    try {
      let raw = '';
      for await (const chunk of req) {
        raw += chunk.toString();
        if (Buffer.byteLength(raw) > 16000) return json(res, 413, { error: 'Анкета слишком большая.' });
      }
      let parsed;
      try { parsed = JSON.parse(raw); } catch { return json(res, 400, { error: 'Не удалось прочитать анкету.' }); }
      let response;
      try { response = validateRsvp(parsed); } catch (error) { return json(res, 400, { error: error.message }); }
      const record = { id: randomUUID(), submittedAt: new Date().toISOString(), ...response };
      await withResponsesLock(dataDirectory, async () => {
        await mkdir(dataDirectory, { recursive: true });
        await appendFile(resolve(dataDirectory, 'rsvps.jsonl'), JSON.stringify(record) + '\n', { encoding: 'utf-8', mode: 0o600 });
        try { await backupResponses(dataDirectory); } catch (error) { console.error('Guest backup failed:', error.name); }
      });
      return json(res, 201, { ok: true, id: record.id });
    } catch (error) { console.error('RSVP storage error:', error.message); return json(res, 500, { error: 'Не удалось сохранить ответ. Попробуйте позже или позвоните Анне.' }); }
  }
  if (url.pathname.startsWith('/api/')) return json(res, 404, { error: 'Не найдено.' });
  if (!['GET', 'HEAD'].includes(req.method || '')) { res.writeHead(405); return res.end(); }
  try {
    const pathname = decodeURIComponent(url.pathname);
    let path = resolve(dist, '.' + pathname);
    if (path !== dist && !path.startsWith(dist + sep)) { res.writeHead(403); return res.end(); }
    if (pathname === '/') path = resolve(dist, 'index.html');
    try { if (!(await stat(path)).isFile()) throw new Error('not file'); }
    catch { if (!extname(path)) path = resolve(dist, 'index.html'); else { res.writeHead(404); return res.end('Not found'); } }
    const body = await readFile(path);
    if (['.mp3', '.wav'].includes(extname(path))) return serveAudio(req, res, body, mime[extname(path)]);
    res.writeHead(200, { 'Content-Type': mime[extname(path)] || 'application/octet-stream', 'Cache-Control': adminPage ? 'no-store' : extname(path) === '.html' ? 'no-cache' : /^\/images\/responsive\/[a-z-]+-[a-f0-9]{12}-[0-9]+\.webp$/.test(pathname) ? 'public, max-age=31536000, immutable' : 'public, max-age=3600' });
    res.end(req.method === 'HEAD' ? undefined : body);
  } catch { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('Сначала выполните npm run build.'); }
});
server.listen(port, host, () => console.log(`Wedding invitation: http://${host}:${server.address().port}`));
backupResponses(dataDirectory).catch(error => console.error('Startup guest backup failed:', error.name));
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.close(() => process.exit(0)));
