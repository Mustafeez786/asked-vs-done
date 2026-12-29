import net from "node:net";

const TIMEOUT_MS = 2000;
const HOSTS = ["127.0.0.1", "::1"];

function parsePort(raw) {
  const s = String(raw ?? "").trim();
  if (!/^\d+$/.test(s)) return null;
  const n = Number(s);
  if (n < 1 || n > 65535) return null;
  return n;
}

// A dev server on localhost may listen on the IPv4 address, on the IPv6 one, or on both.
function knock(host, port) {
  return new Promise((resolve) => {
    const socket = net.createConnection({ host, port });
    let settled = false;
    const done = (result) => {
      if (settled) return;
      settled = true;
      socket.destroy();
      resolve(result);
    };

    socket.setTimeout(TIMEOUT_MS);
    socket.once("connect", () => done("open"));
    socket.once("timeout", () => done("timeout"));
    socket.once("error", () => done("closed"));
  });
}

export default {
  help: ["port:3000", "something on this computer is accepting connections on a TCP port"],
  async look({ at }) {
    const port = parsePort(at);
    if (port === null) {
      return { ok: false, saw: `"${at}" is not a valid port number (expected 1-65535)` };
    }

    const seen = await Promise.all(HOSTS.map((host) => knock(host, port)));
    if (seen.includes("open")) return { ok: true, saw: `port ${port} is open` };
    if (seen.includes("timeout")) return { ok: false, saw: `port ${port} timed out after ${TIMEOUT_MS}ms` };
    return { ok: false, saw: `nothing is listening on port ${port}` };
  },
};
