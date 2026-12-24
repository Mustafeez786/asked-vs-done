import test from "node:test"; import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, mkdirSync, readFileSync, utimesSync, readdirSync, rmSync, existsSync } from "node:fs";
import { spawnSync, spawn } from "node:child_process"; import { tmpdir } from "node:os"; import { join, dirname } from "node:path"; import { fileURLToPath } from "node:url"; import { createServer } from "node:http";
const HERE = dirname(dirname(fileURLToPath(import.meta.url))), BIN = join(HERE, "cli/avd.js");
const box = () => mkdtempSync(join(tmpdir(), "avd-"));
const avd = (cwd, ...a) => { const r = spawnSync(process.execPath, [BIN, ...a], { cwd, encoding: "utf8" }); return { code: r.status, out: r.stdout + r.stderr }; };
const old = (f, d) => { const t = (Date.now() - d * 864e5) / 1000; utimesSync(f, t, t); };

test("a created folder is not a filled folder", () => { const d = box(); mkdirSync(join(d, "c/acme"), { recursive: true });
  avd(d, "ask", "papers in one place", "--check", "files:c"); let r = avd(d, "check"); assert.equal(r.code, 1); assert.match(r.out, /NOT DONE.*papers/); assert.match(r.out, /0 file/);
  writeFileSync(join(d, "c/acme/empty.pdf"), ""); assert.equal(avd(d, "check").code, 1, "an empty file does not count");
  writeFileSync(join(d, "c/acme/bill.pdf"), "x"); assert.equal(avd(d, "check").code, 0); });
test("what worked and stopped is BROKE, and opens again", () => { const d = box(), f = join(d, "r.md"); writeFileSync(f, "Total 5");
  avd(d, "ask", "daily report", "--check", "file:r.md | newer 1d | contains Total"); assert.equal(avd(d, "check").code, 0); old(f, 3); const r = avd(d, "check"); assert.equal(r.code, 1); assert.match(r.out, /BROKE/); assert.match(avd(d, "check").out, /BROKE/, "stays BROKE"); });
test("a false done is refused and counted", () => { const d = box(); avd(d, "ask", "x", "--check", "file:no.md"); const r = avd(d, "done", "1", "--by", "writer"); assert.equal(r.code, 1); assert.match(r.out, /Not accepted/); avd(d, "done", "1", "--by", "writer");
  const a = JSON.parse(readFileSync(join(d, ".asked/asks.json"))).asks[0]; assert.equal(a.falseDone, 2); assert.equal(a.falseBy.writer, 2); writeFileSync(join(d, "no.md"), "y"); assert.equal(avd(d, "done", "1").code, 0); });
test("no check is NO PROOF, never works", () => { const d = box(); avd(d, "ask", "be nice"); const r = avd(d, "check"); assert.equal(r.code, 1); assert.match(r.out, /NO PROOF/); });
test("commands, bad checks, drop needs a reason", () => { const d = box(); avd(d, "ask", "ok", "--check", "cmd:exit 0"); assert.equal(avd(d, "check").code, 0); avd(d, "ask", "bad", "--check", "cmd:exit 3"); assert.match(avd(d, "check").out, /exit 3/);
  assert.equal(avd(d, "ask", "z", "--check", "trust me").code, 2); assert.equal(avd(d, "ask", "z", "--check", "file:a | newer soon").code, 2); assert.equal(avd(d, "drop", "2").code, 2); avd(d, "drop", "2", "--why", "owner changed his mind"); assert.equal(avd(d, "check").code, 0); });
test("a changed check leaves a trace", () => { const d = box(); avd(d, "ask", "x", "--check", "file:no.md"); avd(d, "prove", "1", "cmd:exit 0"); assert.equal(JSON.parse(readFileSync(join(d, ".asked/asks.json"))).asks[0].checks[0].was, "file:no.md"); });
test("live page", async () => { const s = createServer((q, r) => { r.statusCode = q.url === "/ok" ? 200 : 404; r.end("<h2>Price</h2>"); }); await new Promise((r) => s.listen(0, r)); const u = `http://localhost:${s.address().port}`, d = box();
  const run = (...a) => new Promise((ok) => { const p = spawn(process.execPath, [BIN, ...a], { cwd: d }); let o = ""; p.stdout.on("data", (x) => (o += x)); p.on("close", (code) => ok({ code, out: o })); });
  await run("ask", "a", "--check", `url:${u}/ok | contains Price`); assert.equal((await run("check")).code, 0); await run("ask", "b", "--check", `url:${u}/ok | contains Refund`); await run("ask", "c", "--check", `url:${u}/gone`); const r = await run("check"); assert.match(r.out, /not on it/); assert.match(r.out, /HTTP 404/); s.close(); });
test("init is safe to repeat, brief is short and silent when clean", () => { const d = box(); writeFileSync(join(d, "AGENTS.md"), "# Mine"); avd(d, "init"); avd(d, "init"); const t = readFileSync(join(d, "AGENTS.md"), "utf8"); assert(t.startsWith("# Mine")); assert.equal(t.split("<!-- asked-vs-done -->").length, 2); assert(existsSync(join(d, ".claude/skills/never-ask-twice/SKILL.md"))); assert.equal(readFileSync(join(d, "CLAUDE.md"), "utf8"), "@AGENTS.md\n"); assert(existsSync(join(d, ".agents/skills/backup-doctor/SKILL.md")), "agents other than Claude find the skills"); assert(!existsSync(join(d, ".github"))); writeFileSync(join(d, "GEMINI.md"), "# G"); avd(d, "init", "--ci"); assert.match(readFileSync(join(d, "GEMINI.md"), "utf8"), /asked-vs-done check/); assert.match(readFileSync(join(d, ".github/workflows/asked-vs-done.yml"), "utf8"), /schedule/);
  assert.equal(avd(d, "brief").out, ""); for (let i = 0; i < 9; i++) avd(d, "ask", "thing " + i); const b = avd(d, "brief").out; assert.match(b, /\(9\)/); assert.match(b, /2 more/); mkdirSync(join(d, "deep/er"), { recursive: true }); assert.match(avd(join(d, "deep/er"), "list").out, /thing 0/, "found from a subfolder"); rmSync(d, { recursive: true }); });
