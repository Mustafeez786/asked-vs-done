# A run that says SUCCEEDED can have done nothing

## Asked for
Something that happens on a schedule: a report, a sync, a backup, a reminder.

## What goes wrong
The job ends without an error every day, and the thing it should produce is missing. The user notices first.

## Why
The status describes the run, not the outcome.

## What works
Look at the outcome from the receiving side: the file from today, the message that arrived, the row that changed.

## Check
`file:reports/today.md | newer 1d`
