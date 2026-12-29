// Which tabs may go. No browser in here, so every rule can be tested with plain Node.
const MIN = 60_000;
export const BLANK = /^(chrome:\/\/(newtab|new-tab-page)\/?|about:blank)$/;
const host = (url) => { try { return new URL(url).host; } catch { return ""; } };
const named = (words, url) => (words || []).findIndex((w) => w && host(url).includes(w));

// tabs: { id, url, born, lastUsed, pinned, audible, loading, watched }
// Returns [{ id, why, day }]. A tab that is not in the list stays. day = the hard limit: pinned tabs, kept sites and half-written forms go too.
export function toClose(tabs, settings, now) {
  const out = [], newest = {};
  const group = (t) => { const k = named(settings.keepOne, t.url); return k >= 0 ? `site ${k}` : `page ${t.url}`; };
  for (const t of tabs) { const g = group(t); if (!newest[g] || t.lastUsed > newest[g].lastUsed) newest[g] = t; }
  for (const t of tabs) {
    if (t.audible || t.loading || t.watched || named(settings.never, t.url) >= 0) continue;
    const g = group(t), idle = now - t.lastUsed, spare = newest[g] !== t;
    if (settings.maxHours && now - t.born >= settings.maxHours * 60 * MIN && idle >= settings.spareMinutes * MIN) { out.push({ id: t.id, why: `open for ${settings.maxHours} hours`, day: true }); continue; }
    if (t.pinned) continue;
    if (spare && idle >= settings.spareMinutes * MIN) out.push({ id: t.id, why: "a newer tab has it" });
    else if (!spare && !g.startsWith("site") && idle >= settings.minutes * MIN) out.push({ id: t.id, why: `not used for ${settings.minutes} minutes` });
  }
  return out;
}

export function clean(s, base) {
  const n = (v, d) => (Number.isFinite(+v) && +v >= 1 ? Math.min(+v, 10080) : d), words = (v) => (Array.isArray(v) ? v.map((x) => String(x).trim().toLowerCase()).filter(Boolean) : []);
  const x = { ...base, ...s };
  return { minutes: n(x.minutes, 30), spareMinutes: n(x.spareMinutes, 15), maxHours: +x.maxHours >= 1 ? Math.min(+x.maxHours, 8760) : 0, keepOne: words(x.keepOne), never: words(x.never), off: !!x.off };
}