test("every lesson has all parts and a check; every skill has a name and a use", () => {
  for (const f of readdirSync(join(HERE, "lessons"))) { const t = readFileSync(join(HERE, "lessons", f), "utf8"); for (const h of ["Asked for", "What goes wrong", "Why", "What works", "Check"]) assert.match(t, new RegExp(`^## ${h}\\r?\\n\\S`, "m"), `${f}: ${h}`); assert.match(t, /`(cmd|file|files|url):[^`]+`/, f); }
  for (const s of readdirSync(join(HERE, "skills"))) { const t = readFileSync(join(HERE, "skills", s, "SKILL.md"), "utf8"); assert.match(t, new RegExp(`^---\\r?\\nname: ${s}\\r?\\ndescription: .{40,1000}Use .+`)); } });

test("scan counts what was said without looking, and leaves out noise", async () => { const { scanText } = await import("../cli/avd.js"); let n = 0;
  const u = (text, x = {}) => ({ type: "user", timestamp: `2026-12-0${++n}`, message: { content: text }, ...x }), a = (...c) => ({ type: "assistant", message: { content: c.map((k) => (k.startsWith("!") ? { type: "tool_use", name: k.slice(1) } : { type: "text", text: k })) } }), res = { type: "user", message: { content: [{ type: "tool_result", content: "not working" }] } };
  const run = (...l) => scanText(l.map((x) => JSON.stringify(x)).join("\n") + "\nbroken line");
  let r = run(u("fix it"), a("!Edit"), res, a("I've fixed the login.")); assert.deepEqual([r.turns, r.claims, r.blind, r.again], [1, 1, 1, 0]);
  r = run(u("fix it"), a("!Edit"), a("!Bash"), a("I've fixed the login.")); assert.equal(r.blind, 0, "looked after the change");
  r = run(u("fix it"), a("!Bash"), a("!Edit"), a("All done.")); assert.equal(r.blind, 1, "looking before the change does not count");
  r = run(u("explain"), a("I've added nothing. All done.")); assert.equal(r.claims, 0, "no change, no claim");
  r = run(u("I already told you, it is still not working"), a("ok"), u("nice, thanks"), a("ok")); assert.equal(r.again, 1); assert.equal(r.turns, 2);
  r = run(u("i said no", { isMeta: true }), u("<system-reminder>told you</system-reminder>")); assert.equal(r.turns, 0); });
test("scan runs on a folder and sends nothing", () => { const d = box(); mkdirSync(join(d, "h/p"), { recursive: true }); writeFileSync(join(d, "h/p/s.jsonl"), [{ type: "user", timestamp: "2026-12-01", message: { content: "x" } }, { type: "assistant", message: { content: [{ type: "tool_use", name: "Write" }, { type: "text", text: "It's done." }] } }].map((x) => JSON.stringify(x)).join("\n")); const r = avd(d, "scan", "--dir", join(d, "h")); assert.match(r.out, /1 times nobody had looked.*100%/); assert(!existsSync(join(d, ".asked"))); assert.match(avd(d, "scan", "--dir", join(d, "none")).out, /No Claude Code or Codex history/); });

test("no command changes nothing; init sets up; then it looks", () => { const d = box(); assert.match(avd(d, "scan", "--dir", d).out, /still works for any AI/); assert.equal(readdirSync(d).length, 0, "scan writes nothing"); assert.match(avd(d, "init").out, /^Ready/); assert.match(avd(d).out, /Asked 0/); avd(d, "ask", "x", "--check", "file:no"); assert.match(avd(d).out, /NOT DONE/); });
test("Codex history is counted too, and the card shows numbers only", async () => { const { scanText, fromCodex, card, badge } = await import("../cli/avd.js");
  const j = (type, payload) => JSON.stringify({ timestamp: "2026-12-01T00:00:00Z", type, payload }), say = (t) => j("response_item", { type: "message", role: "assistant", content: [{ type: "output_text", text: t }] });
  const patch = j("response_item", { type: "custom_tool_call", name: "apply_patch", input: "*** Begin Patch" }), sh = j("response_item", { type: "function_call", name: "shell", arguments: '{"command":["npm","test"]}' }), u = j("event_msg", { type: "user_message", message: "fix it" });
  let r = scanText(fromCodex([j("session_meta", {}), u, patch, say("I've fixed it.")].join("\n"))); assert.deepEqual([r.turns, r.claims, r.blind], [1, 1, 1]);
  r = scanText(fromCodex([u, patch, sh, say("I've fixed it.")].join("\n"))); assert.deepEqual([r.claims, r.blind], [1, 0]);
  assert.match(badge({ claims: 10, blind: 4 }), /60%25_looked_at-yellow/);
  const c = card({ claims: 10, blind: 4 }, 30); assert.match(c, /10 times/); assert.match(c, /40%/); assert.equal([...c].filter((x) => x === "\u{1F7E5}").length, 4); });
