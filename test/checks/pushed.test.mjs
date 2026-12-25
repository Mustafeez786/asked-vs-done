import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import pushed from "../../checks/pushed.js";

function git(cwd, ...args) {
  execFileSync("git", args, { cwd, stdio: "ignore" });
}

async function repo() {
  const base = await mkdtemp(join(tmpdir(), "avd-pushed-"));
  const remote = join(base, "remote.git");
  const root = join(base, "work");
  git(base, "init", "--bare", "-q", remote);
  git(base, "clone", "-q", remote, root);
  git(root, "config", "user.email", "test@example.com");
  git(root, "config", "user.name", "Test");
  await writeFile(join(root, "a.txt"), "one\n");
  git(root, "add", ".");
  git(root, "commit", "-q", "-m", "one");
  git(root, "push", "-q", "-u", "origin", "HEAD");
  return root;
}

test("pushed: clean and pushed is green", async () => {
  const root = await repo();
  assert.equal((await pushed.look({}, { root })).ok, true);
});

test("pushed: uncommitted file is red with a count", async () => {
  const root = await repo();
  await writeFile(join(root, "b.txt"), "two\n");
  const result = await pushed.look({}, { root });
  assert.equal(result.ok, false);
  assert.match(result.saw, /1 uncommitted file/);
});

test("pushed: unpushed commit is red with a count", async () => {
  const root = await repo();
  await writeFile(join(root, "a.txt"), "changed\n");
  git(root, "commit", "-q", "-am", "two");
  const result = await pushed.look({}, { root });
  assert.equal(result.ok, false);
  assert.match(result.saw, /1 commit not on upstream/);
});

test("pushed: not a git repository is red, not a crash", async () => {
  const root = await mkdtemp(join(tmpdir(), "avd-nogit-"));
  const result = await pushed.look({}, { root });
  assert.equal(result.ok, false);
  assert.match(result.saw, /not a git repository/);
});
