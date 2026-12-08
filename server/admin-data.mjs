import { readRegistryApprovals } from './registry-approvals.mjs';
import { constants } from 'node:fs';
import { copyFile, mkdir, readdir, readFile, stat, unlink } from 'node:fs/promises';
import { join } from 'node:path';
import { drinks } from './validation.mjs';

export async function readResponses(directory) {
  const path = join(directory, 'rsvps.jsonl');
  let content;
  try {
    if ((await stat(path)).size > 16 * 1024 * 1024) throw new Error('Response storage exceeds export limit');
    content = await readFile(path, 'utf8');
  } catch (error) { if (error.code === 'ENOENT') return []; throw error; }
  const approvals = await readRegistryApprovals(directory);
  return content.split('\n').filter(line => line.trim()).map((line, index) => {
    const row = JSON.parse(line);
    if (typeof row.id !== 'string' || typeof row.name !== 'string' || !['yes', 'no'].includes(row.attendance) || !Array.isArray(row.drinks) || !Number.isFinite(Date.parse(row.submittedAt))) throw new Error('Invalid response at line ' + (index + 1));
    return { id: row.id, registryApproved: approvals.get(row.id)?.approved === true, registryApprovedAt: approvals.get(row.id)?.updatedAt || null, name: row.name, attendance: row.attendance, registryAttendance: typeof row.registryAttendance === 'boolean' ? row.attendance === 'yes' && row.registryAttendance : null, drinks: row.drinks.filter(value => drinks.includes(value)), comment: typeof row.comment === 'string' ? row.comment : '', submittedAt: row.submittedAt };
  });
}

export function prepareReport(allRows, mode = 'latest') {
  const groups = new Map();
  for (const row of allRows) {
    const key = row.name.normalize('NFKC').trim().replace(/\s+/gu, ' ').toLocaleLowerCase('ru');
    const group = groups.get(key) || { latest: row, count: 0 };
    group.count++;
    if (Date.parse(row.submittedAt) >= Date.parse(group.latest.submittedAt)) group.latest = row;
    groups.set(key, group);
  }
  const latest = [...groups.values()].map(group => ({ ...group.latest, responseCount: group.count }));
  const rows = (mode === 'all' ? allRows.map(row => ({ ...row, responseCount: 1 })) : latest).sort((a, b) => Date.parse(b.submittedAt) - Date.parse(a.submittedAt));
  const attending = rows.filter(row => row.attendance === 'yes');
  const drinkStats = drinks.map(name => ({ name, count: attending.filter(row => row.drinks.includes(name)).length }));
  return {
    mode, rows,
    stats: { total: rows.length, attending: attending.length, registryAttending: attending.filter(row => row.registryAttendance === true).length, registryApproved: attending.filter(row => row.registryApproved === true).length, declined: rows.length - attending.length, unspecified: attending.filter(row => row.drinks.length === 0).length, nondrinkers: drinkStats.find(row => row.name === 'Не пью алкоголь').count, drinks: drinkStats },
    totalResponses: allRows.length, repeatedResponses: allRows.length - latest.length,
  };
}

export async function backupResponses(directory) {
  const source = join(directory, 'rsvps.jsonl');
  try { await stat(source); } catch (error) { if (error.code === 'ENOENT') return null; throw error; }
  const folder = join(directory, 'backups');
  await mkdir(folder, { recursive: true, mode: 0o700 });
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Moscow' }).format(new Date());
  const destination = join(folder, `responses-${today}.jsonl`);
  // One immutable snapshot per day, in addition to the live append-only source.
  try { await copyFile(source, destination, constants.COPYFILE_EXCL); }
  catch (error) { if (error.code !== 'EEXIST') throw error; }
  const files = (await readdir(folder)).filter(name => /^responses-\d{4}-\d{2}-\d{2}\.jsonl$/.test(name)).sort();
  for (const name of files.slice(0, Math.max(0, files.length - 30))) await unlink(join(folder, name));
  return (await stat(destination)).mtime.toISOString();
}

export async function backupStatus(directory) {
  try {
    const folder = join(directory, 'backups');
    const files = (await readdir(folder)).filter(name => /^responses-\d{4}-\d{2}-\d{2}\.jsonl$/.test(name)).sort();
    return files.length ? { count: files.length, createdAt: (await stat(join(folder, files.at(-1)))).mtime.toISOString() } : null;
  } catch (error) { if (error.code === 'ENOENT') return null; throw error; }
}
