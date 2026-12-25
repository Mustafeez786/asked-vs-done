export default {
  options: ["contains"],
  help: ["url:https://example.com/page | contains Price", "a page that is live and says it"],
  async look({ at, contains }) {
    let r;
    try {
      r = await fetch(at, { signal: AbortSignal.timeout(20000), headers: { "user-agent": "asked-vs-done" } });
    } catch (e) {
      return { ok: false, blind: true, saw: `could not open it (${e.cause?.code || e.name}): the site is down, or there is no way to it from here` };
    }
    if (!r.ok) return { ok: false, saw: `HTTP ${r.status}` };
    if (!contains) return { ok: true, saw: `HTTP ${r.status}` };
    const there = (await r.text()).includes(contains);
    return { ok: there, saw: there ? `"${contains}" is on the page` : `page opens, "${contains}" is not on it` };
  },
};
