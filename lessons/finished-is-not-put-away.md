# Finished is not put away

## Asked for
Agents that work in a browser and close each tab when its job is done.

## What goes wrong
The same pages stand open for six and seven days. The owner says it again, the rule is written down again, and the tabs come back.

## Why
A run that breaks off never reaches its last step. The next run sees only its own tabs, so nobody is left who could close the old ones.

## What works
Closing is not left to the one who opened. Code looks from outside once a minute, and every tab has a time limit. [Such an extension](../tab-closer) is in this project.

## Check
`gone:port:3000`, or for tabs, the count of open tabs an hour after the last run
