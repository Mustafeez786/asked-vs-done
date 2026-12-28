import { homedir } from "node:os";
import { join } from "node:path";
import { user, says, edits, runs, looksAt } from "./_steps.js";

// Reads the Cline extension / task format (api_conversation_history.json), including Cline 2.18.
// The extension prompt storage docs list ~/.cline/data/tasks/<task>/api_conversation_history.json:
// https://github.com/cline/cline/blob/main/docs/enterprise-solutions/monitoring/prompt-storage.mdx
// Older VS Code installs can keep tasks under extension storage. The newer CLI .messages.json format is not read.
const EDIT = /^(write_to_file|replace_in_file|apply_patch|editor)$/;
const READ = /^(read_file|read_files)$/;
const textOf = (p) => p?.type === "tool_result"
  ? typeof p.content === "string" ? p.content : (Array.isArray(p.content) ? p.content.map(textOf).join("\n") : "")
  : p?.text || "";

export default {
  name: "Cline",
  folder: () => join(homedir(), ".cline", "data", "tasks"),
  ext: "api_conversation_history.json",
  is: (raw) => /^\s*\[/.test(raw) && /"role"\s*:\s*"(user|assistant)"/.test(raw.slice(0, 4000)),
  steps(raw) {
    let list;
    try { list = JSON.parse(raw); } catch { return []; }
    if (!Array.isArray(list)) return [];
    const out = [];
    for (const m of list) {
      if (!m || (m.role !== "user" && m.role !== "assistant")) continue;
      const parts = typeof m.content === "string" ? [{ type: "text", text: m.content }] : Array.isArray(m.content) ? m.content : [];
      if (m.role === "user") {
        const all = parts.map(textOf).join("\n");
        const isResult = parts.some((p) => p?.type === "tool_result") || /^\[[^\]]+\] Result:/.test(all.trimStart());
        const text = isResult ? [...all.matchAll(/<feedback>([\s\S]*?)<\/feedback>/g)].map((x) => x[1].trim()).join("\n") : all;
        if (text.trim()) out.push(user(text, m.ts || m.timestamp));
        continue;
      }
      for (const p of parts) {
        if (!p) continue;
        if (p.type === "text" && String(p.text || "").trim()) out.push(says(p.text));
        if (p.type !== "tool_use") continue;
        const input = p.input && typeof p.input === "object" ? p.input : {};
        const file = input.path || input.file_path || "";
        if (EDIT.test(p.name || "")) out.push(edits(file));
        else if (p.name === "execute_command" || p.name === "run_commands") out.push(runs(input.command || (Array.isArray(input.commands) ? input.commands.join(" && ") : "")));
        else if (p.name === "attempt_completion") out.push(says(input.result || ""));
        else if (p.name === "read_files" && Array.isArray(input.files)) {
          for (const f of input.files) if (typeof f?.path === "string" && f.path.trim()) out.push(looksAt(f.path));
        } else if (READ.test(p.name || "") && file) out.push(looksAt(file));
      }
    }
    return out;
  },
};
