import test from "node:test";
import assert from "node:assert/strict";
import net from "node:net";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import gone from "../../checks/gone.js";

test("gone: fails while the file is there, passes when it is away", async () => {
  const root = mkdtempSync(join(tmpdir(), "avd-"));
  writeFileSync(join(root, "draft.html"), "x");
  assert.equal((await gone.look({ at: "draft.html" }, { root })).ok, false);
  rmSync(join(root, "draft.html"));
  assert.equal((await gone.look({ at: "draft.html" }, { root })).ok, true);
  rmSync(root, { recursive: true });
});
test("gone: fails while a server runs, passes when it has stopped", async () => {
  const server = net.createServer();
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const at = `port:${server.address().port}`;
  assert.equal((await gone.look({ at }, {})).ok, false);
  await new Promise((r) => server.close(r));
  assert.equal((await gone.look({ at }, {})).ok, true);
});
test("gone: nothing named or a wrong port is not a pass", async () => {
  for (const at of ["", "port:abc", "port:0"]) assert.equal((await gone.look({ at }, { root: "." })).ok, false);
});
