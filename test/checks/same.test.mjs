import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import same from "../../checks/same.js";

const box = () => mkdtempSync(join(tmpdir(), "avd-same-"));
const write = (root, name, value) => {
  const path = join(root, name);
  mkdirSync(join(path, ".."), { recursive: true });
  writeFileSync(path, value);
};
const look = (root, check) => same.look(check, { root });

test("same: an identical copy passes", () => {
  const root = box();
  write(root, "data.db", "rows");
  write(root, "backup/data.db", "rows");
  const r = look(root, { at: "data.db", as: "backup/data.db" });
  assert.equal(r.ok, true);
  assert.match(r.saw, /same as data\.db, 4 bytes/);
});

test("same: a shorter copy says how the sizes differ", () => {
  const root = box();
  write(root, "data.db", "all the rows");
  write(root, "backup/data.db", "half");
  const r = look(root, { at: "data.db", as: "backup/data.db" });
  assert.equal(r.ok, false);
  assert.match(r.saw, /backup\/data\.db is 4 bytes, data\.db is 12 bytes/);
});

test("same: same size but different contents is red", () => {
  const root = box();
  write(root, "data.db", "abcd");
  write(root, "backup/data.db", "wxyz");
  const r = look(root, { at: "data.db", as: "backup/data.db" });
  assert.equal(r.ok, false);
  assert.match(r.saw, /contents differ/);
});

test("same: a missing copy is named", () => {
  const root = box();
  write(root, "data.db", "rows");
  const r = look(root, { at: "data.db", as: "backup/data.db" });
  assert.equal(r.ok, false);
  assert.match(r.saw, /backup\/data\.db does not exist/);
});

test("same: a missing original is named", () => {
  const root = box();
  write(root, "backup/data.db", "rows");
  const r = look(root, { at: "data.db", as: "backup/data.db" });
  assert.equal(r.ok, false);
  assert.match(r.saw, /data\.db does not exist/);
});

test("same: without as it says what to write", () => {
  const root = box();
  write(root, "data.db", "rows");
  const r = look(root, { at: "data.db" });
  assert.equal(r.ok, false);
  assert.match(r.saw, /same:<original> \| as <copy>/);
});
