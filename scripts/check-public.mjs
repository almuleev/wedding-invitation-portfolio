import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';

// Review the actual tracked publication, including staged files.
const files = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' }).split('\0').filter(Boolean);
if (!files.length) throw new Error('No tracked files: stage the intended publication first.');
const allowedRoots = new Set(['src', 'server', 'scripts', 'docs']);
const allowedTop = new Set(['.gitignore', '.gitattributes', 'AGENTS.md', 'README.md', 'package.json', 'package-lock.json', 'tsconfig.json', 'vite.config.ts', 'index.html', '.github/workflows/demo.yml']);
const problems = [];
const approvedMedia = JSON.parse(execFileSync('git', ['show', ':scripts/approved-media.json'], { encoding: 'utf8' }));
const approvedName = /^(?:images\/dresscode\/(?:dress-(?:beige|olive|wine)|suit-(?:black|olive|wine))\.jpg|images\/responsive\/(?:dress-(?:beige|olive|wine)|suit-(?:black|olive|wine))-[a-f0-9]{12}-(?:320|640|900)\.webp|audio\/(?:letter-open\.wav|invitation-demo\.mp3|CREDITS\.txt))$/;
for (const [file, hash] of Object.entries(approvedMedia)) {
  if (!approvedName.test(file) || !/^[a-f0-9]{64}$/.test(hash)) problems.push('Invalid approved media manifest');
}
for (const file of files) {
  if (file === 'scripts/approved-media.json') continue; // Validated above; hexadecimal digests are not phone numbers.
  const approvedHash = approvedMedia[file.replace(/^public\//, '')];
  if (file.startsWith('public/') && approvedHash) {
    const bytes = execFileSync('git', ['show', `:${file}`], { maxBuffer: 32 * 1024 * 1024 });
    if (createHash('sha256').update(bytes).digest('hex') !== approvedHash) problems.push(`${file}: approved media hash mismatch`);
    continue;
  }
  const allowed = allowedTop.has(file) || allowedRoots.has(file.split('/')[0]) || file === 'public/favicon.svg' || /^public\/fonts\/(?:webfont-\d+\.woff2|fonts\.css|[a-z]+-OFL\.txt)$/.test(file) || /^public\/images\/[a-z-]+\.svg$/.test(file);
  if (!allowed || /\.(?:jsonl|pem|key|pfx|p12|db|sqlite|log)$/i.test(file) || /(?:^|\/)(?:\.env(?:\.|$)|data\/|deploy\/|screenshots\/|credentials|admin-auth\.json)/i.test(file)) problems.push(`${file}: unexpected publication file`);
  if (/\.(woff2|wav)$/.test(file)) continue;
  const text = execFileSync('git', ['show', `:${file}`], { encoding: 'utf8' });
  const rules = [
    [/-----BEGIN (?:OPENSSH |RSA |EC |ENCRYPTED )?PRIVATE KEY-----/, 'private key'],
    [/\b(?:gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,})\b/, 'access token'],
    [/\bssh:\/\//, 'SSH remote'],
    [/(?:\+7|8)[\s(-]*\d{3}[\s)-]*\d{3}[\s-]*\d{2}[\s-]*\d{2}/, 'phone number'],
  ];
  for (const [pattern, label] of rules) if (pattern.test(text)) problems.push(`${file}: ${label}`);
  for (const match of text.matchAll(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g)) {
    if (!['127.0.0.1', '0.0.0.0'].includes(match[0])) problems.push(`${file}: external IP address`);
  }
}
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
console.log(`Privacy publication check passed: ${files.length} tracked files.`);
