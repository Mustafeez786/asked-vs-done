import { homedir } from "node:os";
import { join } from "node:path";

export default {
  name: "Claude Code",
  folder: () => join(process.env.CLAUDE_CONFIG_DIR || join(homedir(), ".claude"), "projects"),
  ext: ".jsonl",
  skip: /[\\/]subagents[\\/]/,
  steps(raw) { // its own lines are already in the form that scan counts
    const out = [];
    for (const l of raw.split("\n")) {
      if (!l) continue;
      try { out.push(JSON.parse(l)); } catch { /* a line cut off in the middle */ }
    }
    return out;
  },
};
