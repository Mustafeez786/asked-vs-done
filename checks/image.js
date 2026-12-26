import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

function size(b) {
  if (b.length >= 24 && b[0] === 0x89 && b.toString('ascii', 1, 4) === 'PNG')
    return { kind: 'PNG', width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
  if (b.length >= 30 && b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP' && b.toString('ascii', 12, 16) === 'VP8X')
    return { kind: 'WebP', width: 1 + b.readUIntLE(24, 3), height: 1 + b.readUIntLE(27, 3) };
  if (b.length >= 4 && b[0] === 0xff && b[1] === 0xd8) {
    for (let i = 2; i + 9 < b.length;) {
      if (b[i] !== 0xff) break;
      const marker = b[i + 1], len = b.readUInt16BE(i + 2);
      if (marker === 0xc0 || marker === 0xc2)
        return { kind: 'JPEG', width: b.readUInt16BE(i + 7), height: b.readUInt16BE(i + 5) };
      i += 2 + len;
    }
  }
  if (b.length >= 30 && b.toString('ascii', 12, 16) === 'VP8 ' && b[23] === 0x9d && b[24] === 0x01 && b[25] === 0x2a)
    return { kind: 'WebP', width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff };
  if (b.length >= 25 && b.toString('ascii', 12, 16) === 'VP8L' && b[20] === 0x2f) {
    const bits = b.readUInt32LE(21);
    return { kind: 'WebP', width: 1 + (bits & 0x3fff), height: 1 + ((bits >> 14) & 0x3fff) };
  }
  return null;
}

export default {
  options: ['min'],
  help: ['image:path | min 1200', 'the picture at path opens as PNG/JPEG/WebP and is at least min pixels wide'],

  async look({ at, min }, { root }) {
    let buf;
    try {
      buf = await readFile(join(root, at));
    } catch (e) {
      return { ok: false, saw: `${at} could not be read (${e.code || e.message})` };
    }
    const img = size(buf);
    if (!img) return { ok: false, saw: `${at} does not open as a PNG, JPEG, or WebP picture` };
    const want = min === undefined ? 1 : Number(min);
    if (!Number.isInteger(want) || want < 0)
      return { ok: false, saw: `min "${min}" is not a whole number of pixels` };
    if (img.width < want)
      return { ok: false, saw: `${at} is a ${img.width}x${img.height} ${img.kind}, wanted at least ${want} pixels wide` };
    return { ok: true, saw: `${at} is a ${img.width}x${img.height} ${img.kind}` };
  },
};
