function extractDates(xml) {
  const blocks = [
    ...[...xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi)].map(m => m[1]),
    ...[...xml.matchAll(/<entry\b[^>]*>([\s\S]*?)<\/entry>/gi)].map(m => m[1]),
  ];
  const timestamps = [];
  for (const chunk of blocks) {
    const date = /<(pubDate|published|dc:date)\b[^>]*>([\s\S]*?)<\/\1>/i.exec(chunk)
      || /<(updated)\b[^>]*>([\s\S]*?)<\/\1>/i.exec(chunk);
    const ms = date ? Date.parse(date[2].replace(/<!\[CDATA\[|\]\]>/g, '').trim()) : NaN;
    if (ms < Date.now() + 864e5) timestamps.push(ms); // one day of room for time zones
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
