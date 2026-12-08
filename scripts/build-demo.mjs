import { spawnSync } from 'node:child_process';
import { writeFileSync, readFileSync } from 'node:fs';
import { addDemoPolicy, validateDemoBase, verifyDemoDirectory } from './demo-isolation.mjs';

const env = { ...process.env, VITE_DEMO_MODE: '1', BASE_PATH: validateDemoBase(process.env.BASE_PATH || '/') };
for (const args of [
  ['node_modules/typescript/bin/tsc', '--noEmit'],
  ['node_modules/vite/bin/vite.js', 'build', '--outDir', 'dist-demo'],
]) {
  const result = spawnSync(process.execPath, args, { env, stdio: 'inherit' });
  if (result.status !== 0) process.exit(result.status || 1);
}
writeFileSync('dist-demo/.nojekyll', '');
writeFileSync('dist-demo/index.html', addDemoPolicy(readFileSync('dist-demo/index.html', 'utf8')));
verifyDemoDirectory('dist-demo');
console.log('Static demo isolation verified: browser network/form restrictions, local assets, no API or visitor storage.');
