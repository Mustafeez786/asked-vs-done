import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, resolve } from "node:path";

const LINK_RE = /\]\(\s*(<[^>]+>|(?:[^()\s]|\([^()\s]*\))+)[^)]*\)/g;
const CODE_RE = /^[ \t]*(```|~~~)[\s\S]*?^[ \t]*\1|`[^`\n]+`/gm;
const SCHEME_RE = /^[a-zA-Z][a-zA-Z0-9+.-]*:/;

function extractTarget(raw) {
  let s = raw.trim();
  if (!s) return "";
  if (s.startsWith("<")) {
    const end = s.indexOf(">");
    if (end > 1) s = s.slice(1, end).trim();
  } else {
    s = s.split(/\s+/)[0];
  }
  return s;
}

function localTargets(markdown) {
  const targets = [];
  for (const match of markdown.replace(CODE_RE, "").matchAll(LINK_RE)) {
    const raw = extractTarget(match[1]);
    if (!raw || raw.startsWith("#") || raw.startsWith("//") || SCHEME_RE.test(raw)) continue;
    const withoutFrag = raw.split("#")[0].split("?")[0];
    if (!withoutFrag) continue;
    let decoded = withoutFrag;
    try {
      decoded = decodeURIComponent(withoutFrag);
    } catch {
      // keep raw path when percent-encoding is malformed
    }
    targets.push({ raw, pathPart: decoded });
  }
  return targets;
}

export default {
  help: ["links:README.md", "every local link and image in a Markdown file exists"],
  look({ at }, { root }) {
    const filePath = resolve(root, at);
    if (!existsSync(filePath)) return { ok: false, saw: `${at} does not exist` };
    if (!statSync(filePath).isFile()) return { ok: false, saw: `${at} is a folder, expected a file` };

    const baseDir = dirname(filePath);
    const content = readFileSync(filePath, "utf8");
    const targets = localTargets(content);
    if (!targets.length) return { ok: true, saw: `no local links in ${at}` };

    const missing = [];
    for (const { raw, pathPart } of targets) {
      const resolved = pathPart.startsWith("/") ? resolve(root, "." + pathPart) : resolve(baseDir, pathPart);
      if (!existsSync(resolved)) missing.push(raw);
    }

    if (missing.length) {
      const shown = missing.slice(0, 5).join(", ");
      const extra = missing.length > 5 ? ` (+${missing.length - 5} more)` : "";
      return { ok: false, saw: `${missing.length} broken link(s) in ${at}: ${shown}${extra}` };
    }

    return { ok: true, saw: `${targets.length} local link(s) in ${at}, all exist` };
  },
};
