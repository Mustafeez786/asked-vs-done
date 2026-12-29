import test from "node:test";
import assert from "node:assert/strict";
import { toClose, clean } from "../tab-closer/rules.js";

const now = 10 ** 9, ago = (m) => now - m * 60_000, s = clean({ keepOne: ["shop.example"], never: ["radio.example"] }, { minutes: 30, spareMinutes: 15 });
const tab = (id, url, idle, more) => ({ id, url, born: ago(idle), lastUsed: ago(idle), ...more });
const ids = (tabs, set = s) => toClose(tabs, set, now).map((x) => x.id);

test("tab-closer: a tab nobody used goes, a used one stays", () => {
  assert.deepEqual(ids([tab(1, "https://a.example/", 7 * 24 * 60), tab(2, "https://b.example/", 5)]), [1]);
});
test("tab-closer: of a keep-one site the newest stays for good, the others go", () => {
  assert.deepEqual(ids([tab(1, "https://shop.example/x", 9000), tab(2, "https://shop.example/y", 400), tab(3, "https://shop.example/z", 300)]), [1, 2]);
});
test("tab-closer: the same page twice, the older one goes sooner", () => {
  assert.deepEqual(ids([tab(1, "https://a.example/p", 20), tab(2, "https://a.example/p", 1), tab(3, "https://a.example/q", 20)]), [1]);
});
test("tab-closer: two tabs at work on a keep-one site both stay", () => {
  assert.deepEqual(ids([tab(1, "https://shop.example/x", 3), tab(2, "https://shop.example/y", 1)]), []);
});
test("tab-closer: pinned, playing, loading, watched and never-close tabs stay", () => {
  assert.deepEqual(ids([tab(1, "https://a.example/", 999, { pinned: true }), tab(2, "https://b.example/", 999, { audible: true }), tab(3, "https://c.example/", 999, { loading: true }), tab(4, "https://d.example/", 999, { watched: true }), tab(5, "https://radio.example/", 999)]), []);
});
test("tab-closer: with a limit of 24 hours everything goes after a day, but not while it is used", () => {
  const day = { ...s, maxHours: 24 }, old = 25 * 60;
  assert.deepEqual(ids([tab(1, "https://shop.example/x", old), tab(2, "https://a.example/", old, { pinned: true }), tab(3, "https://b.example/", 2, { born: ago(old) }), tab(4, "https://c.example/", old, { watched: true }), tab(5, "https://radio.example/", old)], day), [1, 2]);
  assert.deepEqual(ids([tab(1, "https://shop.example/x", 23 * 60)], day), []);
});
test("tab-closer: a site name in the path of another site does not count", () => {
  assert.deepEqual(ids([tab(1, "https://a.example/?from=shop.example", 999)]), [1]);
});
test("tab-closer: broken settings fall back to safe numbers", () => {
  const c = clean({ minutes: "", spareMinutes: -4, keepOne: "x" }, { minutes: 30 });
  assert.deepEqual([c.minutes, c.spareMinutes, c.keepOne], [30, 15, []]);
});
