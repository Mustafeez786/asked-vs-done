import { existsSync, readFileSync, statSync } from "node:fs";
import { resolve } from "node:path";

const EOCD_SIG = 0x06054b50;
const CD_SIG = 0x02014b50;
const LOCAL_SIG = 0x04034b50;

// Parse the central directory at the end of a ZIP buffer and return file names.
// Returns null if the buffer is not a valid ZIP archive or is cut off.
const readZipFiles = (buf) => {
  if (buf.length < 22) return null;

  // EOCD record is at least 22 bytes and may have up to 65535 bytes of comment.
  const minOffset = Math.max(0, buf.length - 22 - 65535);
  let eocdOffset = -1;
  for (let i = buf.length - 22; i >= minOffset; i--) {
    if (buf.readUInt32LE(i) === EOCD_SIG) {
      const commentLen = buf.readUInt16LE(i + 20);
      if (i + 22 + commentLen === buf.length) {
        eocdOffset = i;
        break;
      }
    }
  }
  if (eocdOffset === -1) return null;

  const totalEntries = buf.readUInt16LE(eocdOffset + 10);
  const cdSize = buf.readUInt32LE(eocdOffset + 12);
  const cdOffset = buf.readUInt32LE(eocdOffset + 16);

  if (cdOffset + cdSize > eocdOffset) return null;

  const files = [];
  let pos = cdOffset;
  for (let i = 0; i < totalEntries; i++) {
    if (pos + 46 > cdOffset + cdSize) return null;
    if (buf.readUInt32LE(pos) !== CD_SIG) return null;

    const compressedSize = buf.readUInt32LE(pos + 20);
    const nameLen = buf.readUInt16LE(pos + 28);
    const extraLen = buf.readUInt16LE(pos + 30);
    const commentLen = buf.readUInt16LE(pos + 32);
    const localOffset = buf.readUInt32LE(pos + 42);

    const headerEnd = pos + 46 + nameLen + extraLen + commentLen;
    if (headerEnd > cdOffset + cdSize) return null;

    // Verify the local file header and payload fit before the central directory.
    if (localOffset + 30 > cdOffset) return null;
    if (buf.readUInt32LE(localOffset) !== LOCAL_SIG) return null;
    const localNameLen = buf.readUInt16LE(localOffset + 26);
    const localExtraLen = buf.readUInt16LE(localOffset + 28);
    if (localOffset + 30 + localNameLen + localExtraLen + compressedSize > cdOffset) return null;

    const name = buf.subarray(pos + 46, pos + 46 + nameLen).toString("utf8");
    if (!name.endsWith("/")) files.push(name);
    pos = headerEnd;
  }

  return files;
};

const countLabel = (n) => `${n} ${n === 1 ? "file" : "files"}`;

export default {
  options: ["has", "min"],
  help: [
    "zip:release.zip | has index.html | min 5",
    "a zip archive that opens, contains the file, and has at least that many files",
  ],
  look({ at, has, min }, { root }) {
    const path = resolve(root, at);
    if (!existsSync(path)) return { ok: false, saw: `${at} does not exist` };

    const st = statSync(path);
    if (!st.isFile()) return { ok: false, saw: `${at} is a folder` };
    if (!st.size) return { ok: false, saw: `${at} is empty` };

    let buf;
    try {
      buf = readFileSync(path);
    } catch (e) {
      return { ok: false, saw: `could not read ${at} (${e.code || e.name})` };
    }

    const files = readZipFiles(buf);
    if (files === null) {
      return { ok: false, saw: `${at} is not a valid zip archive (or is cut off)` };
    }

    if (files.length === 0) {
      return { ok: false, saw: `${at} is empty (0 files)` };
    }

    if (has && !files.includes(has)) {
      return { ok: false, saw: `"${has}" is not in ${at} (${countLabel(files.length)})` };
    }

    if (min !== undefined && min !== "") {
      const need = Number(min);
      if (files.length < need) {
        return {
          ok: false,
          saw: `${at} has ${countLabel(files.length)}, fewer than ${need}`,
        };
      }
    }

    return {
      ok: true,
      saw: has
        ? `${at} opens, "${has}" is there, ${countLabel(files.length)}`
        : `${at} opens, ${countLabel(files.length)}`,
    };
  },
};
