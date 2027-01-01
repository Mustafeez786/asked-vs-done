#!/usr/bin/env node
// asked-vs-done: a ledger of what you asked for. An entry closes only when its check sees the result.
// No dependencies. Data: .asked/asks.json in your project (plain JSON, commit it).
import { readFileSync, writeFileSync, mkdirSync, existsSync, statSync, readdirSync, renameSync, cpSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { homedir } from "node:os";
import { phrases, receipt, page } from "./receipt.js";

const HERE = dirname(dirname(fileURLToPath(import.meta.url)));
const find = (d) => (existsSync(join(d, ".asked")) ? d : dirname(d) === d ? null : find(dirname(d)));
const ROOT = find(process.cwd()) || process.cwd(), FILE = join(ROOT, ".asked", "asks.json");
// checks/ and readers/: one small file each. A new file is found by itself (see the README in each folder).
const parts = async (dir) => { const out = {}; for (const f of readdirSync(join(HERE, dir)).sort()) if (/^[a-z][\w-]*\.js$/.test(f)) out[f.slice(0, -3)] = (await import(pathToFileURL(join(HERE, dir, f)))).default; return out; };
const CHECKS = await parts("checks"), READERS = await parts("readers");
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
  const m = /^([a-z][\w-]*):([\s\S]+)$/.exec(c || ""); if (!m || !Object.hasOwn(CHECKS, m[1])) return null;
  const [, type, rest] = m, kind = CHECKS[type]; if (kind.raw) return { type, at: rest };
  const p = rest.split(" | ").map((x) => x.trim()), o = { type, at: p[0] };
  for (const x of p.slice(1)) {
    const k = /^([a-z]\w*)\s+([\s\S]+)$/.exec(x); if (!k || !(kind.options || []).includes(k[1])) return null;
    if (k[1] === "newer" && !span(k[2])) return null;
    if (k[1] === "min" && !/^\d+$/.test(k[2])) return null;
    o[k[1]] = k[2];
  }
  return o;
}
export function exhibit(t) {
  const m = /^---\r?\n([\s\S]+?)\r?\n---\r?\n([\s\S]+?)\r?\n\s*Check: `([^`]+)`\s*$/.exec(t); if (!m) return null;
  return { ...Object.fromEntries(m[1].split(/\r?\n/).map((l) => /^(\w+):\s*(.*)$/.exec(l)?.slice(1)).filter(Boolean)), story: m[2].trim(), check: m[3] };
}
export async function look(c, root = ROOT) {
  const p = parseCheck(c);
  try { return await CHECKS[p.type].look(p, { root, span }); } catch (e) { return { ok: false, saw: String(e.cause?.code || e.message).slice(0, 160) }; }
}

const LABEL = { works: "WORKS     ", "not-done": "NOT DONE  ", broke: "BROKE     ", proving: "LIVE ONLY ", "no-proof": "NO PROOF  ", new: "UNCHECKED ", blind: "NOT SEEN  ", dropped: "DROPPED   " };
const line = (a) => `${LABEL[a.state]} #${a.id} ${a.text}  (asked ${days(a.asked)}d ago${a.owner ? ", " + a.owner : ""})${a.saw ? "\n             saw: " + a.saw : ""}${a.falseDone ? `\n             said done ${a.falseDone}x when it was not` : ""}`;
const wholes = (d) => [...new Set(d.asks.filter((a) => a.of && a.state !== "dropped").map((a) => a.of))].map((w) => { const p = d.asks.filter((a) => a.of === w && a.state !== "dropped"), n = p.filter((a) => a.state === "works").length;
  return `${n === p.length ? "ALL SEEN  " : "NOT WHOLE "} ${w}: ${n} of ${p.length} seen working${n === p.length ? "" : ", left: " + p.filter((a) => a.state !== "works").map((a) => "#" + a.id).join(" ")}`; });
const open = (d) => d.asks.filter((a) => !["works", "dropped"].includes(a.state)).sort((a, b) => a.asked.localeCompare(b.asked));
const get = (d, id) => d.asks.find((a) => a.id === Number(String(id).replace("#", ""))) || die(`No ask #${id}`);
// "Everything is backed up" with a check that looks at one file is green for the wrong reason. This only warns; the person decides.
const WIDE = /\b(all|every|everything|each|always|both|sab|har|poora|todos?|toda|cada|alle[sn]?|jede[rsn]?|tous|toutes|chaque)\b|सब|सारा|सारे|सारी|हर|पूरा/i;
export const narrow = (text, c) => { const p = c && WIDE.test(text) ? parseCheck(c) : null; if (!p) return "";
  return p.type === "file" || p.type === "url" || p.type === "image" || (p.type === "files" && !p.min) ? "This asks for all of something, and the check looks at one thing. Count them: how many should there be, how many are there? (files: ... | min <n>, or cmd:)" : ""; };
