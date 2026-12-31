import { existsSync, readFileSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import { resolve } from "node:path";

const hash = (path) => createHash("sha256").update(readFileSync(path)).digest("hex");

export default {
  options: ["as"],
  help: ["same:data.db | as backup/data.db", "the copy is really the same as the original"],
  look({ at, as }, { root }) {
    if (!as) return { ok: false, saw: "say which copy to compare: same:<original> | as <copy>" };
    const original = resolve(root, at);
    const copy = resolve(root, as);
    if (!existsSync(original)) return { ok: false, saw: `${at} does not exist` };
    if (!existsSync(copy)) return { ok: false, saw: `${as} does not exist` };
    const a = statSync(original);
    const b = statSync(copy);
    if (!a.isFile()) return { ok: false, saw: `${at} is a folder, not a file` };
    if (!b.isFile()) return { ok: false, saw: `${as} is a folder, not a file` };
    if (a.size !== b.size) {
      return { ok: false, saw: `${as} is ${b.size} bytes, ${at} is ${a.size} bytes` };
    }
    if (hash(original) !== hash(copy)) {
      return { ok: false, saw: `${as} is the same size as ${at} (${a.size} bytes) but the contents differ` };
    }
    return { ok: true, saw: `${as} is the same as ${at}, ${a.size} bytes` };
  },
};
