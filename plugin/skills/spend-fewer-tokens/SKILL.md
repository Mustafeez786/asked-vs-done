---
name: spend-fewer-tokens
description: Get the same result with less AI credit. Use when the limit is reached early, before a long or repeated job, when setting up scheduled agents, or when the user asks how to save tokens or credit.
---

# Spend fewer tokens

Credit is lost less in the answers than in what is read again and again. In a long chat everything that came before is read once more at every step.

## Look where it goes first
Use the usage view of the tool, if it has one, and name the biggest part: instructions and tool lists, files read, browser and screenshots, tool results, or answers. Cut the biggest part first. Do not guess.

## The big savings, in this order
1. **Do not use a model at all.** Counting, copying, comparing, dates, checks, reminders: write the script once and let it run.
2. **Connector or API instead of browser.** See `best-tool-first`. Text instead of screenshots.
3. **Read a part, not the whole.** Search for the line, then read around it. Never read the same file twice in one run.
4. **Save big results to a file** and look at the few lines you need. Do not print a thousand rows into the chat.
5. **A short card instead of the history.** See `one-look-recall`.
6. **New subject, new chat.** Before you leave a long one, write ten lines: the aim, what is decided, what is open, where the files are.
7. **Short standing instructions.** They are read at every step. Move what is rarely needed into a skill or a file that is opened on demand. Switch off connectors and plugins this project does not use.
8. **The right model for the job.** Small model for sorting and first drafts, the strongest one for decisions and for what an outsider will read.
9. **Fewer scheduled runs.** Let plain code look whether there is something to do, and start an agent only then.
10. **Do several steps in one call** when they do not depend on each other.

## Do not save here
- on reading what a decision stands on
- on checking the result. Doing the work twice costs more than looking once
- by a weaker model for something that cannot be undone

## Show it
Compare the same job before and after: tokens or percent of the limit, and whether the result was as good. Keep the change only if both hold. Never state a saving you did not measure.
