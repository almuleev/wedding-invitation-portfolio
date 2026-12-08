import { deleteResponse, setRegistryApproval } from './response-storage.mjs';
import { createAuth } from './admin-auth.mjs';
import { readResponses, prepareReport, backupStatus } from './admin-data.mjs';
import { createAdminWorkbook } from './admin-xlsx.mjs';
import { HttpError, readJson, sendJson } from './http.mjs';

export function createAdmin(dataDirectory) {
  const auth = createAuth(dataDirectory);
  return async function handleAdmin(req, res, url) {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    try {
      if (['/api/admin/session', '/api/admin/login', '/api/admin/logout'].includes(url.pathname)) return await auth.handle(req, res, url.pathname);
      const registry = url.pathname.match(/^\/api\/admin\/responses\/([A-Za-z0-9_-]{1,128})\/registry$/);
      if (registry && req.method === 'PATCH') {
        await auth.requireMutation(req);
        const input = await readJson(req, 1024);
        if (!input || typeof input.approved !== 'boolean' || Object.keys(input).some(key => key !== 'approved')) throw new HttpError(400, 'Укажите, согласовано ли посещение ЗАГСа.');
        const decision = await setRegistryApproval(dataDirectory, registry[1], input.approved);
        return sendJson(res, 200, { id: registry[1], registryApproved: decision.approved, registryApprovedAt: decision.updatedAt });
      }
      const target = url.pathname.match(/^\/api\/admin\/responses\/([A-Za-z0-9_-]{1,128})$/);
      if (target && req.method === 'DELETE') {
        await auth.requireMutation(req);
        if (!await deleteResponse(dataDirectory, target[1])) throw new HttpError(404, 'Анкета уже удалена или не найдена. Обновите список.');
        return sendJson(res, 200, { ok: true, deletedId: target[1] });
      }
      await auth.requireSession(req);
      if (req.method !== 'GET') throw new HttpError(405, 'Метод не поддерживается.');
      if (!['/api/admin/responses', '/api/admin/export.xlsx'].includes(url.pathname)) throw new HttpError(404, 'Не найдено.');
      const allRows = await readResponses(dataDirectory);
      const mode = url.searchParams.get('mode') === 'all' ? 'all' : 'latest';
      const report = prepareReport(allRows, mode);
      if (url.pathname === '/api/admin/export.xlsx') {
        const workbook = createAdminWorkbook(report, allRows);
        res.writeHead(200, { 'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'Content-Disposition': 'attachment; filename="wedding-guests.xlsx"', 'Content-Length': workbook.length, 'Cache-Control': 'no-store', 'Vary': 'Cookie' });
        return res.end(workbook);
      }
      return sendJson(res, 200, { ...report, backup: await backupStatus(dataDirectory), updatedAt: new Date().toISOString() });
    } catch (error) {
      if (!(error instanceof HttpError)) console.error('Organizer request failed:', error.name);
      return sendJson(res, error.status || 500, { error: error.status ? error.message : 'Не удалось выполнить действие. Повторите попытку.' });
    }
  };
}
