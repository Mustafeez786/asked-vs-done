// Builds plugin/, the version for the Claude directory: skills only, no scripts and no hooks.
// Same skills as skills/, but the ledger is a plain ASKED.md that the assistant keeps and checks itself.
import { readdirSync, readFileSync, writeFileSync, mkdirSync, copyFileSync, rmSync } from "node:fs";
const RUN = "npx --yes github:Mustafeez786/asked-vs-done";
const LEDGER = `Keep the list in \`ASKED.md\` in the project (or in the project's notes when there are no files), one line per ask:

\`\`\`markdown
- [ ] 2026-01-10 | Every feature has a page in the docs | see it: docs/ has a page per feature, newest under 30 days old
- [x] 2026-01-12 | Prices are on the live page | see it: the public page shows "Yearly plan" | seen 2026-01-12: it does
\`\`\``;
rmSync("plugin/skills", { recursive: true, force: true });
for (const n of readdirSync("skills")) {
  let t = readFileSync(`skills/${n}/SKILL.md`, "utf8");
  t = t.replace(/```bash\nnpx [^\n]*\n```/g, LEDGER)
    .replaceAll(`\`${RUN} init\`.`, "Create `ASKED.md` (see the `asked-vs-done` skill).")
    .replaceAll(`Run \`${RUN} done <id> --by <your name>\`. If it is not accepted, say what the check saw and carry on working.`, "Look at the thing itself, now: open the file, load the page, run the test. Then tick the line and write what you saw and when. If it is not there, say what you saw and carry on working. A report, a log or your own memory is not a look.\n\nLook again at ticked lines from time to time. When the result is gone, untick the line and say so.")
    .replaceAll(`running \`${RUN} check\` and showing the user the output`, "looking at every line in `ASKED.md` and showing the user what is there and what is not")
    .replace(/`npx [^`]* ask "([^"]*)" --check "([^"]*)"`/g, (_, a, c) => `a line in \`ASKED.md\`: "${a} | see it: ${c.replace(/^\w+:/, "").replace(/ \| /g, ", ").replace(/newer (\d+)d/, "newer than $1 days").replace(/min (\d+)/, "at least $1")}"`)
    .replaceAll("Record each with `--date` of the first time they asked.", "Record each with the date they first asked.")
    .replaceAll("3. Run `check`. Report", "3. Look at each one. Report")
    .replaceAll("with `avd ask`", "as a line in `ASKED.md`")
    .replaceAll("instructions, notes, plans and past chats", "project's instructions, notes and plans, and from what the user pastes or points to. Do not search their chat history")
    .replaceAll("## When the user asks for something\n", "## When the user asks for something\nThe first time, say in one line that you will keep a list in a file they can read, change or delete. If they say no, do not keep one.\n\n")
    .replaceAll("Put one per line in a file as `- what => check` and record them with `ask \"<the whole>\" --parts <file>`.", "Give every part its own line in `ASKED.md`, with its own way to see it.")
    .replaceAll("AGENTS.md", "the project's instructions");
  if (/npx|avd |--check|--parts|past chats/.test(t)) throw new Error(`${n}: a command is left over`);
  mkdirSync(`plugin/skills/${n}`, { recursive: true }); writeFileSync(`plugin/skills/${n}/SKILL.md`, t);
}
copyFileSync("LICENSE", "plugin/LICENSE");
