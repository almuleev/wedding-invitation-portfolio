import { spawnSync } from 'node:child_process';
import { writeFileSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const env = { ...process.env, VITE_DEMO_MODE: '1' };
for (const args of [
  ['node_modules/typescript/bin/tsc', '--noEmit'],
  ['node_modules/vite/bin/vite.js', 'build', '--outDir', 'dist-demo'],
]) {
  const result = spawnSync(process.execPath, args, { env, stdio: 'inherit' });
  if (result.status !== 0) process.exit(result.status || 1);
}
writeFileSync('dist-demo/.nojekyll', '');
// Ensure the static publication has no organiser client or RSVP API calls.
for (const file of readdirSync('dist-demo/assets')) {
  if (/admin/i.test(file)) throw new Error('Organiser code must not be in the public demo.');
  if (file.endsWith('.js') && /api\/rsvp|api\/admin/.test(readFileSync(join('dist-demo/assets', file), 'utf8'))) {
    throw new Error('The public demo must not call a guest or organiser API.');
  }
}
console.log('Static demo verified: no RSVP API calls or organiser bundles.');
