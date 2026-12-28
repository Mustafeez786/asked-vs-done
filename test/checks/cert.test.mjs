import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'node:tls';
import check from '../../checks/cert.js';

function makeCert(days) {
  const dir = mkdtempSync(join(tmpdir(), 'avd-cert-'));
  const keyPath = join(dir, 'key.pem');
  const certPath = join(dir, 'cert.pem');
  execFileSync('openssl', [
    'req', '-x509', '-newkey', 'rsa:2048', '-nodes',
    '-keyout', keyPath, '-out', certPath,
    '-days', String(days), '-subj', '/CN=127.0.0.1',
  ], { stdio: 'ignore' });
  const pair = { key: readFileSync(keyPath), cert: readFileSync(certPath) };
  rmSync(dir, { recursive: true, force: true });
  return pair;
}

async function withTlsServer(days, fn) {
  const { key, cert } = makeCert(days);
  const server = createServer({ key, cert }, socket => socket.end());
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  try {
    await fn(`127.0.0.1:${port}`);
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
}

test('cert check passes when enough days remain and fails when expiring soon', async () => {
  await withTlsServer(30, async target => {
    const res = await check.look({ at: target, min: '14' });
    assert.equal(res.ok, true, res.saw);
    assert.match(res.saw, /\d{4}-\d{2}-\d{2}/);
  });

  await withTlsServer(5, async target => {
    const res = await check.look({ at: target, min: '14' });
    assert.equal(res.ok, false, res.saw);
    assert.ok(!res.blind);
    assert.match(res.saw, /\d{4}-\d{2}-\d{2}/);
  });
});

test('cert check returns blind when server cannot be reached', async () => {
  const res = await check.look({ at: '127.0.0.1:1', min: '14' });
  assert.equal(res.ok, false);
  assert.equal(res.blind, true);
});
