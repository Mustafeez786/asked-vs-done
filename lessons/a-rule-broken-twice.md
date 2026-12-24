# A rule that was broken twice is not a rule

## Asked for
Follow the project's rules.

## What goes wrong
The rules file grows with every fault, and the same faults come back.

## Why
A rule needs an agent to remember it at the right moment. Code does not.

## What works
Each rule gets a check, or it is deleted.

## Check
`cmd:node checks/rules-without-a-check.js`
