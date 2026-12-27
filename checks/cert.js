import { isIP } from 'node:net';
import { connect } from 'node:tls';

function parseTarget(raw) {
  const text = raw.trim();
  if (/^[a-z]+:\/\//i.test(text)) {
    const u = new URL(text);
    return { host: u.hostname, port: Number(u.port) || 443 };
  }
  const u = new URL('https://' + text);
  return { host: u.hostname.replace(/^\[|\]$/g, ''), port: Number(u.port) || 443 };
}

function fetchCert(host, port) {
  return new Promise((resolve, reject) => {
    const socket = connect({
      host,
      port,
      servername: isIP(host) ? undefined : host,
      rejectUnauthorized: false,
      timeout: 10000,
    });
    let settled = false;
    const done = (fn, value) => {
      if (settled) return;
      settled = true;
      socket.destroy();
      fn(value);
    };
    socket.once('secureConnect', () => done(resolve, socket.getPeerCertificate()));
    socket.once('timeout', () => done(reject, Object.assign(new Error('timeout'), { code: 'ETIMEDOUT' })));
    socket.once('error', err => done(reject, err));
  });
}

export default {
  options: ["min"],
  help: ["cert:example.com | min 14", "a TLS certificate with at least N days left"],
  async look({ at, min }) {
    let target;
    try {
      target = parseTarget(at);
    } catch {
      return { ok: false, saw: `invalid host "${at}"` };
    }
    let cert;
    try {
      cert = await fetchCert(target.host, target.port);
    } catch (e) {
      return { ok: false, blind: true, saw: `could not reach ${target.host}:${target.port} (${e.code || e.name})` };
    }
    if (!cert?.valid_to) return { ok: false, saw: `no certificate presented by ${target.host}:${target.port}` };
    const expiresMs = Date.parse(cert.valid_to);
    if (!Number.isFinite(expiresMs)) return { ok: false, saw: `unreadable certificate expiry "${cert.valid_to}"` };
    const daysLeft = Math.floor((expiresMs - Date.now()) / 86400e3);
    const iso = new Date(expiresMs).toISOString().slice(0, 10);
    const required = min === undefined ? 0 : Number(min);
    const ok = expiresMs > Date.now() && daysLeft >= required;
    return {
      ok,
      saw: daysLeft < 0
        ? `expired on ${iso}`
        : `expires ${iso} (${daysLeft}d left, need ${required}d)`,
    };
  },
};