async function run(a) {
  if (!a.check) { a.state = "no-proof"; a.saw = "nobody said how to see it: avd prove " + a.id + ' "<check>"'; return a; }
  const r = await look(a.check), was = a.state === "blind" ? a.before : a.state;
  if (r.blind) { a.before = was; a.state = "blind"; a.saw = r.saw; return a; } delete a.before; // neither done nor broken: nobody could look
  a.state = r.ok ? "works" : ["works", "broke"].includes(was) ? "broke" : "not-done";
  // --days 3: one green look right after the change proves little. It counts only after it was seen working on that many different days in a row of looks.
  if (a.days > 1 && !(r.ok && was === "works")) {
    const today = now().slice(0, 10); a.seenOn = r.ok ? [...new Set([...(a.seenOn || []), today])] : [];
    if (r.ok && a.seenOn.length < a.days) { a.state = was === "broke" ? "broke" : "proving"; a.saw = `${r.saw} | seen working on ${a.seenOn.length} of ${a.days} days, still pending`; a.looked = now(); return a; }
  }
  a.saw = r.saw; a.looked = now(); if (r.ok && !a.firstWorked) a.firstWorked = a.looked;
  return a;
}
const BLOCK = `<!-- asked-vs-done -->
## Asked vs done
- When the user asks for something to exist or to keep happening, record it: \`npx --yes asked-vs-done ask "<their words>" --check "<how to see it>"\`.
- Know the user's final goal (skill know-the-destination) and say which part of it a task moves.
- The user's words may be rough. Work out the aim, say your reading in one line, then do the best version of it. Ask first only if a wrong guess is costly or cannot be undone.
- Before starting, pick the best tool: what exists, then plain code, then an official connector or API, then a trusted plugin. Browser only if none of these can do it. Tell the user about a better way they may not know, and once per project use the what-am-i-missing skill.
- Never tell the user it is done from memory or from another agent's report. Run \`npx --yes asked-vs-done check\` and quote what it saw.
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
export const scanText = (raw, reader = READERS["claude-code"]) => count(reader.steps(raw));
export function count(steps) {
  const r = { turns: 0, handed: 0, blind: 0, told: 0, again: 0, examples: [] }; let t = null;
  const close = () => {
    if (!t) return; r.turns++; if (!t.files.size || !t.last || t.stopped) return;
    r.handed++; if (t.looked) return; const said = t.last.replace(CODE, " ");
    if (SAID_SO.test(said)) return void r.told++; r.blind++; r.examples.push({ at: t.at, said: said.replace(/\s+/g, " ").trim().slice(0, 110) });
  };
  for (const d of steps) {
    if (!d || d.isMeta || d.isSidechain) continue;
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

// The part people may show to others: numbers only, nothing from the project.
export const card = (s, d) => { const bad = Math.round((100 * s.blind) / s.handed), n = Math.round(bad / 10);
  return `My AI handed me finished work ${s.handed} times in ${d} days.\n${s.blind} times it never looked at the result (${bad}%).\n${"\u{1F7E9}".repeat(10 - n)}${"\u{1F7E5}".repeat(n)}\nWhat does yours say?  npx asked-vs-done`; };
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
      - run: npx --yes asked-vs-done check --broke
`;

