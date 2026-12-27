import { user, says, edits, runs, looksAt } from "./_steps.js";

// .aider.chat.history.md in each project (Aider 0.86)
// #### lines are what the person typed, > lines are what Aider printed, the rest is what the model wrote.
export default {
  name: "Aider",
  folder: () => process.cwd(),
  ext: ".aider.chat.history.md",
  is: (raw) => /^# aider chat started at /m.test(raw),
  steps(raw) {
    if (!/^# aider chat started at /m.test(raw) && !/^#### /m.test(raw)) return [];
    const out = [];
    let time, said = [], asked = [];
    const flushSaid = () => { const text = said.join("\n").trim(); if (text) out.push(says(text)); said = []; };
    const flushAsked = () => { if (asked.length) out.push(user(asked.join("\n"), time)); asked = []; };
    for (const line of raw.split(/\r?\n/)) {
      const started = /^# aider chat started at (.+)$/.exec(line);
      if (started) { flushAsked(); flushSaid(); time = started[1].trim(); continue; }
      if (line.startsWith("####")) {
        flushSaid();
        asked.push(line.replace(/^#### ?/, ""));
        continue;
      }
      flushAsked();
      if (line.startsWith(">")) {
        flushSaid();
        const note = line.replace(/^> ?/, "").trim();
        const edited = /^(?:Applied edit to|Creating empty file) (.+)$/.exec(note);
        const added = /^Added (.+) to the chat(?: \(read-only\))?\.$/.exec(note);
        const ran = /^Running (.+)$/.exec(note);
        if (edited) out.push(edits(edited[1]));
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
