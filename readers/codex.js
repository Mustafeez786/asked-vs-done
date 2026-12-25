import { homedir } from "node:os";
import { join } from "node:path";
import { user, says, edits, runs } from "./_steps.js";

// ~/.codex/sessions/**/rollout-*.jsonl
export default {
  name: "Codex",
  folder: () => join(process.env.CODEX_HOME || join(homedir(), ".codex"), "sessions"),
  ext: ".jsonl",
  is: (raw) => /"type":\s*"session_meta"/.test(raw.slice(0, 3000)), // for scan --dir, where the tool is not known
  steps(raw) {
    const out = [];
    for (const l of raw.split("\n")) {
      let d;
      try { d = JSON.parse(l); } catch { continue; }
      const p = d.payload || {};
      if (d.type === "event_msg" && p.type === "user_message") out.push(user(p.message || "", d.timestamp));
      if (d.type !== "response_item") continue;
      if (p.type === "message" && p.role === "assistant") out.push(says((p.content || []).map((c) => c.text || "").join("\n")));
      else if (/_call$/.test(p.type || "")) out.push(...call(p));
    }
    return out;
  },
};

function call(p) {
  const all = `${p.name} ${p.arguments || ""} ${p.input || ""} ${JSON.stringify(p.action || "")}`;
  if (/apply_patch|\*\*\* Begin Patch/.test(all)) return [edits(/(?:Update|Add) File: (\S+)/.exec(all.replace(/\\n/g, "\n"))?.[1])];
  if (/plan/.test(p.name || "")) return []; // a to-do list is neither a change nor a look
  let a = p.action || {};
  try { a = JSON.parse(p.arguments); } catch { /* not every call has them */ }
  const cmd = a.command ?? a.cmd;
  return [runs(Array.isArray(cmd) ? cmd[cmd.length - 1] : cmd)];
}
