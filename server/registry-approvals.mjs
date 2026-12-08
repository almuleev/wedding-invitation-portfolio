import { constants } from 'node:fs';
import { copyFile, mkdir, open, readFile, rename, stat, unlink } from 'node:fs/promises';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';

// Organizer decisions are separate from the original guest submissions.
export async function readRegistryApprovals(directory) {
  const path = join(directory, 'registry-approvals.json');
  let content;
  try {
    if ((await stat(path)).size > 16 * 1024 * 1024) throw new Error('Approval storage exceeds limit');
    content = await readFile(path, 'utf8');
  } catch (error) { if (error.code === 'ENOENT') return new Map(); throw error; }
  const object = JSON.parse(content);
  if (!object || typeof object !== 'object' || Array.isArray(object)) throw new Error('Invalid registry approvals');
  const entries = Object.entries(object);
  for (const [id, value] of entries) {
    if (!/^[A-Za-z0-9_-]{1,128}$/.test(id) || !value || typeof value.approved !== 'boolean' || !Number.isFinite(Date.parse(value.updatedAt))) throw new Error('Invalid registry approval');
  }
  return new Map(entries);
}

// Caller holds the response writer lock, also used by deletes and new RSVPs.
export async function writeRegistryApproval(directory, id, approved) {
  const approvals = await readRegistryApprovals(directory);
  const value = { approved, updatedAt: new Date().toISOString() };
  approvals.set(id, value);
  const path = join(directory, 'registry-approvals.json');
  const folder = join(directory, 'backups', 'registry-approvals');
  await mkdir(folder, { recursive: true, mode: 0o700 });
  try { await copyFile(path, join(folder, `${Date.now()}-${randomUUID()}.json`), constants.COPYFILE_EXCL); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
  const temporary = join(directory, `.registry-approvals-${randomUUID()}.tmp`);
  try {
    const file = await open(temporary, 'wx', 0o600);
    try { await file.writeFile(JSON.stringify(Object.fromEntries(approvals)) + '\n', 'utf8'); await file.sync(); }
    finally { await file.close(); }
    await rename(temporary, path);
  } finally { await unlink(temporary).catch(error => { if (error.code !== 'ENOENT') throw error; }); }
  return value;
}
