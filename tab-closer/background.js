import { toClose, clean, BLANK } from "./rules.js";

const base = fetch(chrome.runtime.getURL("settings.json")).then((r) => r.json());
const settings = async () => clean((await chrome.storage.local.get("settings")).settings, await base);

// When a tab was first seen, and when it was last used: opened, sent to another page, or looked at by a person who is there.
let line = Promise.resolve();
const change = (f) => (line = line.then(async () => { const { used = {}, born = {} } = await chrome.storage.session.get(["used", "born"]); f(used, born); await chrome.storage.session.set({ used, born }); }).catch(() => {}));
const touch = (id) => change((u, b) => { u[id] = Date.now(); b[id] ||= Date.now(); });
chrome.tabs.onCreated.addListener((t) => touch(t.id));
chrome.tabs.onUpdated.addListener((id, c) => { if (c.url || c.status === "loading") touch(id); });
chrome.tabs.onActivated.addListener(({ tabId }) => touch(tabId));
chrome.tabs.onRemoved.addListener((id) => change((u, b) => { delete u[id]; delete b[id]; }));

// Runs inside the page: is there something typed or attached that would be lost?
function written() {
  const look = (root) => {
    for (const e of root.querySelectorAll("*")) {
      if (e.shadowRoot && look(e.shadowRoot)) return true;
      if (e.isContentEditable && e.getAttribute("contenteditable") !== null && e.textContent.trim()) return true;
      if (e.tagName === "TEXTAREA" && e.value.trim() && e.value !== e.defaultValue) return true;
      if (e.tagName === "INPUT" && (e.type === "file" ? e.files.length : /^(text|email|tel|url|number|password|date)$/.test(e.type) && e.value.trim() && e.value !== e.defaultValue)) return true;
    }
    return false;
  };
  return look(document);
}

// true = something is written, false = nothing, null = could not look
async function form(tab) {
  if (BLANK.test(tab.url) || tab.discarded || /^chrome(-error)?:/.test(tab.url)) return false;
  const slow = new Promise((r) => setTimeout(r, 4000, null));
  const look = chrome.scripting.executeScript({ target: { tabId: tab.id, allFrames: true }, func: written })
    .then((r) => (r.length ? r.some((x) => x.result === true) : null)).catch(() => null);
  return Promise.race([look, slow]);
}

// Some pages answer a close with "Leave site?" and then hang there. We have looked for unsaved text already, so the question is switched off first.
const quiet = (id) => Promise.race([new Promise((r) => setTimeout(r, 3000)), chrome.scripting.executeScript({ target: { tabId: id, allFrames: true }, world: "MAIN", injectImmediately: true,
  func: () => addEventListener("beforeunload", (e) => e.stopImmediatePropagation(), true) }).catch(() => {})]);
const gone = (id) => chrome.tabs.get(id).then(() => false, () => true);
async function close(id) {
  await quiet(id);
  for (let i = 0; i < 2; i++) {
    await Promise.race([chrome.tabs.remove(id).catch(() => {}), new Promise((r) => setTimeout(r, 3000))]);
    if (await gone(id)) return true;
  }
  return false;
}

let busy = false;
async function round() {
  if (busy) return; busy = true;
  try {
    const s = await settings();
    if (s.off) return;
    const now = Date.now(), all = await chrome.tabs.query({}), keep = [];
    await change((_, b) => { for (const t of all) b[t.id] ||= now; });
    const { used = {}, born = {} } = await chrome.storage.session.get(["used", "born"]), { since = 0 } = await chrome.storage.local.get("since");
    const focus = await chrome.windows.getLastFocused().catch(() => null), here = (await chrome.idle.queryState(300)) === "active";
    const seen = all.map((t) => ({ id: t.id, born: born[t.id] || now, url: t.url || t.pendingUrl || "", pinned: t.pinned, audible: t.audible, loading: t.status === "loading" && now - (used[t.id] || 0) < 300_000,
      watched: here && t.active && focus?.focused && t.windowId === focus.id, lastUsed: Math.max(used[t.id] || 0, t.lastAccessed || 0, since) }));
    for (const t of seen) if (t.watched) touch(t.id);
    let left = all.length; const closed = [];
    for (const { id, why, day } of toClose(seen, s, now)) {
      const tab = await chrome.tabs.get(id).catch(() => null);
      if (!tab) { left--; continue; }
      const has = day ? false : await form(tab);
      if (has !== false) { keep.push({ title: tab.title, why: has ? "something is written in it" : "could not look inside" }); continue; }
      if (left === 1) { if (BLANK.test(tab.url)) continue; await chrome.tabs.create({}); left++; } // the browser itself stays open
      if (!(await close(id))) { keep.push({ title: tab.title, why: "it would not close" }); continue; }
      left--;
      if (!BLANK.test(tab.url)) closed.push({ at: now, title: tab.title, url: tab.url, why });
    }
    const { log = [] } = await chrome.storage.local.get("log");
    await chrome.storage.local.set({ log: [...closed.reverse(), ...log].slice(0, 100), last: { at: now, open: left, keep } });
  } finally { busy = false; }
}

chrome.runtime.onInstalled.addListener(async ({ reason }) => { if (reason === "install") await chrome.storage.local.set({ since: Date.now() }); }); // tabs that are open already get the full time first
chrome.alarms.get("round").then((a) => a || chrome.alarms.create("round", { periodInMinutes: 1 }));
chrome.alarms.onAlarm.addListener(round);
chrome.runtime.onMessage.addListener((m, _, answer) => { if (m === "round") { round().then(() => answer(true)); return true; } if (m === "settings") { settings().then(answer); return true; } });
