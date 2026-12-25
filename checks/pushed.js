// `pushed:` - the work is committed and pushed, not only on this computer.
// It reads git only; it never fetches, commits or pushes.
import { execFile } from "node:child_process";
import { join } from "node:path";

function git(root, args) {
  return new Promise((resolve) => {
    execFile("git", args, { cwd: root, timeout: 15000 }, (error, stdout) => {
      resolve(error ? null : stdout);
    });
  });
}

const count = (text) => text.split("\n").filter(Boolean).length;

export default {
  options: [],
  help: ["pushed:", "the work is committed and pushed, with nothing left only on this computer"],
  async look(claim, { root }) {
    const at = claim.at ? join(root, claim.at) : root;
    const status = await git(at, ["status", "--porcelain"]);
    if (status === null) {
      return { ok: false, saw: "not a git repository (or git is not available)" };
    }
    const dirty = count(status);
    let ahead = await git(at, ["rev-list", "--count", "@{upstream}..HEAD"]);
    let upstream = "upstream";
    if (ahead === null) {
      // No upstream configured: count commits no remote branch contains.
      ahead = await git(at, ["rev-list", "--count", "HEAD", "--not", "--remotes"]);
      upstream = "any remote branch";
    }
    if (ahead === null) {
      // Both counts failed (e.g. no commits yet): we cannot tell, so do not
      // report a clean, fully pushed tree.
      return { ok: false, saw: "could not count unpushed commits" };
    }
    const unpushed = Number(ahead.trim()) || 0;
    if (dirty === 0 && unpushed === 0) {
      return { ok: true, saw: "clean tree, nothing unpushed" };
    }
    const parts = [];
    if (dirty) parts.push(dirty + " uncommitted file" + (dirty === 1 ? "" : "s"));
    if (unpushed) {
      parts.push(
        unpushed + " commit" + (unpushed === 1 ? "" : "s") + " not on " + upstream,
      );
    }
    return { ok: false, saw: parts.join(", ") };
  },
};
