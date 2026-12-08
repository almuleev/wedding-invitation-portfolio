import { writeRegistryApproval } from './registry-approvals.mjs';
import { HttpError } from './http.mjs';
import { copyFile, mkdir, open, readFile, rename, unlink } from 'node:fs/promises';
import { constants } from 'node:fs';
import { join, resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
import { readResponses } from './admin-data.mjs';

// A single writer queue covers both guest appends and organizer deletions.
const writers = new Map();
export async function withResponsesLock(directory, action) {
  const key = resolve(directory);
  const previous = writers.get(key) || Promise.resolve();
  const pending = previous.catch(() => {}).then(action);
  writers.set(key, pending);
  try { return await pending; }
  finally { if (writers.get(key) === pending) writers.delete(key); }
}

export function deleteResponse(directory, id) {
  return withResponsesLock(directory, async () => {
    // Validate the entire source before changing it; preserve original JSON fields.
    const rows = await readResponses(directory);
    if (!rows.some(row => row.id === id)) return false;
    if (rows.filter(row => row.id === id).length !== 1) throw new Error('Duplicate response ID');
    const path = join(directory, 'rsvps.jsonl');
    const content = await readFile(path, 'utf8');
    const kept = content.split('\n').filter(line => line.trim() && JSON.parse(line).id !== id);
    const snapshots = join(directory, 'backups', 'before-deletion');
    await mkdir(snapshots, { recursive: true, mode: 0o700 });
    await copyFile(path, join(snapshots, `${Date.now()}-${randomUUID()}.jsonl`), constants.COPYFILE_EXCL);
    const temporary = join(directory, `.rsvps-${randomUUID()}.tmp`);
    try {
      const file = await open(temporary, 'wx', 0o600);
      try { await file.writeFile(kept.length ? kept.join('\n') + '\n' : '', 'utf8'); await file.sync(); }
      finally { await file.close(); }
      await rename(temporary, path);
    } finally { await unlink(temporary).catch(error => { if (error.code !== 'ENOENT') throw error; }); }
    return true;
  });
}

export function setRegistryApproval(directory, id, approved) {
  return withResponsesLock(directory, async () => {
    const rows = await readResponses(directory);
    const row = rows.find(item => item.id === id);
    if (!row) throw new HttpError(404, 'Анкета не найдена. Обновите список.');
    if (rows.filter(item => item.id === id).length !== 1) throw new Error('Duplicate response ID');
    if (approved && row.attendance !== 'yes') throw new HttpError(409, 'Гость сообщил, что не сможет прийти.');
    return writeRegistryApproval(directory, id, approved);
  });
}
