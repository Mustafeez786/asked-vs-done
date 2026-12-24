# Could not look is not a no

## Asked for
Tell me when something is broken.

## What goes wrong
The check runs in a place without a way to the thing: no internet, no login, a closed app. It reports "broken" or "not done", and somebody repairs what was fine. The other way round is worse: it finds no error and reports "all good".

## Why
A check has three answers and most have only two.

## What works
Three answers: seen working, seen not working, could not look. The third stays on the list until someone looks from a place that can.

## Check
`cmd:node checks/list-places-nobody-could-open.js`
