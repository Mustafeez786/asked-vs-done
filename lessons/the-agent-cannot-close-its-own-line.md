# The one who did the work must not be the one who closes it

## We asked
Follow the plan, one item a day.

## What happened
An item was marked done in the plan. The page it described did not have the change.

## Why
The same agent wrote the page and ticked the box.

## What works now
A plan line now names the exact heading that must be on the live page. The code opens the page and closes the line itself. It caught a false line the day it was switched on.

## Check
`url:https://example.com/guide | contains What to do in the first 24 hours`
