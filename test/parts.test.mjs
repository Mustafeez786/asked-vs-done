// Holds for every file in checks/ and readers/, also for the ones that do not exist yet.
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { count, parseCheck } from "../cli/avd.js";

const HERE = dirname(dirname(fileURLToPath(import.meta.url)));
const files = (dir) => readdirSync(join(HERE, dir)).filter((f) => /^[a-z][\w-]*\.js$/.test(f));
const open = async (dir, f) => (await import(pathToFileURL(join(HERE, dir, f)))).default;
const onlyNode = (dir, f) => {
  for (const [, from] of readFileSync(join(HERE, dir, f), "utf8").matchAll(/(?:from|import)\s*\(?\s*["']([^"']+)["']/g)) {
    assert.match(from, /^(node:|\.\/)/, `${dir}/${f} needs "${from}": only what comes with Node`);
  }
};

for (const f of files("checks")) test(`check ${f}: has the right form`, async () => {
  const c = await open("checks", f);
  assert.equal(typeof c.look, "function");
  assert.equal(c.help?.length, 2, "help: [example, what it means]");
  assert(c.help[0].startsWith(f.slice(0, -3) + ":"), "the example starts with the file's name");
  assert(parseCheck(c.help[0]), "avd understands the example");
  onlyNode("checks", f);
});

for (const f of files("readers")) test(`reader ${f}: has the right form and reads its sample`, async () => {
  const r = await open("readers", f), name = f.slice(0, -3);
  assert(r.name && r.ext, "name and ext");
  assert.equal(typeof r.folder(), "string");
  assert.deepEqual(r.steps("not a history\n{broken"), [], "text it does not know gives no steps and no error");
  const sample = join(HERE, "test/readers", name + r.ext);
  assert(existsSync(sample), `test/readers/${name}${r.ext}: a made-up history with two requests: one that was looked at after the change, one that was not`);
  const n = count(r.steps(readFileSync(sample, "utf8")));
  assert.deepEqual([n.turns, n.handed, n.blind], [2, 2, 1], "2 requests, 2 handed over, 1 without a look");
  onlyNode("readers", f);
});
