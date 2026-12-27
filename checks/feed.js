function extractDates(xml) {
  const blocks = [
    ...[...xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi)].map(m => m[1]),
    ...[...xml.matchAll(/<entry\b[^>]*>([\s\S]*?)<\/entry>/gi)].map(m => m[1]),
  ];
  const sources = blocks.length ? blocks : [xml];
  const timestamps = [];
  for (const chunk of sources) {
    for (const match of chunk.matchAll(/<(?:pubDate|published|updated|dc:date)\b[^>]*>([\s\S]*?)<\/(?:pubDate|published|updated|dc:date)>/gi)) {
      const raw = match[1].replace(/<!\[CDATA\[|\]\]>/g, '').trim();
      const ms = Date.parse(raw);
      if (Number.isFinite(ms)) timestamps.push(ms);
    }
  }
  return timestamps;
}

export default {
  options: ["newer"],
  help: ["feed:https://example.com/feed.xml | newer 7d", "an RSS or Atom feed with a recent entry"],
  async look({ at, newer }, { span }) {
    let r;
    try {
      r = await fetch(at, { signal: AbortSignal.timeout(20000), headers: { "user-agent": "asked-vs-done" } });
    } catch (e) {
      return { ok: false, blind: true, saw: `could not open feed (${e.cause?.code || e.name}): the site is down, or there is no way to it from here` };
    }
    if (!r.ok) return { ok: false, saw: `HTTP ${r.status}` };
    const xml = await r.text();
    const dates = extractDates(xml);
    if (!dates.length) return { ok: false, saw: "no entry dates found in feed" };
    const newest = Math.max(...dates);
    const iso = new Date(newest).toISOString().slice(0, 10);
    if (!newer) return { ok: true, saw: `newest entry ${iso}` };
    const age = Date.now() - newest;
    const limit = span(newer);
    const ok = age <= limit;
    return {
      ok,
      saw: ok ? `newest entry ${iso} (within ${newer})` : `newest entry ${iso} (older than ${newer})`,
    };
  },
};
