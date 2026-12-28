# A check can be smaller than the ask

## Asked for
"Back up everything, every night, in two places."

## What goes wrong
The ask was recorded, and its check was green for days. The check looked whether last night's backup had one certain file and whether that file was not empty. It had. Hundreds of documents were never in the backup, and nothing said so. The person found it himself, two weeks later.

## Why
- The check proved that *a* backup ran, not that *everything* was in it. "Everything" and "all" are numbers, and nobody had counted.
- The plan had six steps. Four were done, it was called live, and the other two had no line of their own.
- Another agent wrote "97% full" every morning. A true sentence in a log does not fix anything.
- The daily check was red for other reasons on three days in a row. Always red reads the same as always green: nobody opens it.

## What works
- For "all", "every" and "everything", count both sides: how many there are at the source, how many arrived. Let new things be included by themselves and name the exceptions, not the other way round.
- One line for each step of a plan. "Live" closes only its own line.
- Send what is open to the list the workers already work from. A red mark on a page nobody visits is not an alarm.
- When you repair it, also repair the check. Otherwise the same gap comes back green.

## Limits
Counting shows that nothing is missing, not that each copy is right. Open one of them now and then.

## Check
`cmd:test $(ls backup/docs | wc -l) -ge $(ls docs | wc -l)`
