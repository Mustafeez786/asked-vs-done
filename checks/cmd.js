import { spawnSync } from "node:child_process";

export default {
  raw: true, // the whole rest is the command, " | " is a pipe and not an option
  help: ["cmd:npm test", "any command; exit 0 means seen"],
  look({ at }, { root }) {
    const r = spawnSync(at, { shell: true, cwd: root, encoding: "utf8", timeout: 60000 });
    const last = `${r.stdout || ""}${r.stderr || ""}`.trim().split("\n").pop().slice(0, 160);
    return { ok: r.status === 0, saw: r.error ? String(r.error.message) : `exit ${r.status}${last ? ": " + last : ""}` };
  },
};
