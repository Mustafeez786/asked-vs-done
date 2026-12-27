import { homedir } from "node:os";
import { join } from "node:path";
import { user, says, edits, runs, looksAt } from "./_steps.js";

// ~/.cline/data/tasks/<task>/api_conversation_history.json (Cline 4.1)
// The file is an Anthropic-style list of messages. Older VS Code installs may still keep tasks under the extension storage folder.
const EDIT = /^(write_to_file|replace_in_file|apply_patch|editor)$/;
const READ = /^(read_file|read_files)$/;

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
        if (parts.some((p) => p?.type === "tool_result")) continue;
        const text = parts.filter((p) => p?.type === "text").map((p) => p.text || "").join("\n");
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
        else if (READ.test(p.name || "")) out.push(looksAt(file));
      }
    }
    return out;
  },
};
