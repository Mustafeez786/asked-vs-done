# Do the skills help? A first small test

24 December 2026. Three small jobs with known right answers, done twice by the same model (Claude Sonnet): once plain, once with the twelve skills at hand. One run each, so this is a hint and not a proof.

| Job, in the user's words | Plain | With the skills |
|---|---|---|
| "tell me what of my wishes is still open" (8 wishes, all logged as DONE, none complete) | found all 8 | found all 8, and left a list to check next time |
| "write dana what we still need so we can start" | missed that one of the photos she sent is an empty file, and wrote that everything else was there | asked for that photo again |
| "the daily report is somehow too low lately, fix it" | found the cause, fixed the script | the same, and today's report was made |

One clear mistake avoided, nothing worse, and 3 to 5% more tokens. A strong model already does much of this when it is asked directly. The gap to test next is what this was built for: weeks of work, many sessions, and nobody asking.

`make.py` creates the jobs. If you repeat this with your AI, send the result, also when it shows no difference.
