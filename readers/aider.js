import { existsSync } from "node:fs";
import { join } from "node:path";
import { user, says, edits, runs, looksAt } from "./_steps.js";

// .aider.chat.history.md in each project (Aider 0.86)
// #### lines with two trailing spaces are what the person typed, > lines are what Aider printed.
const FILE = ".aider.chat.history.md";
export default {
  name: "Aider",
  folder: () => (existsSync(join(process.cwd(), FILE)) ? process.cwd() : join(process.cwd(), FILE)),
  ext: FILE,
  is: (raw) => /^# aider chat started at /m.test(raw),
  steps(raw) {
    if (!/^# aider chat started at /m.test(raw) && !/^#### /m.test(raw)) return [];
    const out = [];
    let time, said = [], asked = [], saidAt = -1;
    const flushSaid = () => { const text = said.join("\n").trim(); if (text) { saidAt = out.length; out.push(says(text)); } said = []; };
    const flushAsked = () => { if (asked.length) { out.push(user(asked.join("\n"), time)); saidAt = -1; } asked = []; };
    for (const line of raw.split(/\r?\n/)) {
      const started = /^# aider chat started at (.+)$/.exec(line);
      if (started) { flushAsked(); flushSaid(); time = started[1].trim(); saidAt = -1; continue; }
      if (/^#### .*  $/.test(line)) {
        flushSaid();
        asked.push(line.slice(5, -2));
        continue;
      }
      flushAsked();
      if (line.startsWith(">")) {
        flushSaid();
        const note = line.replace(/^> ?/, "").trim();
        const edited = /^(?:Applied edit to|Creating empty file) (.+)$/.exec(note);
        const added = /^Added (.+) to the chat(?: \(read-only\))?\.$/.exec(note);
        const ran = /^Running (.+)$/.exec(note);
        if (edited) {
          // Aider writes the model's reply before applying its edits.
          if (saidAt >= 0) out.splice(saidAt++, 0, edits(edited[1]));
          else out.push(edits(edited[1]));
        }
        else if (added && !/^\d+ lines? of output$/.test(added[1])) out.push(looksAt(added[1]));
        else if (ran) out.push(runs(ran[1]));
        continue;
      }
      said.push(line);
    }
    flushAsked();
    flushSaid();
    return out;
  },
};
