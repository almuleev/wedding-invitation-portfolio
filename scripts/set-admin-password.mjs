import { randomBytes } from 'node:crypto';
import { spawnSync } from 'node:child_process';
const password = randomBytes(24).toString('base64url');
const result = spawnSync(process.execPath, ['server/admin-password.mjs', '--stdin', ...process.argv.slice(2)], { input: password + '\n', encoding: 'utf8' });
if (result.status !== 0) { console.error(result.stderr || 'Password setup failed'); process.exit(1); }
console.log('Локальный пароль (не публикуйте его): ' + password);
