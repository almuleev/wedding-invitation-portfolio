import { randomBytes, scrypt as scryptCallback, timingSafeEqual, createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { HttpError, allowedOrigin, clientIp, readJson, sendJson } from './http.mjs';

export const scrypt = promisify(scryptCallback);
export const COOKIE = 'wedding_organizer_session';
const LIFETIME = 8 * 60 * 60 * 1000;
const IDLE = 60 * 60 * 1000;
const tokenHash = value => createHash('sha256').update(value).digest('hex');
const safeEqual = (a, b) => typeof a === 'string' && typeof b === 'string' && Buffer.byteLength(a) === Buffer.byteLength(b) && timingSafeEqual(Buffer.from(a), Buffer.from(b));

export function createAuth(dataDirectory) {
  const sessions = new Map();
  const attempts = new Map();
  let version = '';
  let verifying = false;
  let globalWindow = { until: 0, count: 0 };
  const cookiePath = process.env.PUBLIC_BASE_PATH || '/';
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  const setCookie = (res, token, age) => res.setHeader('Set-Cookie', `${COOKIE}=${token}; Path=${cookiePath}; HttpOnly; SameSite=Strict; Max-Age=${age}${secure}`);

  async function config() {
    try {
      const value = JSON.parse(await readFile(join(dataDirectory, 'admin-auth.json'), 'utf8'));
      if (!/^[a-f0-9]{128}$/.test(value.hash) || !/^[a-f0-9]{32}$/.test(value.salt) || typeof value.version !== 'string') throw new Error('Invalid admin config');
      if (version !== value.version) { sessions.clear(); version = value.version; }
      return value;
    } catch (error) { if (error.code === 'ENOENT') return null; throw error; }
  }

  async function session(req) {
    if (!await config()) return null;
    const cookie = (req.headers.cookie || '').split(';').map(part => part.trim()).find(part => part.startsWith(COOKIE + '='));
    const token = cookie?.slice(COOKIE.length + 1);
    if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
    const key = tokenHash(token);
    const value = sessions.get(key);
    if (!value || value.expiresAt <= Date.now() || value.lastSeen + IDLE <= Date.now()) { sessions.delete(key); return null; }
    value.lastSeen = Date.now();
    return { ...value, key };
  }

  async function requireSession(req) {
    const value = await session(req);
    if (!value) throw new HttpError(401, 'Войдите в кабинет организатора.');
    return value;
  }

  async function requireMutation(req) {
    const value = await requireSession(req);
    if (!allowedOrigin(req) || !safeEqual(req.headers['x-csrf-token'], value.csrf)) throw new HttpError(403, 'Обновите страницу и повторите действие.');
    return value;
  }

  async function handle(req, res, pathname) {
    if (pathname === '/api/admin/session' && req.method === 'GET') {
      const value = await session(req);
      return sendJson(res, 200, value ? { authenticated: true, csrf: value.csrf, expiresAt: value.expiresAt } : { authenticated: false, configured: !!await config() });
    }
    if (pathname === '/api/admin/login' && req.method === 'POST') {
      if (!allowedOrigin(req)) throw new HttpError(403, 'Откройте кабинет на сайте приглашения.');
      const auth = await config();
      if (!auth) throw new HttpError(503, 'Вход пока не настроен.');
      const now = Date.now();
      for (const [key, bucket] of attempts) if (bucket.until < now) attempts.delete(key);
      const ip = clientIp(req);
      const previous = attempts.get(ip);
      if (previous && previous.until > now && previous.count >= 5) {
        res.setHeader('Retry-After', String(Math.ceil((previous.until - now) / 1000)));
        throw new HttpError(429, 'Слишком много попыток. Попробуйте через 15 минут.');
      }
      if (globalWindow.until < now) globalWindow = { until: now + 60000, count: 0 };
      if (verifying || globalWindow.count >= 30) throw new HttpError(429, 'Попробуйте войти немного позже.');
      const input = await readJson(req);
      if (verifying || globalWindow.count >= 30) throw new HttpError(429, 'Попробуйте войти немного позже.');
      attempts.set(ip, previous && previous.until > now ? { ...previous, count: previous.count + 1 } : { count: 1, until: now + 900000 });
      globalWindow.count++;
      if (typeof input?.password !== 'string' || input.password.length < 1 || input.password.length > 128) throw new HttpError(401, 'Неверный пароль.');
      verifying = true;
      let verified;
      try { verified = timingSafeEqual(await scrypt(input.password, auth.salt, 64), Buffer.from(auth.hash, 'hex')); }
      finally { verifying = false; }
      if (!verified) throw new HttpError(401, 'Неверный пароль.');
      attempts.delete(ip);
      for (const [key, value] of sessions) if (value.expiresAt < now || value.lastSeen + IDLE < now) sessions.delete(key);
      if (sessions.size >= 32) sessions.delete(sessions.keys().next().value);
      const token = randomBytes(32).toString('hex');
      const value = { csrf: randomBytes(24).toString('hex'), expiresAt: now + LIFETIME, lastSeen: now };
      sessions.set(tokenHash(token), value);
      setCookie(res, token, LIFETIME / 1000);
      return sendJson(res, 200, { authenticated: true, csrf: value.csrf, expiresAt: value.expiresAt });
    }
    if (pathname === '/api/admin/logout' && req.method === 'POST') {
      const value = await requireSession(req);
      if (!allowedOrigin(req) || !safeEqual(req.headers['x-csrf-token'], value.csrf)) throw new HttpError(403, 'Обновите страницу и повторите выход.');
      sessions.delete(value.key);
      setCookie(res, '', 0);
      return sendJson(res, 200, { ok: true });
    }
    throw new HttpError(405, 'Метод не поддерживается.');
  }
  return { handle, requireSession, requireMutation };
}
