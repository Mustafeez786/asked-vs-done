import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import check from '../../checks/image.js';

async function rootWith(name, bytes) {
  const root = await mkdtemp(join(tmpdir(), 'img-'));
  await writeFile(join(root, name), bytes);
  return root;
}
const look = (root, at, min) => check.look({ at, min }, { root });
function png(w, h) {
  const b = Buffer.alloc(24);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(b);
  b.write('IHDR', 12, 'ascii'); b.writeUInt32BE(w, 16); b.writeUInt32BE(h, 20);
  return b;
}
function webp(chunk, w, h) {
  const b = Buffer.alloc(30);
  b.write('RIFF', 0, 'ascii'); b.write('WEBP', 8, 'ascii'); b.write(chunk, 12, 'ascii');
  if (chunk === 'VP8X') { b.writeUIntLE(w - 1, 24, 3); b.writeUIntLE(h - 1, 27, 3); }
  if (chunk === 'VP8 ') { b[23] = 0x9d; b[24] = 0x01; b[25] = 0x2a; b.writeUInt16LE(w, 26); b.writeUInt16LE(h, 28); }
  if (chunk === 'VP8L') { b[20] = 0x2f; b.writeUInt32LE((w - 1) | ((h - 1) << 14), 21); }
  return b;
}

test('png wide enough / too narrow', async () => {
  const root = await rootWith('a.png', png(1600, 900));
  assert.equal((await look(root, 'a.png', 1200)).ok, true);
  assert.equal((await look(root, 'a.png', 2000)).ok, false);
});

test('webp VP8X, VP8 and VP8L headers', async () => {
  for (const chunk of ['VP8X', 'VP8 ', 'VP8L']) {
    const root = await rootWith('a.webp', webp(chunk, 1280, 720));
    assert.equal((await look(root, 'a.webp', 1200)).ok, true, chunk);
    assert.equal((await look(root, 'a.webp', 1300)).ok, false, chunk);
  }
});

test('not an image fails', async () => {
  const root = await rootWith('a.png', Buffer.from('hello world, not a png'));
  assert.equal((await look(root, 'a.png', 1)).ok, false);
});
