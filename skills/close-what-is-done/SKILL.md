---
name: close-what-is-done
description: Put away what a finished job leaves behind, such as browser tabs, servers, temporary files, branches and schedules. Use at the end of any job that opened or started something, when setting up agents that run on a schedule, and when old tabs, processes or files pile up.
---

# Close what is done

A job is not finished while the things it opened are still open. The next run cannot see them, so nobody ever closes them, and they pile up until the computer is slow or somebody works on an old page.

**While you work**
1. Look before you open. If the page, server or file is there already, use it. Many browser tools show a run only its own tabs: then stay in the one tab you have, send it to the next page, and do not open a second one.
2. Note each thing you start: tab, server, background process, temporary file, branch, schedule.
3. Close it when its job is done, not at the end of the day.

**Before you say done**
Go through the note and close each one, also after an error. Then look again and say what is left. Leave alone what was there before you, and what still holds somebody's unsaved work. Closing is not deleting: anything that cannot be brought back needs the user's yes.

**When it happens again**
A run that breaks off never reaches its last step, so a rule cannot fix this. Let code do it from outside:
- everything that is opened gets a time limit, and code closes it when the limit is over
- for Chrome tabs there is a ready extension in the `tab-closer` folder of github.com/Mustafeez786/asked-vs-done
- for servers, a stop command with a timeout; for files, one folder that is emptied by age

**When it still comes back after a fix**
Do not write the rule a third time. Ask in this order:
1. Can the agent do it at all with its own tools? Try it once.
2. Does the cleaner see everything? Compare what it counted with what is really open.
3. How often does it look? A limit of 6 hours that is checked once a day is a limit of 30 hours.
4. Is the fix installed where the fault is, or only written?

**Check that can fail**
Look for the leftover, not for the word "closed": the port no longer answers, the folder is empty, the tab list is short. With the command line tool: `gone:port:3000` or `gone:tmp/draft.html`.
