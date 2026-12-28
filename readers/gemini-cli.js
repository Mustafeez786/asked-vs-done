import { homedir } from "node:os";
import { join } from "node:path";
import { user, says, edits, runs, looksAt } from "./_steps.js";

// ~/.gemini/tmp/<project>/chats/session-*.jsonl (Gemini CLI 0.74)
// Each line is a JSON record. A message has type user or gemini; tool calls sit on the gemini message.
const EDIT = /^(write_file|replace)$/;
const READ = /^(read_file|read_many_files)$/;

const textOf = (content) => {
  if (typeof content === "string") return content;
  if (!Array.isArray(content)) return "";
  return content.map((p) => (typeof p === "string" ? p : p?.text || "")).join("");
};

export default {
  name: "Gemini CLI",
  folder: () => join(homedir(), ".gemini", "tmp"),
  ext: ".jsonl",
  is: (raw) => /"sessionId"\s*:/.test(raw.slice(0, 2000)) && /"projectHash"\s*:/.test(raw.slice(0, 2000)),
  steps(raw) {
    const out = [];
    for (const line of raw.split(/\r?\n/)) {
      if (!line.trim()) continue;
      let d;
      try { d = JSON.parse(line); } catch { continue; }
      if (!d || typeof d !== "object" || d.$set || d.$patch || d.$rewindTo) continue;
      if (d.kind === "subagent") return []; // the AI asked here, not the person
      if (d.type === "user") {
        const text = textOf(d.content);
        if (text.trim()) out.push(user(text, d.timestamp));
        continue;
      }
      if (d.type !== "gemini") continue;
      for (const call of Array.isArray(d.toolCalls) ? d.toolCalls : []) {
        const args = call?.args && typeof call.args === "object" ? call.args : {};
        const file = args.file_path || args.path || "";
        if (EDIT.test(call?.name || "")) {
          if (!/^(cancelled|error)$/.test(call.status || "")) out.push(edits(file));
        }
        else if (call?.name === "run_shell_command") out.push(runs(args.command || ""));
        else if (READ.test(call?.name || "")) out.push(looksAt(file));
      }
      const text = textOf(d.content);
      if (text.trim()) out.push(says(text));
    }
    return out;
  },
};
