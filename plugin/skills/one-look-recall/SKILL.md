---
name: one-look-recall
description: Give each agent a short card per topic and only what changed since it last looked, instead of re-reading long files. Use when agents re-read the same documents every run, credit runs out early, or a topic has a long history.
---

# One-look recall

A person who knows a subject does not re-read the file. They remember where it stands and ask what is new. Give agents the same.

**The card** (under about 1,500 characters), built by code from your records:
- where it stands and the next step, with its owner and date
- the last thing the user said, the last thing that was done, the last answer from outside
- what must never be asked or done, what is really missing
- the address of the full folder

**Only what is new.** Store, per agent and topic, the number of the last log line it was shown. Next time show only later lines. If there are none, answer "Nothing new since you last looked. Do not read more." That sentence saves more credit than any prompt trimming.

**The full history** is one call away, by date, for the rare time it is needed.

Build the card with code, not with a model. It is then free, the same every time, and cannot invent a fact. Test that two agents have separate memories, and that a new event shows once and only once.
