# Live is not proven

## Asked for
A short message every morning with the things that wait for the owner.

## What goes wrong
It was built, tested and put live the same evening. During the night one of the listed things was finished, and the work was logged in another place. At eight in the morning the message told the owner to do what he had done himself seven hours before. He found the fault, not the system.

## Why
The test used a made-up list, where nothing changes between writing and sending. Real days are different: work happens at night, two places keep the same fact, somebody forgets to clear a line. And once it was live, everybody called it done, so nobody looked at the first real message.

## What works
- Replay a real day before going live: last night's true events, this morning's message. Read it as the owner would.
- Keep three words apart: asked, live, proven. Only the third one closes the line.
- Count real uses on different days. A bad day starts the count again.
- Never send a stored list as it is. Compare it with the log of finished work first; newer work on the same matter takes the line off and sends somebody to look.
- Name what would make the change useless, and let code look for that too.

## Check
`cmd:node replay-last-night.js` exits with an error when the list names something the log says is finished. Record it with `--days 3`: it stays LIVE ONLY until it held on three different days.
