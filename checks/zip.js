import { existsSync, openSync, readSync, closeSync, statSync } from "node:fs";
import { resolve } from "node:path";

const EOCD_SIG = 0x06054b50;
const CD_SIG = 0x02014b50;
const EOCD_MIN = 22;
const MAX_COMMENT = 65535;

function readRange(fd, offset, length) {
  const buf = Buffer.alloc(length);
  const read = readSync(fd, buf, 0, length, offset);
  return read === length ? buf : null;
}

function listZipEntries(filePath, size) {
  if (size < EOCD_MIN) return { error: "too small to be a zip archive" };
  const fd = openSync(filePath, "r");
  try {
    const tailLen = Math.min(size, EOCD_MIN + MAX_COMMENT);
    const tailStart = size - tailLen;
    const tail = readRange(fd, tailStart, tailLen);
    if (!tail) return { error: "could not read end of archive" };

    let eocdOffset = -1;
    for (let i = tailLen - EOCD_MIN; i >= 0; i--) {
      if (tail.readUInt32LE(i) !== EOCD_SIG) continue;
      const commentLen = tail.readUInt16LE(i + 20);
      if (i + EOCD_MIN + commentLen === tailLen) {
        eocdOffset = i;
        break;
      }
    }
    if (eocdOffset < 0) return { error: "not a valid zip archive (missing central directory)" };

    const eocdFilePos = tailStart + eocdOffset;
    const totalEntries = tail.readUInt16LE(eocdOffset + 10);
    const cdSize = tail.readUInt32LE(eocdOffset + 12);
    const cdOffset = tail.readUInt32LE(eocdOffset + 16);

    if (cdOffset + cdSize > eocdFilePos) {
      return { error: "zip archive is truncated (central directory out of bounds)" };
    }

    const cd = cdSize > 0 ? readRange(fd, cdOffset, cdSize) : Buffer.alloc(0);
    if (!cd) return { error: "zip archive is truncated (could not read central directory)" };

    const names = [];
    let pos = 0;
    for (let i = 0; i < totalEntries; i++) {
      if (pos + 46 > cd.length || cd.readUInt32LE(pos) !== CD_SIG) {
        return { error: "zip central directory is corrupted or truncated" };
      }
      const nameLen = cd.readUInt16LE(pos + 28);
      const extraLen = cd.readUInt16LE(pos + 30);
      const commentLen = cd.readUInt16LE(pos + 32);
      const end = pos + 46 + nameLen + extraLen + commentLen;
      if (end > cd.length) {
        return { error: "zip central directory entry is truncated" };
      }
      names.push(cd.toString("utf8", pos + 46, pos + 46 + nameLen));
      pos = end;
    }

    return { names };
  } finally {
    closeSync(fd);
  }
}

export default {
  options: ["has", "min"],
  help: ["zip:release.zip | has index.html | min 5", "a zip archive that is intact and has the expected files"],
  look({ at, has, min }, { root }) {
    const filePath = resolve(root, at);
    if (!existsSync(filePath)) return { ok: false, saw: `${at} does not exist` };
    const st = statSync(filePath);
    if (!st.isFile()) return { ok: false, saw: `${at} is a folder, expected a zip file` };

    const result = listZipEntries(filePath, st.size);
    if (result.error) return { ok: false, saw: `${at}: ${result.error}` };

    const { names } = result;
    const files = names.filter((n) => !n.endsWith("/"));
    const countLabel = `${files.length} file${files.length === 1 ? "" : "s"}`;

    if (!files.length) return { ok: false, saw: `${at} is empty (0 files)` };

    if (has && !files.includes(has)) {
      return { ok: false, saw: `${at} has ${countLabel}, missing ${has}` };
    }
    if (min !== undefined && files.length < Number(min)) {
      return { ok: false, saw: `${at} has ${countLabel}, fewer than ${min}` };
    }

    return { ok: true, saw: `${at}, ${countLabel}` };
  },
};
