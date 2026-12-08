import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';

const approvedMedia = JSON.parse(readFileSync(new URL('./approved-media.json', import.meta.url), 'utf8'));

export const demoPolicy = "default-src 'self'; connect-src 'none'; form-action 'none'; base-uri 'none'; object-src 'none'; frame-src 'none'; worker-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; media-src 'self'";

export function validateDemoBase(base) {
  if (!/^\/(?:[A-Za-z0-9_-]+\/)*$/.test(base)) throw new Error('Demo BASE_PATH must be a local directory path.');
  return base;
}

export function addDemoPolicy(html) {
  return html.replace(/(<meta charset="UTF-8"\s*\/?>)/i, `$1\n    <meta http-equiv="Content-Security-Policy" content="${demoPolicy}" />\n    <meta name="referrer" content="no-referrer" />`);
}

export function checkDemoFile(file, content) {
  if (Object.hasOwn(approvedMedia, file)) {
    if (createHash('sha256').update(content).digest('hex') !== approvedMedia[file]) throw new Error(`Approved media changed: ${file}`);
    return;
  }
  const allowed = /^(?:index\.html|\.nojekyll|favicon\.svg|assets\/index-[A-Za-z0-9_-]+\.(?:js|css)|fonts\/(?:fonts\.css|webfont-\d+\.woff2|[a-z]+-OFL\.txt)|images\/[a-z-]+\.svg)$/;
  if (!allowed.test(file)) throw new Error(`Unexpected demo file: ${file}`);
  if (/\.(woff2|wav)$/.test(file) || /-OFL\.txt$/.test(file)) return;
  const text = content.toString('utf8');
  if (/api\/rsvp|api\/admin|XMLHttpRequest|sendBeacon|WebSocket|localStorage|sessionStorage|document\.cookie/.test(text)) {
    throw new Error(`Network API or persistent visitor storage in demo: ${file}`);
  }
  // SVG/MathML namespace identifiers are not requests; React's error reference
  // is a dependency diagnostic, not a site link or remote asset.
  const safeIdentifiers = new Set([
    'http://www.w3.org/2000/svg', 'http://www.w3.org/1998/Math/MathML',
    'http://www.w3.org/1999/xlink', 'http://www.w3.org/XML/1998/namespace',
    'https://react.dev/errors/',
    'https://yandex.ru/maps/?text=%D0%9A%D1%80%D0%B0%D1%81%D0%BD%D0%B0%D1%8F%20%D0%BF%D0%BB%D0%BE%D1%89%D0%B0%D0%B4%D1%8C%2C%20%D0%9C%D0%BE%D1%81%D0%BA%D0%B2%D0%B0', // Owner-authorised demonstration map.
  ]);
  for (const match of text.matchAll(/https?:\/\/[^\s"'<>`\\)]+/g)) {
    if (!safeIdentifiers.has(match[0])) throw new Error(`External address in demo: ${file}`);
  }
  if (/(?:href|src|action)\s*=\s*["']\s*\/\/|["'](?:wss?:|tel:|mailto:|\/\/)[^"']+/i.test(text)) {
    throw new Error(`External navigation or resource in demo: ${file}`);
  }
  if (file === 'index.html' && (!text.includes(`content="${demoPolicy}"`) || !text.includes('content="no-referrer"'))) {
    throw new Error('Demo isolation policy is missing.');
  }
}

export function verifyDemoDirectory(directory) {
  function visit(relative = '') {
    for (const entry of readdirSync(join(directory, relative), { withFileTypes: true })) {
      const file = relative ? `${relative}/${entry.name}` : entry.name;
      if (entry.isDirectory()) visit(file);
      else if (entry.isFile()) checkDemoFile(file, readFileSync(join(directory, file)));
      else throw new Error(`Non-regular demo file: ${file}`);
    }
  }
  visit();
  checkDemoFile('index.html', readFileSync(join(directory, 'index.html')));
}
