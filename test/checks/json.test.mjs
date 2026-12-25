import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import json from "../../checks/json.js";

const box = () => mkdtempSync(join(tmpdir(), "avd-json-"));
const write = (root, name, value) => {
  const path = join(root, name);
  mkdirSync(join(path, ".."), { recursive: true });
  writeFileSync(path, typeof value === "string" ? value : JSON.stringify(value));
  return path;
};
const look = (root, check) => json.look(check, { root });

test("json: a list with the field and enough items is there", () => {
  const root = box();
  write(root, "data/prices.json", { items: Array.from({ length: 12 }, (_, i) => ({ price: i + 1 })) });
  const r = look(root, { at: "data/prices.json", has: "items.0.price", min: "10" });
  assert.equal(r.ok, true);
  assert.match(r.saw, /12 items/);
});

test("json: broken JSON says so", () => {
  const root = box();
  write(root, "data/prices.json", '{"items": [1, 2,');
  const r = look(root, { at: "data/prices.json" });
  assert.equal(r.ok, false);
  assert.match(r.saw, /not valid JSON/);
});

test("json: a missing field says which field", () => {
  const root = box();
  write(root, "data/prices.json", { items: [{ amount: 3 }] });
  const r = look(root, { at: "data/prices.json", has: "items.0.price" });
  assert.equal(r.ok, false);
  assert.match(r.saw, /items\.0\.price/);
  assert.match(r.saw, /is not in it/);
});

test("json: a list shorter than min is not done", () => {
  const root = box();
  write(root, "data/prices.json", { items: [{ price: 1 }, { price: 2 }] });
  const r = look(root, { at: "data/prices.json", has: "items.0.price", min: "10" });
  assert.equal(r.ok, false);
  assert.match(r.saw, /2 items, fewer than 10/);
});

test("json: a missing file is said plainly", () => {
  const root = box();
  const r = look(root, { at: "data/prices.json" });
  assert.equal(r.ok, false);
  assert.match(r.saw, /does not exist/);
});


test("json: min does not count the letters of a string", () => {
  const root = box();
  write(root, "data/prices.json", { items: "abcdefghij" });
  const r = look(root, { at: "data/prices.json", has: "items", min: "10" });
  assert.equal(r.ok, false);
  assert.match(r.saw, /no list/);
});
