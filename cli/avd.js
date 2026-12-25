#!/usr/bin/env node
// asked-vs-done: a ledger of what you asked for. An entry closes only when its check sees the result.
// No dependencies. Data: .asked/asks.json in your project (plain JSON, commit it).
import { readFileSync, writeFileSync, mkdirSync, existsSync, statSync, readdirSync, renameSync, cpSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { homedir } from "node:os";

const HERE = dirname(dirname(fileURLToPath(import.meta.url)));
const find = (d) => (existsSync(join(d, ".asked")) ? d : dirname(d) === d ? null : find(dirname(d)));
const ROOT = find(process.cwd()) || process.cwd(), FILE = join(ROOT, ".asked", "asks.json");
const now = () => new Date().toISOString();
const days = (iso) => Math.floor((Date.now() - Date.parse(iso)) / 864e5);
const load = () => (existsSync(FILE) ? JSON.parse(readFileSync(FILE, "utf8")) : { asks: [] });
const save = (d) => { mkdirSync(dirname(FILE), { recursive: true }); writeFileSync(FILE + ".tmp", JSON.stringify(d, null, 2) + "\n"); renameSync(FILE + ".tmp", FILE); };
const die = (m) => { console.error(m); process.exit(2); };

function args(list) {
  const pos = [], opt = {};
  for (let i = 0; i < list.length; i++) {
    if (list[i].startsWith("--")) { const k = list[i].slice(2); opt[k] = list[i + 1] !== undefined && !list[i + 1].startsWith("--") ? list[++i] : true; } else pos.push(list[i]);
  }
  return { pos, opt };
}

// A check looks at the world, never at what an agent wrote about itself.
const span = (t) => { const m = /^(\d+)(m|h|d)$/.exec(t); return m ? m[1] * { m: 6e4, h: 36e5, d: 864e5 }[m[2]] : null; };
export function parseCheck(c) {
  const m = /^(cmd|file|files|url):([\s\S]+)$/.exec(c || ""); if (!m) return null;
  const [, type, rest] = m;
  if (type === "cmd") return { type, run: rest };
  const p = rest.split(" | ").map((x) => x.trim()), o = { type, at: p[0] };
  for (const x of p.slice(1)) {
    const k = /^(contains|newer|min)\s+([\s\S]+)$/.exec(x); if (!k) return null;
    if (k[1] === "newer" && !span(k[2])) return null;
    if (k[1] === "min" && !/^\d+$/.test(k[2])) return null;
    o[k[1]] = k[2];
  }
  return o;
}
export async function look(c, root = ROOT) {
  const p = parseCheck(c);
  try {
    if (p.type === "cmd") {
      const r = spawnSync(p.run, { shell: true, cwd: root, encoding: "utf8", timeout: 60000 });
      const out = `${r.stdout || ""}${r.stderr || ""}`.trim().split("\n").pop().slice(0, 160);
      return { ok: r.status === 0, saw: r.error ? String(r.error.message) : `exit ${r.status}${out ? ": " + out : ""}` };
    }
    if (p.type === "url") {
      let r; try { r = await fetch(p.at, { signal: AbortSignal.timeout(20000), headers: { "user-agent": "asked-vs-done" } }); }
      catch (e) { return { ok: false, blind: true, saw: `could not open it (${e.cause?.code || e.name}): the site is down, or there is no way to it from here` }; }
      if (!r.ok) return { ok: false, saw: `HTTP ${r.status}` };
      if (p.contains && !(await r.text()).includes(p.contains)) return { ok: false, saw: `page opens, "${p.contains}" is not on it` };
      return { ok: true, saw: p.contains ? `"${p.contains}" is on the page` : `HTTP ${r.status}` };
    }
    const at = resolve(root, p.at); if (!existsSync(at)) return { ok: false, saw: `${p.at} does not exist` };
    if (p.type === "files") { // a folder that must not be empty: created is not filled
      const all = readdirSync(at, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => statSync(join(e.parentPath || e.path, e.name)));
      const fit = all.filter((s) => s.size > 0 && (!p.newer || Date.now() - s.mtimeMs < span(p.newer))), min = Number(p.min || 1);
      return { ok: fit.length >= min, saw: `${fit.length} file(s)${p.newer ? " newer than " + p.newer : ""}, ${min} needed` };
    }
    const s = statSync(at);
    if (!s.isFile()) return { ok: false, saw: `${p.at} is a folder, use files:` };
    if (!s.size) return { ok: false, saw: `${p.at} is empty` };
    if (p.newer && Date.now() - s.mtimeMs > span(p.newer)) return { ok: false, saw: `last changed ${new Date(s.mtimeMs).toISOString().slice(0, 16)}, older than ${p.newer}` };
    if (p.contains && !readFileSync(at, "utf8").includes(p.contains)) return { ok: false, saw: `"${p.contains}" is not in ${p.at}` };
    return { ok: true, saw: `${p.at}, ${s.size} bytes` };
  } catch (e) { return { ok: false, saw: String(e.cause?.code || e.message).slice(0, 160) }; }
}

const LABEL = { works: "WORKS     ", "not-done": "NOT DONE  ", broke: "BROKE     ", "no-proof": "NO PROOF  ", new: "UNCHECKED ", blind: "NOT SEEN  ", dropped: "DROPPED   " };
const line = (a) => `${LABEL[a.state]} #${a.id} ${a.text}  (asked ${days(a.asked)}d ago${a.owner ? ", " + a.owner : ""})${a.saw ? "\n             saw: " + a.saw : ""}${a.falseDone ? `\n             said done ${a.falseDone}x when it was not` : ""}`;
const wholes = (d) => [...new Set(d.asks.filter((a) => a.of && a.state !== "dropped").map((a) => a.of))].map((w) => { const p = d.asks.filter((a) => a.of === w && a.state !== "dropped"), n = p.filter((a) => a.state === "works").length;
  return `${n === p.length ? "ALL SEEN  " : "NOT WHOLE "} ${w}: ${n} of ${p.length} seen working${n === p.length ? "" : ", left: " + p.filter((a) => a.state !== "works").map((a) => "#" + a.id).join(" ")}`; });
const open = (d) => d.asks.filter((a) => !["works", "dropped"].includes(a.state)).sort((a, b) => a.asked.localeCompare(b.asked));
const get = (d, id) => d.asks.find((a) => a.id === Number(String(id).replace("#", ""))) || die(`No ask #${id}`);
async function run(a) {
  if (!a.check) { a.state = "no-proof"; a.saw = "nobody said how to see it: avd prove " + a.id + ' "<check>"'; return a; }
  const r = await look(a.check), was = a.state === "blind" ? a.before : a.state;
  if (r.blind) { a.before = was; a.state = "blind"; a.saw = r.saw; return a; } delete a.before; // neither done nor broken: nobody could look
  a.state = r.ok ? "works" : ["works", "broke"].includes(was) ? "broke" : "not-done";
  a.saw = r.saw; a.looked = now(); if (r.ok && !a.firstWorked) a.firstWorked = a.looked;
  return a;
}
const BLOCK = `<!-- asked-vs-done -->
## Asked vs done
- When the user asks for something to exist or to keep happening, record it: \`npx --yes github:Mustafeez786/asked-vs-done ask "<their words>" --check "<how to see it>"\`.
- Know the user's final goal (skill know-the-destination) and say which part of it a task moves.
- The user's words may be rough. Work out the aim, say your reading in one line, then do the best version of it. Ask first only if a wrong guess is costly or cannot be undone.
- Before starting, pick the best tool: what exists, then plain code, then an official connector or API, then a trusted plugin. Browser only if none of these can do it. Tell the user about a better way they may not know, and once per project use the what-am-i-missing skill.
- Never tell the user it is done from memory or from another agent's report. Run \`npx --yes github:Mustafeez786/asked-vs-done check\` and quote what it saw.
- Only the user drops an ask. Never weaken a check to make it pass.
<!-- /asked-vs-done -->
`;

// scan: your own history, read on your machine, nothing sent. It does not judge wording: a request in which files were
// changed and the work was handed back is counted, and then whether anything looked at the result after the last change.
const AGAIN = /\b(i (already|just) (told|said|asked|gave|sent)|already (told|asked|discussed)|as i said|i said|told you|still (not|does ?n[o']t|is ?n[o']t|broken|missing|failing)|not (done|fixed|working)|(you|that) (didn'?t|did not|haven'?t|have not)|same (error|problem|mistake|issue)|did you (actually|really|even))\b/i;
const SAID_SO = /\b(not (been )?(tested|verified|run|checked)|untested|unverified|(have ?n[o']t|did ?n[o']t|could ?n[o']t|can ?not|can'?t|unable to|was ?n[o']t able to) (yet )?(test|run|verify|check|tested|verified|checked|confirm)|you (should|can|may|need to|will need to) (now )?(test|verify|check|run))\b/i;
const EDIT = /^(Edit|MultiEdit|Write|NotebookEdit)$/, IDLE = /^(TodoWrite|TodoRead|Task(Create|Update|List|Get)|AskUserQuestion|ExitPlanMode|EnterPlanMode|ToolSearch|Skill|Glob|LS)$/;
const DOC = /(\.(md|mdx|txt|rst|adoc)|\.gitignore)$/i, MOVES = /^\s*(cd|git (add|commit|push|status|checkout|branch|stash|pull|fetch|switch|submodule)|gh pr|ls|pwd|mkdir|cp|mv|rm|echo|touch|chmod|sleep|export|true)\b/;
const NOISE = /^\s*(<(command|local-command|system|task-notification|bash-)|\[Request interrupted|Caveat:|This session is being continued)/, CODE = /```[\s\S]*?```/g;
const bare = (c) => String(c).replace(/<<-?\s*'?"?(\w+)[\s\S]*?\n\s*\1\b/g, "").replace(/"(\\.|[^"\\])*"|'[^']*'/g, "''"); // quoted text is not a command
const looks = (p, files) => { const i = p.input || {}; // did this step look at the result?
  if (IDLE.test(p.name)) return false; if (p.name === "Bash") return i.command === undefined || bare(i.command).split(/&&|\|\||;|\n/).some((x) => x.trim() && !MOVES.test(x));
  if (/^(Read|Grep)$/.test(p.name)) { const f = i.file_path || i.path || ""; return !f || [...files].some((x) => x === f || x.startsWith(f)); } return !/^(WebSearch|WebFetch)$/.test(p.name) || /localhost|127\.0\.0\.1/.test(i.url || ""); };
export function scanText(raw) {
  const r = { turns: 0, handed: 0, blind: 0, told: 0, again: 0, examples: [] }; let t = null;
  const close = () => {
    if (!t) return; r.turns++; if (!t.files.size || !t.last || t.stopped) return;
    r.handed++; if (t.looked) return; const said = t.last.replace(CODE, " ");
    if (SAID_SO.test(said)) return void r.told++; r.blind++; r.examples.push({ at: t.at, said: said.replace(/\s+/g, " ").trim().slice(0, 110) });
  };
  for (const l of raw.split("\n")) {
    if (!l) continue; let d; try { d = JSON.parse(l); } catch { continue; }
    if (d.isMeta || d.isSidechain) continue;
    const c = d.message?.content, parts = typeof c === "string" ? [{ type: "text", text: c }] : Array.isArray(c) ? c : [];
    if (d.type === "user") {
      const text = parts.filter((p) => p.type === "text").map((p) => p.text).join("\n"); if (/^\s*\[Request interrupted/.test(text) && t) t.stopped = true;
      if (parts.some((p) => p.type === "tool_result") || !text.trim() || NOISE.test(text)) continue;
      close(); t = { at: d.timestamp, files: new Set(), looked: false, last: "" }; if (text.length < 1500 && AGAIN.test(text)) r.again++;
    } else if (d.type === "assistant" && t) for (const p of parts) {
      if (p.type === "tool_use") {
        const f = p.input?.file_path || p.input?.notebook_path || "";
        if (EDIT.test(p.name)) { if (!DOC.test(f)) { t.files.add(f || "?"); t.looked = false; t.last = ""; } } else if (t.files.size && looks(p, t.files)) t.looked = true;
      }
      if (p.type === "text" && p.text.trim()) t.last = p.text;
    }
  }
  close(); return r;
}

// Codex keeps another format (~/.codex/sessions/**/rollout-*.jsonl). Turned into the same shape, so one counter serves both.
export function fromCodex(raw) {
  const out = [];
  for (const l of raw.split("\n")) {
    let d; try { d = JSON.parse(l); } catch { continue; } const p = d.payload || {}, at = d.timestamp;
    const ai = (c) => out.push({ type: "assistant", message: { content: [c] } });
    if (d.type === "event_msg" && p.type === "user_message") out.push({ type: "user", timestamp: at, message: { content: p.message || "" } });
    else if (d.type === "response_item" && p.type === "message" && p.role === "assistant") ai({ type: "text", text: (p.content || []).map((c) => c.text || "").join("\n") });
    else if (d.type === "response_item" && /_call$/.test(p.type || "")) {
      const all = `${p.name} ${p.arguments || ""} ${p.input || ""} ${JSON.stringify(p.action || "")}`, patch = /apply_patch|\*\*\* Begin Patch/.test(all); let a = p.action || {}; try { a = JSON.parse(p.arguments); } catch {}
      const cmd = a.command ?? a.cmd; ai({ type: "tool_use", name: patch ? "Edit" : /plan/.test(p.name || "") ? "TodoWrite" : "Bash", input: patch ? { file_path: /(?:Update|Add) File: (\S+)/.exec(all.replace(/\\n/g, "\n"))?.[1] } : { command: Array.isArray(cmd) ? cmd[cmd.length - 1] : cmd } });
    }
  }
  return out.map((x) => JSON.stringify(x)).join("\n");
}
// The part people may show to others: numbers only, nothing from the project.
export const card = (s, d) => { const bad = Math.round((100 * s.blind) / s.handed), n = Math.round(bad / 10);
  return `My AI handed me finished work ${s.handed} times in ${d} days.\n${s.blind} times it never looked at the result (${bad}%).\n${"\u{1F7E9}".repeat(10 - n)}${"\u{1F7E5}".repeat(n)}\nWhat does yours say?  npx github:Mustafeez786/asked-vs-done`; };
// For a README. A picture address with the numbers in it, nothing else.
export const badge = (s) => { const ok = 100 - Math.round((100 * s.blind) / s.handed);
  return `[![AI work looked at before done](https://img.shields.io/badge/AI_work-${ok}%25_looked_at-${ok >= 80 ? "brightgreen" : ok >= 50 ? "yellow" : "red"})](https://github.com/Mustafeez786/asked-vs-done)`; };

// The daily look costs no AI credit: it is plain code on a free runner.
const CI = `name: asked-vs-done
on:
  schedule: [{ cron: "17 5 * * *" }]
  workflow_dispatch:
permissions: { contents: read }
jobs:
  look:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22 }
      - run: npx --yes github:Mustafeez786/asked-vs-done check
`;

const RUN = "npx --yes github:Mustafeez786/asked-vs-done";
const CMD = {
  scan({ opt }) {
    const d = Number(opt.days || 30), since = Date.now() - d * 864e5, sum = { sessions: 0, turns: 0, handed: 0, blind: 0, told: 0, again: 0, tools: [], examples: [] };
    const at = typeof opt.dir === "string" ? [["your AI", opt.dir]] : [["Claude Code", join(process.env.CLAUDE_CONFIG_DIR || join(homedir(), ".claude"), "projects")], ["Codex", join(process.env.CODEX_HOME || join(homedir(), ".codex"), "sessions")]];
    for (const [tool, dir] of at) if (existsSync(dir)) for (const e of readdirSync(dir, { recursive: true, withFileTypes: true })) {
      const f = join(e.parentPath || e.path, e.name); if (!e.isFile() || !f.endsWith(".jsonl") || /[\\/]subagents[\\/]/.test(f)) continue;
      const st = statSync(f); if (st.mtimeMs < since || st.size > 4e8) continue;
      const raw = readFileSync(f, "utf8"), r = scanText(/"type":\s*"session_meta"/.test(raw.slice(0, 3000)) ? fromCodex(raw) : raw); if (!r.turns) continue;
      sum.sessions++; if (!sum.tools.includes(tool)) sum.tools.push(tool); for (const k of ["turns", "handed", "blind", "told", "again"]) sum[k] += r[k]; sum.examples.push(...r.examples);
    }
    if (opt.json) return console.log(JSON.stringify(sum, null, 2));
    const next = `Make it look every time, in this project:  ${RUN} init`;
    if (!sum.handed) return console.log(`${sum.turns ? `${sum.turns} requests in the last ${d} days, none with changed files that this can read.` : `No Claude Code or Codex history from the last ${d} days on this computer. Another place: scan --dir <folder>`}\n\nIt still works for any AI. ${next}`);
    const bad = Math.round((100 * sum.blind) / sum.handed), x = (n) => `${n} time${n === 1 ? "" : "s"}`;
    console.log(`Your AI changed files and handed you the work ${x(sum.handed)} in the last ${d} days.
${sum.blind ? `${x(sum.blind)} it never looked at the result: no test, no run, no page opened after the last change (${bad}%).` : "Each time it looked at the result after the last change."}
${sum.told ? `${x(sum.told)} it told you that it had not checked. That is fair.\n` : ""}${sum.again ? `${x(sum.again)} you had to say it again, or say it was not done.\n` : ""}${sum.examples.length ? "\nWhat it told you, without having looked:\n" + sum.examples.sort((p, q) => String(q.at).localeCompare(p.at)).slice(0, 3).map((e) => `  ${String(e.at).slice(0, 10)}  "${e.said}..."`).join("\n") + "\n" : ""}
${sum.sessions} session${sum.sessions === 1 ? "" : "s"} of ${sum.tools.join(" and ")}, read on this computer. Nothing was sent or changed.
Not looked is not the same as wrong. It means you were the first to find out. Text files are not counted.

${next}

To show others (numbers only):
------------------------------
${card(sum, d)}
------------------------------
Badge for your README:
${badge(sum)}`);
  },
  init({ opt }) { // every agent that reads project instructions or skills finds them, whoever made it
    save(load()); const put = (x, t) => { mkdirSync(dirname(join(ROOT, x)), { recursive: true }); writeFileSync(join(ROOT, x), t); };
    const has = (x) => existsSync(join(ROOT, x)), read = (x) => (has(x) ? readFileSync(join(ROOT, x), "utf8") : ""), wrote = [];
    if (!has("AGENTS.md")) put("AGENTS.md", "");
    if (!has("CLAUDE.md")) { put("CLAUDE.md", "@AGENTS.md\n"); wrote.push("CLAUDE.md (points to AGENTS.md)"); }
    if (!has("GEMINI.md") && existsSync(join(homedir(), ".gemini"))) put("GEMINI.md", "");
    for (const x of ["AGENTS.md", "CLAUDE.md", "GEMINI.md", ".github/copilot-instructions.md"]) {
      const t = read(x); if (!has(x) || t.includes("<!-- asked-vs-done -->") || /^@AGENTS\.md\s*$/m.test(t)) continue;
      put(x, t + (t && !t.endsWith("\n") ? "\n" : "") + (t ? "\n" : "") + BLOCK); wrote.push(x);
    }
    let n = 0; const all = readdirSync(join(HERE, "skills"));
    for (const to of [".agents/skills", ".claude/skills"]) for (const k of all) if (!has(`${to}/${k}`)) { cpSync(join(HERE, "skills", k), join(ROOT, to, k), { recursive: true }); n++; }
    if (opt.ci && !has(".github/workflows/asked-vs-done.yml")) { put(".github/workflows/asked-vs-done.yml", CI); wrote.push(".github/workflows/asked-vs-done.yml"); }
    console.log(`Ready. Now just work with your AI as you always do; it writes down what you ask for.\n\nSee what is really done, any time:  npx --yes github:Mustafeez786/asked-vs-done\n\nWritten: ${wrote.join(", ") || "nothing new"}; ${all.length} skills${n ? "" : " (already there)"}; .asked/asks.json`);
  },
  ask({ pos, opt }) {
    const text = pos.join(" ").trim(); if (!text) die('avd ask "<what you want>" --check "file:report.md | newer 1d"');
    if (opt.parts) { // a list of 16 things is 16 asks: each needs its own proof, and none can hide behind the others
      if (typeof opt.parts !== "string" || !existsSync(opt.parts)) die('avd ask "<the whole>" --parts list.md   one part per line: - what => check');
      const parts = readFileSync(opt.parts, "utf8").split(/\r?\n/).map((l) => /^\s*(?:[-*]|\d+[.)])\s+(?:\[.\]\s+)?(.+)$/.exec(l)?.[1]).filter(Boolean).map((l) => l.split(/\s+=>\s+/));
      if (!parts.length) die("No parts found. One per line: - what => check"); const bad = parts.find((x) => x[1] && !parseCheck(x[1])); if (bad) die(`Check not understood: ${bad[1]}`);
      const d = load(), at = opt.date ? new Date(opt.date).toISOString() : now(); let id = Math.max(0, ...d.asks.map((x) => x.id));
      for (const [t, c] of parts) d.asks.push({ id: ++id, text: t, of: text, asked: at, owner: opt.owner || null, check: c || null, state: c ? "new" : "no-proof" });
      save(d); const none = parts.filter((x) => !x[1]).length; return console.log(`${text}: ${parts.length} parts written down, ${none} without a way to see them. Written down is not done: avd check`);
    }
    if (opt.check !== undefined && !parseCheck(opt.check)) die("Check not understood. Use cmd:, file:, files: or url: (avd help)");
    const d = load(), a = { id: Math.max(0, ...d.asks.map((x) => x.id)) + 1, text, asked: opt.date ? new Date(opt.date).toISOString() : now(), owner: opt.owner || null, check: opt.check || null, state: opt.check ? "new" : "no-proof" };
    d.asks.push(a); save(d); console.log(line(a));
  },
  prove({ pos }) { const d = load(), a = get(d, pos[0]), c = pos.slice(1).join(" "); if (!parseCheck(c)) die("Check not understood (avd help)"); (a.checks ||= []).push({ at: now(), was: a.check }); a.check = c; a.state = "new"; save(d); console.log(line(a)); },
  async done({ pos, opt }) { // an agent's claim: tested on the spot, and a false one is counted
    const d = load(), a = await run(get(d, pos[0])); if (a.state !== "works") { a.falseDone = (a.falseDone || 0) + 1; if (opt.by) (a.falseBy ||= {})[opt.by] = (a.falseBy?.[opt.by] || 0) + 1; }
    save(d); console.log(line(a)); if (a.state !== "works") { console.log("Not accepted: the check does not see it."); process.exitCode = 1; }
  },
  async check({ opt }) {
    const d = load(); for (const a of d.asks) if (a.state !== "dropped") await run(a);
    d.looked = now(); save(d); const o = open(d);
    if (opt.json) console.log(JSON.stringify({ asked: d.asks.length, open: o }, null, 2));
    else { const w = d.asks.filter((a) => a.state === "works").length; console.log(`Asked ${d.asks.filter((a) => a.state !== "dropped").length}, seen working ${w}, open ${o.length}${wholes(d).map((x) => "\n" + x).join("")}${o.length ? "\n\n" + o.map(line).join("\n") : ""}`); }
    if (o.length) process.exitCode = 1;
  },
  list({ opt }) { const d = load(), l = opt.all ? d.asks : open(d); console.log(l.length ? l.map(line).join("\n") : "Nothing open."); },
  drop({ pos, opt }) { if (typeof opt.why !== "string") die('avd drop <id> --why "<the user\'s reason>"'); const d = load(), a = get(d, pos[0]); a.state = "dropped"; a.why = opt.why; save(d); console.log(line(a)); },
  brief() { // for a session-start hook: silent when there is nothing to say
    if (!existsSync(FILE)) return; const o = open(load()); if (!o.length) return;
    console.log(`Asked but not seen working (${o.length}), oldest first. Do not call these done without running: npx --yes github:Mustafeez786/asked-vs-done check\n` + o.slice(0, 7).map((a) => `- #${a.id} ${a.text.slice(0, 110)} [${a.state}, ${days(a.asked)}d]`).join("\n") + (o.length > 7 ? `\n- ${o.length - 7} more: npx --yes github:Mustafeez786/asked-vs-done list` : ""));
  },
  help() {
    console.log(`asked-vs-done: what you asked for, closed only by proof

  asked-vs-done                             scan; in a project that is set up: look at everything
  avd scan [--days 30]                      your own history: how often was "done" said without looking
  avd init                                  list, instructions and skills in this project  (--ci: a daily look on GitHub)
  avd ask "<text>" --check "<check>"        record an ask  (--owner, --date 2026-12-05)
  avd ask "<the whole>" --parts list.md     a list: every line is its own ask (- what => check), none can hide
  avd check                                 look at the world; exit 1 while anything is open  (--json)
  avd done <id> [--by <agent>]              an agent's claim, tested at once; false ones are counted
  avd list [--all]     avd prove <id> "<check>"     avd drop <id> --why "<reason>"     avd brief

Checks
  file:report.md | newer 1d | contains Total      a file that exists, is not empty, is fresh
  files:docs | min 3                              a folder that is really filled
  url:https://example.com/page | contains Price   a page that is live and says it
  cmd:npm test                                    any command; exit 0 means seen`);
  },
};
if (process.argv[1] && resolve(process.argv[1]).replace(/\\/g, "/").match(/(avd|asked-vs-done)(\.js)?$/)) {
  const [c = existsSync(join(ROOT, ".asked")) ? "check" : "scan", ...rest] = process.argv.slice(2); // no command: read only until the user says init
  await (Object.hasOwn(CMD, c) ? CMD[c] : CMD.help)(args(rest));
}
