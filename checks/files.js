import { existsSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";

export default { // a folder that must not be empty: created is not filled
  options: ["contains", "newer", "min"],
  help: ["files:docs | min 3", "a folder that is really filled"],
  look({ at, newer, min = 1 }, { root, span }) {
    const folder = resolve(root, at);
    if (!existsSync(folder)) return { ok: false, saw: `${at} does not exist` };
    const filled = readdirSync(folder, { recursive: true, withFileTypes: true })
      .filter((e) => e.isFile())
      .map((e) => statSync(join(e.parentPath || e.path, e.name)))
      .filter((s) => s.size > 0 && (!newer || Date.now() - s.mtimeMs < span(newer)));
    return { ok: filled.length >= Number(min), saw: `${filled.length} file(s)${newer ? " newer than " + newer : ""}, ${min} needed` };
  },
};
