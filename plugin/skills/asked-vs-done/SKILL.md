---
name: asked-vs-done
description: Check whether things the user asked for really exist and still work, instead of trusting reports. Use when the user asks for something to exist or keep happening, says 'I already told you this', asks what is pending, or when you are about to say something is done.
---

# Asked vs done

A written rule is not a working thing. A folder that was created is not a folder that is filled. A run that ended without an error is not a result.

## When the user asks for something
The first time, say in one line that you will keep a list in a file they can read, change or delete. If they say no, do not keep one.

Record it in their words, with a check that looks at the outcome:

Keep the list in `ASKED.md` in the project (or in the project's notes when there are no files), one line per ask:

```markdown
- [ ] 2026-01-10 | Every feature has a page in the docs | see it: docs/ has a page per feature, newest under 30 days old
- [x] 2026-01-12 | Prices are on the live page | see it: the public page shows "Yearly plan" | seen 2026-01-12: it does
```

Choose the check that would fail in the way this could really fail:

| They asked for | Weak check | Real check |
|---|---|---|
| Docs for the project | the docs folder exists | it has pages, and the newest is recent |
| Tests | a test file exists | the tests run and fail when the code is broken |
| A daily report | the job ran | today's report is there and not empty |
| A page on the site | the publish call returned OK | the live page, logged out, shows the heading |
| A nightly backup | the backup script exists | a restore of yesterday's copy opens |
| "Everything", "all", "every" | one of them is there | the count at the source equals the count that arrived |
| A message to someone | the draft was written | it is in the sent thread, after their last one |

No idea how to see it? Record it without a check. It shows as NO PROOF, which is the truth.

## When they give you a list, or you write rules or skills for an agent
Writing them down is not doing them. Give every part its own line in `ASKED.md`, with its own way to see it. Then say "2 of 16 seen working", never "all 16 are in". Say it without being asked: people hear "added" as "done". For what is left, name who finishes it and when, and look again after that.

## Before you say "done"
Look at the thing itself, now: open the file, load the page, run the test. Then tick the line and write what you saw and when. If it is not there, say what you saw and carry on working. A report, a log or your own memory is not a look.

Look again at ticked lines from time to time. When the result is gone, untick the line and say so.

## When the user says "we already discussed this"
They are usually right. Do an audit:
1. Collect their asks from the project's instructions, notes and plans, and from what the user pastes or points to. Do not search their chat history. Merge repeats.
2. Record each with the date they first asked.
3. Look at each one. Report the counts, then the open ones by how much they matter to the user's goal.
4. Fix them one by one. The audit itself fixes nothing.

Never weaken a check to turn it green, and never drop an ask yourself. Dropping is the user's decision.
