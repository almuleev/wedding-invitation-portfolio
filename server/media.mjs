// Safari requests audio byte ranges before allowing playback and seeking.
export function serveAudio(req, res, body, type) {
  const headers = { 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Cache-Control': 'public, max-age=3600' };
  let start = 0;
  let end = body.length - 1;
  const range = req.method === 'GET' ? req.headers.range : undefined;
  if (range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range);
    let valid = !!match && !!(match[1] || match[2]);
    if (valid) {
      if (match[1]) {
        start = Number(match[1]);
        end = match[2] ? Number(match[2]) : end;
        valid = Number.isSafeInteger(start) && Number.isSafeInteger(end) && start <= end && start < body.length;
        end = Math.min(end, body.length - 1);
      } else {
        const suffix = Number(match[2]);
        valid = Number.isSafeInteger(suffix) && suffix > 0;
        start = Math.max(0, body.length - suffix);
      }
    }
    if (!valid) {
      res.writeHead(416, { ...headers, 'Content-Range': `bytes */${body.length}`, 'Content-Length': 0 });
      return res.end();
    }
    res.writeHead(206, { ...headers, 'Content-Range': `bytes ${start}-${end}/${body.length}`, 'Content-Length': end - start + 1 });
    return res.end(body.subarray(start, end + 1));
  }
  res.writeHead(200, { ...headers, 'Content-Length': body.length });
  res.end(req.method === 'HEAD' ? undefined : body);
}
