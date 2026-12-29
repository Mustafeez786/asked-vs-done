const $ = (id) => document.getElementById(id), lines = (id) => $(id).value.split("\n").map((x) => x.trim()).filter(Boolean);
const row = (title, note, url) => { const li = document.createElement("li"), t = document.createElement(url ? "a" : "span"), s = document.createElement("small"); t.textContent = title || url || "(no title)"; if (url) { t.href = "#"; t.onclick = (e) => { e.preventDefault(); chrome.tabs.create({ url }); }; } s.textContent = note; li.append(t, s); return li; };
const s = await chrome.runtime.sendMessage("settings"), { log = [], last } = await chrome.storage.local.get(["log", "last"]);
$("on").checked = !s.off; $("minutes").value = s.minutes; $("maxHours").value = s.maxHours; $("keepOne").value = s.keepOne.join("\n"); $("never").value = s.never.join("\n");
$("now").textContent = last ? `${last.open} open at the last look, ${new Date(last.at).toLocaleTimeString()}.` : "First look within a minute.";
$("keep").append(...(last?.keep.length ? last.keep.map((k) => row(k.title, k.why)) : [row("Nothing", "")]));
$("log").append(...(log.length ? log.map((c) => row(c.title, `${new Date(c.at).toLocaleString()}, ${c.why}`, c.url)) : [row("Nothing yet", "")]));
for (const id of ["on", "minutes", "maxHours", "keepOne", "never"]) $(id).onchange = () => chrome.storage.local.set({ settings: { ...s, off: !$("on").checked, minutes: $("minutes").value, spareMinutes: Math.min(s.spareMinutes, +$("minutes").value || 30), maxHours: $("maxHours").value, keepOne: lines("keepOne"), never: lines("never") } });
