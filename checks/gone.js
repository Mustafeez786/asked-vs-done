import { existsSync } from "node:fs";
import { resolve } from "node:path";
import port from "./port.js";

export default {
  help: ["gone:tmp/draft.html", "a leftover is really away: a file, a folder, or gone:port:3000 for a server"],
  async look({ at }, { root }) {
    const what = String(at ?? "").trim(), p = /^port:(.*)$/.exec(what);
    if (!what) return { ok: false, saw: "say what should be gone" };
    if (!p) return existsSync(resolve(root, what)) ? { ok: false, saw: `${what} is still there` } : { ok: true, saw: `${what} is gone` };
    const r = await port.look({ at: p[1] }, { root });
    if (r.ok) return { ok: false, saw: `port ${p[1]} is still open` };
    if (/timed out/.test(r.saw)) return { ok: false, blind: true, saw: r.saw };
    return /nothing is listening/.test(r.saw) ? { ok: true, saw: r.saw } : { ok: false, saw: r.saw };
  },
};
