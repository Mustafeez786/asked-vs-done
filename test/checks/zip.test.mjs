import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import zip from "../../checks/zip.js";

const box = () => mkdtempSync(join(tmpdir(), "avd-zip-"));
const write = (root, name, buf) => {
  const path = join(root, name);
  mkdirSync(join(path, ".."), { recursive: true });
  writeFileSync(path, buf);
  return path;
};

// Build a minimal valid uncompressed (method 0) ZIP archive in memory.
const makeZip = (entries) => {
  const localParts = [];
  const cdParts = [];
  let offset = 0;

  for (const { name, data = "" } of entries) {
    const nameBuf = Buffer.from(name, "utf8");
    const dataBuf = Buffer.isBuffer(data) ? data : Buffer.from(data, "utf8");

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0); // local file header signature
    local.writeUInt16LE(20, 4); // version needed
    local.writeUInt32LE(dataBuf.length, 18); // compressed size
    local.writeUInt32LE(dataBuf.length, 22); // uncompressed size
    local.writeUInt16LE(nameBuf.length, 26); // file name length
    localParts.push(local, nameBuf, dataBuf);

    const cd = Buffer.alloc(46);
    cd.writeUInt32LE(0x02014b50, 0); // central directory signature
    cd.writeUInt16LE(20, 4); // version made by
    cd.writeUInt16LE(20, 6); // version needed
    cd.writeUInt32LE(dataBuf.length, 20); // compressed size
    cd.writeUInt32LE(dataBuf.length, 24); // uncompressed size
    cd.writeUInt16LE(nameBuf.length, 28); // file name length
    cd.writeUInt32LE(offset, 42); // relative offset of local header
    cdParts.push(cd, nameBuf);

    offset += local.length + nameBuf.length + dataBuf.length;
  }

  const cdBuf = Buffer.concat(cdParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0); // EOCD signature
  eocd.writeUInt16LE(entries.length, 8); // entries on this disk
  eocd.writeUInt16LE(entries.length, 10); // total entries
  eocd.writeUInt32LE(cdBuf.length, 12); // central directory size
  eocd.writeUInt32LE(offset, 16); // central directory offset

  return Buffer.concat([...localParts, cdBuf, eocd]);
};

const look = (root, check) => zip.look(check, { root });

test("zip: valid archive with expected file and enough entries passes", () => {
  const root = box();
  const buf = makeZip([
    { name: "assets/", data: "" },
    { name: "index.html", data: "<h1>Hi</h1>" },
    { name: "assets/app.js", data: "console.log(1)" },
    { name: "assets/style.css", data: "body{}" },
    { name: "README.md", data: "hello" },
    { name: "LICENSE", data: "MIT" },
  ]);
  write(root, "release.zip", buf);
  const r = look(root, { at: "release.zip", has: "index.html", min: "5" });
  assert.equal(r.ok, true);
  assert.match(r.saw, /5 files/);
  assert.match(r.saw, /index.html/);
});

test("zip: non-zip file is rejected", () => {
  const root = box();
  write(root, "release.zip", Buffer.from("not a zip archive at all"));
  const r = look(root, { at: "release.zip" });
  assert.equal(r.ok, false);
  assert.match(r.saw, /not a valid zip|cut off/);
});

test("zip: cut-off archive is rejected", () => {
  const root = box();
  const full = makeZip([
    { name: "index.html", data: "<h1>Hello world</h1>" },
    { name: "app.js", data: "export const x = 1;" },
  ]);
  write(root, "release.zip", full.subarray(0, full.length - 10));
  const r = look(root, { at: "release.zip", has: "index.html" });
  assert.equal(r.ok, false);
  assert.match(r.saw, /not a valid zip|cut off/);
});

test("zip: missing required name fails and reports file count", () => {
  const root = box();
  write(root, "release.zip", makeZip([
    { name: "app.js", data: "1" },
    { name: "style.css", data: "2" },
  ]));
  const r = look(root, { at: "release.zip", has: "index.html" });
  assert.equal(r.ok, false);
  assert.match(r.saw, /index.html/);
  assert.match(r.saw, /2 files/);
});

test("zip: fewer than min files fails and reports file count", () => {
  const root = box();
  write(root, "release.zip", makeZip([
    { name: "index.html", data: "1" },
    { name: "app.js", data: "2" },
  ]));
  const r = look(root, { at: "release.zip", has: "index.html", min: "5" });
  assert.equal(r.ok, false);
  assert.match(r.saw, /2 files/);
  assert.match(r.saw, /fewer than 5/);
});

test("zip: missing file is said plainly", () => {
  const root = box();
  const r = look(root, { at: "release.zip" });
  assert.equal(r.ok, false);
  assert.match(r.saw, /does not exist/);
});
