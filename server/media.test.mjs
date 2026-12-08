import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { once } from 'node:events';
import { serveAudio } from './media.mjs';

test('audio supports full playback, Safari range probes, seeking and invalid ranges', async t => {
  const body = Buffer.from('0123456789abcdef');
  const server = http.createServer((req, res) => serveAudio(req, res, body, 'audio/mpeg'));
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(resolve => server.close(resolve)));
  const url = `http://127.0.0.1:${server.address().port}/track.mp3`;
  const full = await fetch(url);
  assert.equal(full.status, 200);
  assert.equal(full.headers.get('content-type'), 'audio/mpeg');
  assert.equal(full.headers.get('accept-ranges'), 'bytes');
  assert.equal(await full.text(), body.toString());
  const head = await fetch(url, { method: 'HEAD' });
  assert.equal(head.headers.get('content-length'), '16');
  assert.equal(await head.text(), '');
  for (const [range, expected, contentRange] of [
    ['bytes=0-1', '01', 'bytes 0-1/16'],
    ['bytes=10-', 'abcdef', 'bytes 10-15/16'],
    ['bytes=-3', 'def', 'bytes 13-15/16'],
    ['bytes=14-999', 'ef', 'bytes 14-15/16'],
  ]) {
    const response = await fetch(url, { headers: { Range: range } });
    assert.equal(response.status, 206);
    assert.equal(response.headers.get('content-range'), contentRange);
    assert.equal(await response.text(), expected);
  }
  for (const range of ['bytes=16-', 'bytes=9-3', 'bytes=-0', 'bytes=-', 'bytes=99999999999999999999-', 'bytes=0-1,4-5']) {
    const response = await fetch(url, { headers: { Range: range } });
    assert.equal(response.status, 416);
    assert.equal(response.headers.get('content-range'), 'bytes */16');
    assert.equal(await response.text(), '');
  }
});
