---
name: asked-vs-done
description: Check whether things the user asked for really exist and still work, instead of trusting reports. Use when the user asks for something to exist or keep happening, says 'I already told you this', asks what is pending, or when you are about to say something is done.
---

# Asked vs done

A written rule is not a working thing. A folder that was created is not a folder that is filled. A run that ended without an error is not a result.

## When the user asks for something
Record it in their words, with a check that looks at the outcome:

```bash
npx --yes asked-vs-done ask "Every feature has a page in the docs" --check "files:docs | min 5 | newer 30d"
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
Writing them down is not doing them. Put one per line in a file as `- what => check` and record them with `ask "<the whole>" --parts <file>`. Then say "2 of 16 seen working", never "all 16 are in". Say it without being asked: people hear "added" as "done". For what is left, name who finishes it and when, and look again after that.

## Before you say "done"
Run `npx --yes asked-vs-done done <id> --by <your name>`. If it is not accepted, say what the check saw and carry on working.

## Live is not proven
A change that was deployed and passed its tests is LIVE. It is still pending until it has done its job for real people.
- Before it goes live, replay one real day through it: what would the user have seen this morning, after what happened last night? Use yesterday's true data, not an example you made up.
- Record it with `--days 3`. It stays LIVE ONLY until it was seen working on three different days; one bad look starts the count again.
- When you report, say which of the three it is: asked, live, proven. Never call the second one done.
- A list of open things is compared with what was finished since it was written, every time before it is shown.

## When the user says "we already discussed this"
They are usually right. Do an audit:
1. Collect their asks from the instructions, notes, plans and past chats. Merge repeats.
2. Record each with `--date` of the first time they asked.
3. Run `check`. Report the counts, then the open ones by how much they matter to the user's goal.
4. Fix them one by one. The audit itself fixes nothing.

Never weaken a check to turn it green, and never drop an ask yourself. Dropping is the user's decision.