const RUN = "npx --yes asked-vs-done";
// Every history file of the last d days, counted together.
function history(opt, d) {
  const since = Date.now() - d * 864e5, sum = { sessions: 0, turns: 0, handed: 0, blind: 0, told: 0, again: 0, tools: [], examples: [], said: [] }, seen = new Set();
  const all = Object.values(READERS), own = READERS["claude-code"];
  const at = typeof opt.dir === "string" ? [["your AI", opt.dir]] : all.map((r) => [r.name, r.folder(), r]);
  for (const [tool, dir, known] of at) if (existsSync(dir)) for (const e of readdirSync(dir, { recursive: true, withFileTypes: true })) {
    const f = join(e.parentPath || e.path, e.name), fits = (r) => f.endsWith(r.ext) && !r.skip?.test(f); if (!e.isFile() || !(known ? fits(known) : all.some(fits))) continue;
    const st = statSync(f); if (st.mtimeMs < since || st.size > 4e8) continue;
    const raw = readFileSync(f, "utf8"), reader = known || all.find((r) => fits(r) && r.is?.(raw)) || own;
    let r, steps; try { steps = reader.steps(raw); r = count(steps); } catch { continue; } if (!r.turns) continue;
    phrases(steps, seen).forEach((n, i) => { sum.said[i] = (sum.said[i] || 0) + n; });
    for (const x of steps) { const day = String(x?.timestamp || "").slice(0, 10); if (day && !(day >= sum.from)) sum.from = day; if (day && !(day <= sum.to)) sum.to = day; }
    sum.sessions++; if (!sum.tools.includes(tool)) sum.tools.push(tool); for (const k of ["turns", "handed", "blind", "told", "again"]) sum[k] += r[k]; sum.examples.push(...r.examples);
  }
  return { sum, all };
}
const none = (sum, all, d) => (sum.turns ? `${sum.turns} requests in the last ${d} days, none with changed files that this can read.` : `No ${all.map((r) => r.name).join(" or ")} history from the last ${d} days on this computer. Another place: --dir <folder>`);

