export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

export function sendJson(res, status, payload) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'Vary': 'Cookie' });
  res.end(JSON.stringify(payload));
}

export function allowedOrigin(req) {
  if (!req.headers.origin) return false;
  try {
    const origin = new URL(req.headers.origin);
    if (origin.host === req.headers.host) return true;
    if (process.env.WEDDING_DEV === '1' && ['http://127.0.0.1:5173', 'http://localhost:5173'].includes(origin.origin)) return true;
    return (process.env.ALLOWED_ORIGINS || '').split(',').map(value => value.trim()).includes(origin.origin);
  } catch { return false; }
}

export function clientIp(req) {
  const peer = req.socket.remoteAddress || 'unknown';
  if (process.env.NODE_ENV === 'production' && ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(peer)) {
    const forwarded = req.headers['x-forwarded-for'];
    if (typeof forwarded === 'string' && /^[a-fA-F0-9:.]{1,64}$/.test(forwarded)) return forwarded;
  }
  return peer;
}

export async function readJson(req, maximum = 4096) {
  if (req.headers['content-type']?.split(';')[0].trim() !== 'application/json') throw new HttpError(415, 'Ожидается JSON.');
  return new Promise((resolve, reject) => {
    const parts = [];
    let size = 0;
    req.on('data', chunk => { size += chunk.length; if (size <= maximum) parts.push(chunk); });
    req.on('end', () => {
      if (size > maximum) return reject(new HttpError(413, 'Слишком большой запрос.'));
      try { resolve(JSON.parse(Buffer.concat(parts).toString('utf8'))); }
      catch { reject(new HttpError(400, 'Не удалось прочитать запрос.')); }
    });
    req.on('error', () => reject(new HttpError(400, 'Соединение прервано.')));
  });
}
