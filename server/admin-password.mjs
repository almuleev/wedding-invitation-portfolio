import { randomBytes } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { scrypt } from './admin-auth.mjs';

if (!process.argv.includes('--stdin')) throw new Error('Передайте пароль через stdin с флагом --stdin. Не передавайте пароль в командной строке.');
const directory = resolve(process.env.DATA_DIR || 'data');
const path = join(directory, 'admin-auth.json');
try { await readFile(path); if (!process.argv.includes('--reset')) throw new Error('Пароль уже настроен. Для смены используйте --reset.'); }
catch (error) { if (error.code !== 'ENOENT') throw error; }
let input = '';
for await (const chunk of process.stdin) { input += chunk; if (input.length > 1024) throw new Error('Пароль слишком длинный.'); }
const password = input.replace(/\r?\n$/, '');
if (password.length < 12 || password.length > 128) throw new Error('Пароль должен содержать от 12 до 128 символов.');
const salt = randomBytes(16).toString('hex');
const hash = (await scrypt(password, salt, 64)).toString('hex');
await mkdir(directory, { recursive: true });
const temporary = path + '.' + randomBytes(6).toString('hex') + '.tmp';
await writeFile(temporary, JSON.stringify({ salt, hash, version: randomBytes(16).toString('hex'), changedAt: new Date().toISOString() }), { mode: 0o600 });
await rename(temporary, path);
console.log('Пароль организатора настроен. Прежние сеансы будут завершены.');