const CMD = {
  scan({ opt }) {
    const d = Number(opt.days || 30), { sum, all } = history(opt, d);
    if (opt.json) return console.log(JSON.stringify(sum, null, 2));
    const next = `Make it look every time, in this project:  ${RUN} init`;
    if (!sum.handed) return console.log(`${none(sum, all, d)}\n\nIt still works for any AI. ${next}`);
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
${badge(sum)}

Is one of them funny? It belongs in the Museum of Done:  https://github.com/Mustafeez786/asked-vs-done/tree/main/museum`);
  },
  receipt({ opt }) { // the picture to show others
    const d = Number(opt.days || 365), { sum, all } = history(opt, d); if (!sum.handed) return console.log(none(sum, all, d));
    const lines = receipt(sum, sum.tools), out = resolve(typeof opt.out === "string" ? opt.out : "ai-receipt.html");
    writeFileSync(out, page(lines)); console.log(`\n${lines.map((l) => "  " + l).join("\n")}\n\nAs a picture: open ${out} and press "Save as picture".\nNumbers only. Read on this computer, nothing was sent.`);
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
    console.log(`Ready. Now just work with your AI as you always do; it writes down what you ask for.\n\nSee what is really done, any time:  npx --yes asked-vs-done\n\nWritten: ${wrote.join(", ") || "nothing new"}; ${all.length} skills${n ? "" : " (already there)"}; .asked/asks.json`);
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
    if (opt.days !== undefined && !/^[1-9]\d?$/.test(opt.days)) die("--days 3: seen working on 3 different days before it counts"); if (opt.check !== undefined && !parseCheck(opt.check)) die(`Check not understood. Use ${Object.keys(CHECKS).map((k) => k + ":").join(", ")} (avd help)`);
    const d = load(), a = { id: Math.max(0, ...d.asks.map((x) => x.id)) + 1, text, asked: opt.date ? new Date(opt.date).toISOString() : now(), owner: opt.owner || null, check: opt.check || null, ...(opt.days ? { days: Number(opt.days) } : {}), state: opt.check ? "new" : "no-proof" };
    d.asks.push(a); save(d); console.log(line(a)); if (narrow(text, a.check)) console.log("\nNote: " + narrow(text, a.check));
  },
  prove({ pos }) { const d = load(), a = get(d, pos[0]), c = pos.slice(1).join(" "); if (!parseCheck(c)) die("Check not understood (avd help)"); (a.checks ||= []).push({ at: now(), was: a.check }); a.check = c; a.state = "new"; save(d); console.log(line(a)); if (narrow(a.text, c)) console.log("\nNote: " + narrow(a.text, c)); },
  async done({ pos, opt }) { // an agent's claim: tested on the spot, and a false one is counted
    const d = load(), a = await run(get(d, pos[0])); if (a.state !== "works") { a.falseDone = (a.falseDone || 0) + 1; if (opt.by) (a.falseBy ||= {})[opt.by] = (a.falseBy?.[opt.by] || 0) + 1; }
    save(d); console.log(line(a)); if (a.state !== "works") { console.log("Not accepted: the check does not see it."); process.exitCode = 1; }
  },
  async check({ opt }) {
    const d = load(); for (const a of d.asks) if (a.state !== "dropped") await run(a);
    d.looked = now(); save(d); const o = open(d);
    if (opt.json) console.log(JSON.stringify({ asked: d.asks.length, open: o }, null, 2));
    else { const w = d.asks.filter((a) => a.state === "works").length; console.log(`Asked ${d.asks.filter((a) => a.state !== "dropped").length}, seen working ${w}, open ${o.length}${wholes(d).map((x) => "\n" + x).join("")}${o.length ? "\n\n" + o.map(line).join("\n") : ""}`); }
    // A run that is red every day is not read. --broke: red only when something that worked stopped working.
    if (opt.broke ? o.some((a) => a.state === "broke") : o.length) process.exitCode = 1;
  },
  list({ opt }) { const d = load(), l = opt.all ? d.asks : open(d); console.log(l.length ? l.map(line).join("\n") : "Nothing open."); },
  drop({ pos, opt }) { if (typeof opt.why !== "string") die('avd drop <id> --why "<the user\'s reason>"'); const d = load(), a = get(d, pos[0]); a.state = "dropped"; a.why = opt.why; save(d); console.log(line(a)); },
  brief() { // for a session-start hook: silent when there is nothing to say
    if (!existsSync(FILE)) return; const d = load(), o = open(d), old = d.looked ? days(d.looked) : 0; if (old > 2) console.log(`Nobody has looked for ${old} days: run npx --yes asked-vs-done check before you trust the list.`); if (!o.length) return;
    console.log(`Asked but not seen working (${o.length}), oldest first. Do not call these done without running: npx --yes asked-vs-done check\n` + o.slice(0, 7).map((a) => `- #${a.id} ${a.text.slice(0, 110)} [${a.state}, ${days(a.asked)}d]`).join("\n") + (o.length > 7 ? `\n- ${o.length - 7} more: npx --yes asked-vs-done list` : ""));
  },
  museum({ opt }) { // what an AI called done, sent in by the people it happened to
    const all = readdirSync(join(HERE, "museum")).filter((f) => f !== "README.md").map((f) => exhibit(readFileSync(join(HERE, "museum", f), "utf8")));
    for (const x of opt.all ? all : [all[Math.floor(Math.random() * all.length)]]) console.log(`\n  "${x.said}"\n   ${x.truth}\n\n${x.story}\n\n  Would have caught it:  ${x.check}\n  ${x.ai}, given by @${x.by}`);
    console.log(`\nThe Museum of Done, ${all.length} exhibits. Yours: https://github.com/Mustafeez786/asked-vs-done/tree/main/museum`);
  },
  help() {
    console.log(`asked-vs-done: what you asked for, closed only by proof

  asked-vs-done                             scan; in a project that is set up: look at everything
  avd scan [--days 30]                      your own history: how often was "done" said without looking
  avd receipt [--days 365]                  the same as a till receipt, a picture to show others
  avd init                                  list, instructions and skills in this project  (--ci: a daily look on GitHub)
  avd ask "<text>" --check "<check>"        record an ask  (--owner, --date 2026-12-05; --days 3: pending until seen working on 3 days)
  avd ask "<the whole>" --parts list.md     a list: every line is its own ask (- what => check), none can hide
  avd check                                 look at the world; exit 1 while anything is open  (--json; --broke: only when something that worked stopped)
  avd done <id> [--by <agent>]              an agent's claim, tested at once; false ones are counted
  avd list [--all]     avd prove <id> "<check>"     avd drop <id> --why "<reason>"     avd brief
  avd museum [--all]                        things an AI called done, and what would have caught them

Checks
${Object.values(CHECKS).map((c) => "  " + c.help[0].padEnd(48) + c.help[1]).join("\n")}`);
  },
};
if (process.argv[1] && resolve(process.argv[1]).replace(/\\/g, "/").match(/(avd|asked-vs-done)(\.js)?$/)) {
  const [c = existsSync(join(ROOT, ".asked")) ? "check" : "scan", ...rest] = process.argv.slice(2); // no command: read only until the user says init
  await (Object.hasOwn(CMD, c) ? CMD[c] : CMD.help)(args(rest));
}
