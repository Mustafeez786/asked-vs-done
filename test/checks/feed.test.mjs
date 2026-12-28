import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import check from '../../checks/feed.js';

const span = text => {
  const m = /^(\d+)([mhd])$/.exec(text);
  const unit = { m: 60e3, h: 3600e3, d: 86400e3 }[m[2]];
  return Number(m[1]) * unit;
};

async function withServer(body, fn) {
  const server = createServer((req, res) => {
    res.writeHead(200, { 'content-type': 'application/xml' });
    res.end(body);
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  try {
    await fn(`http://127.0.0.1:${port}/feed.xml`);
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
}

test('RSS feed passes when newest item is fresh and fails when stale', async () => {
  const recent = new Date(Date.now() - 2 * 86400e3).toUTCString();
  const old = new Date(Date.now() - 30 * 86400e3).toUTCString();
  const rss = `<?xml version="1.0"?><rss version="2.0"><channel>
    <item><title>Old</title><pubDate>${old}</pubDate></item>
    <item><title>New</title><pubDate>${recent}</pubDate></item>
  </channel></rss>`;
  await withServer(rss, async url => {
    const okRes = await check.look({ at: url, newer: '7d' }, { span });
    assert.equal(okRes.ok, true, okRes.saw);
    const staleRes = await check.look({ at: url, newer: '1d' }, { span });
    assert.equal(staleRes.ok, false, staleRes.saw);
    assert.ok(!staleRes.blind);
  });
});

test('Atom feed parses entry updated and published dates', async () => {
  const recent = new Date(Date.now() - 12 * 3600e3).toISOString();
  const old = new Date(Date.now() - 20 * 86400e3).toISOString();
  const atom = `<?xml version="1.0"?><feed xmlns="http://www.w3.org/2005/Atom">
    <entry><title>Old</title><published>${old}</published></entry>
    <entry><title>Fresh</title><updated>${recent}</updated></entry>
  </feed>`;
  await withServer(atom, async url => {
    assert.equal((await check.look({ at: url, newer: '2d' }, { span })).ok, true);
    assert.equal((await check.look({ at: url, newer: '1h' }, { span })).ok, false);
  });
});

test('feed without valid dates fails and unreachable server is blind', async () => {
  await withServer('<rss><channel><item><title>No date</title></item></channel></rss>', async url => {
    const res = await check.look({ at: url, newer: '7d' }, { span });
    assert.equal(res.ok, false);
    assert.ok(!res.blind);
  });

  const blind = await check.look({ at: 'http://127.0.0.1:1/feed.xml', newer: '7d' }, { span });
  assert.equal(blind.ok, false);
  assert.equal(blind.blind, true);
});

test('empty feed does not count a fresh channel date', async () => {
  const recent = new Date().toUTCString();
  await withServer(`<rss><channel><pubDate>${recent}</pubDate></channel></rss>`, async url => {
    const res = await check.look({ at: url, newer: '7d' }, { span });
    assert.equal(res.ok, false, res.saw);
    assert.ok(!res.blind);
  });
});

test('Atom prefers publication date over edit date', async () => {
  const old = new Date(Date.now() - 20 * 86400e3).toISOString();
  const recent = new Date().toISOString();
  await withServer(`<feed><entry><updated>${recent}</updated><published>${old}</published></entry></feed>`, async url => {
    const res = await check.look({ at: url, newer: '7d' }, { span });
    assert.equal(res.ok, false, res.saw);
  });
});

test('far-future dates are not evidence of a new publication', async () => {
  const future = new Date(Date.now() + 10 * 86400e3).toISOString();
  await withServer(`<feed><entry><published>${future}</published></entry></feed>`, async url => {
    const res = await check.look({ at: url, newer: '7d' }, { span });
    assert.equal(res.ok, false, res.saw);
    assert.ok(!res.blind);
  });
});
