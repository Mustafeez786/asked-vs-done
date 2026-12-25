import { existsSync, readFileSync, statSync } from "node:fs";
import { resolve } from "node:path";

export default {
  options: ["contains", "newer", "min"],
  help: ["file:report.md | newer 1d | contains Total", "a file that exists, is not empty, is fresh"],
  look({ at, contains, newer }, { root, span }) {
    const path = resolve(root, at);
    if (!existsSync(path)) return { ok: false, saw: `${at} does not exist` };
    const s = statSync(path);
    if (!s.isFile()) return { ok: false, saw: `${at} is a folder, use files:` };
    if (!s.size) return { ok: false, saw: `${at} is empty` };
    if (newer && Date.now() - s.mtimeMs > span(newer)) {
      return { ok: false, saw: `last changed ${new Date(s.mtimeMs).toISOString().slice(0, 16)}, older than ${newer}` };
    }
    if (contains && !readFileSync(path, "utf8").includes(contains)) return { ok: false, saw: `"${contains}" is not in ${at}` };
    return { ok: true, saw: `${at}, ${s.size} bytes` };
  },
};
