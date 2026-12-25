import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { phrases, receipt, page } from "../cli/receipt.js";
import { says, edits, user } from "../readers/_steps.js";

const AVD = join(dirname(dirname(fileURLToPath(import.meta.url))), "cli", "avd.js");
const sum = (more) => ({ handed: 10, blind: 4, told: 1, again: 0, said: [], from: "2026-12-01", to: "2026-12-26", ...more });

test("receipt: phrases are counted once per message, not in code and not from the user", () => {
  assert.deepEqual(phrases([says("You're absolutely right! You\u2019re right."), says("Perfect! All 40 tests pass. It should work now."), says("```\nperfect!\n```"), user("perfect! you're right")]), [1, 1, 1, 0, 1]);
  assert.deepEqual(phrases([says("that is not perfect for us, and you're writing tests")]), [0, 0, 0, 0, 0]);
});
test("receipt: a message copied into a second file counts once", () => {
  const seen = new Set(), m = { ...says("Perfect!"), uuid: "a" };
  assert.equal(phrases([m], seen)[1] + phrases([m], seen)[1], 1);
});
test("receipt: the parts add up, every line fits, empty lines of numbers are left out", () => {
  const l = receipt(sum({ said: [12345, 0, 0, 0, 1] }), ["Claude Code", "Codex"]), num = (t) => Number(l.find((x) => x.includes(t)).split(" ").pop());
  assert.equal(num("handed over"), num("it looked at the result") + num("had not looked") + num("NEVER LOOKED"));
  assert(l.every((x) => x.length <= 38), l.find((x) => x.length > 38));
  assert(!l.some((x) => /Perfect|say it again/.test(x)));
  assert(!receipt(sum({ blind: 0 }), []).includes("NO REFUNDS"));
});
test("receipt: the page loads nothing and text cannot become code", () => {
  const h = page(["</script><b>"]);
  assert(!/src=|href=|https?:|fetch\(/.test(h.replace("a.href=c", "")));
  assert.equal(h.match(/<\/script>/g).length, 1);
});
test("receipt: the command writes the page, and nothing when there is no history", () => {
  const dir = mkdtempSync(join(tmpdir(), "receipt-")), logs = join(dir, "logs"), at = new Date().toISOString();
  mkdirSync(logs);
  const go = () => String(execFileSync(process.execPath, [AVD, "receipt", "--dir", logs], { cwd: dir }));
  assert.match(go(), /No .*history/); assert(!existsSync(join(dir, "ai-receipt.html")));
  writeFileSync(join(logs, "a.jsonl"), [user("secret-project: build it", at), edits("/x/secret.js"), says("Perfect! Done.")].map((x) => JSON.stringify(x)).join("\n"));
  assert.match(go(), /IT NEVER LOOKED +1/);
  const h = readFileSync(join(dir, "ai-receipt.html"), "utf8");
  assert(h.includes("NEVER LOOKED") && !h.includes("secret"));
});
