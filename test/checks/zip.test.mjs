import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import zip from "../../checks/zip.js";

const box = () => mkdtempSync(join(tmpdir(), "avd-zip-"));

// Build a minimal valid uncompressed (stored) zip archive in memory.
function makeZip(entries) {
  const locals = [];
  const centrals = [];
  let offset = 0;

  for (const [name, data] of entries) {
    const nameBuf = Buffer.from(name, "utf8");
    const dataBuf = Buffer.from(data, "utf8");

    const local = Buffer.alloc(30 + nameBuf.length + dataBuf.length);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt32LE(dataBuf.length, 18);
    local.writeUInt32LE(dataBuf.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    nameBuf.copy(local, 30);
    dataBuf.copy(local, 30 + nameBuf.length);
    locals.push(local);

    const cd = Buffer.alloc(46 + nameBuf.length);
    cd.writeUInt32LE(0x02014b50, 0);
    cd.writeUInt16LE(20, 4);
    cd.writeUInt16LE(20, 6);
    cd.writeUInt32LE(dataBuf.length, 20);
    cd.writeUInt32LE(dataBuf.length, 24);
    cd.writeUInt16LE(nameBuf.length, 28);
    cd.writeUInt32LE(offset, 42);
    nameBuf.copy(cd, 46);
    centrals.push(cd);

    offset += local.length;
  }

  const cdBuf = Buffer.concat(centrals);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(cdBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);

  return Buffer.concat([...locals, cdBuf, eocd]);
}

test("zip: passes when archive is valid, has target file, and meets min", () => {
  const root = box();
  writeFileSync(
    join(root, "release.zip"),
    makeZip([
      ["dist/index.html", "<h1>hi</h1>"],
      ["dist/app.js", "console.log(1)"],
      ["dir/", ""],
    ]),
  );
  const r = zip.look({ at: "release.zip", has: "dist/index.html", min: "2" }, { root });
  assert.equal(r.ok, true);
  assert.match(r.saw, /2 files/);
});

test("zip: fails for an empty archive", () => {
  const root = box();
  writeFileSync(join(root, "empty.zip"), makeZip([]));

  const r = zip.look({ at: "empty.zip" }, { root });
  assert.equal(r.ok, false);
  assert.match(r.saw, /empty \(0 files\)/);
});

test("zip: has is an exact name, not one in any folder", () => {
  const root = box();
  writeFileSync(join(root, "backup.zip"), makeZip([["old/backup/index.html", "<h1>old</h1>"], ["dist/app.js", "1"]]));

  const r = zip.look({ at: "backup.zip", has: "index.html" }, { root });
  assert.equal(r.ok, false);
  assert.match(r.saw, /missing index\.html/);

  const exact = zip.look({ at: "backup.zip", has: "old/backup/index.html" }, { root });
  assert.equal(exact.ok, true);
});

test("zip: fails for missing entry and fewer than min", () => {
  const root = box();
  writeFileSync(join(root, "small.zip"), makeZip([["README.md", "hi"]]));

  const miss = zip.look({ at: "small.zip", has: "index.html" }, { root });
  assert.equal(miss.ok, false);
  assert.match(miss.saw, /1 file, missing index\.html/);

  const tooFew = zip.look({ at: "small.zip", min: "3" }, { root });
  assert.equal(tooFew.ok, false);
  assert.match(tooFew.saw, /1 file, fewer than 3/);
});

test("zip: fails for non-zip or truncated file", () => {
  const root = box();
  writeFileSync(join(root, "fake.zip"), "not a zip at all");
  const fake = zip.look({ at: "fake.zip" }, { root });
  assert.equal(fake.ok, false);
  assert.match(fake.saw, /too small|not a valid zip/);

  const valid = makeZip([["a.txt", "hello world"]]);
  writeFileSync(join(root, "cut.zip"), valid.subarray(0, valid.length - 10));
  const cut = zip.look({ at: "cut.zip" }, { root });
  assert.equal(cut.ok, false);
  assert.match(cut.saw, /not a valid zip|truncated/);
});
