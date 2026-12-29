import test from "node:test";
import assert from "node:assert/strict";
import net from "node:net";
import port from "../../checks/port.js";

test("port: passes when a server is listening", async () => {
  const server = net.createServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port: listenPort } = server.address();
  try {
    const r = await port.look({ at: String(listenPort) }, {});
    assert.equal(r.ok, true);
    assert.match(r.saw, new RegExp(`port ${listenPort} is open`));
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test("port: passes when a server listens on the IPv6 address only", async (t) => {
  const server = net.createServer();
  const listening = await new Promise((resolve) => {
    server.once("error", () => resolve(false));
    server.listen(0, "::1", () => resolve(true));
  });
  if (!listening) {
    t.skip("this computer has no IPv6 loopback");
    return;
  }
  const { port: listenPort } = server.address();
  try {
    const r = await port.look({ at: String(listenPort) }, {});
    assert.equal(r.ok, true);
    assert.match(r.saw, new RegExp(`port ${listenPort} is open`));
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test("port: fails when nothing is listening", async () => {
  const server = net.createServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port: closedPort } = server.address();
  await new Promise((resolve) => server.close(resolve));

  const r = await port.look({ at: String(closedPort) }, {});
  assert.equal(r.ok, false);
  assert.match(r.saw, /nothing is listening|timed out/);
});

test("port: fails with a clear message for invalid port text", async () => {
  for (const bad of ["abc", "0", "70000", "-1", ""]) {
    const r = await port.look({ at: bad }, {});
    assert.equal(r.ok, false);
    assert.match(r.saw, /not a valid port number/);
  }
});
