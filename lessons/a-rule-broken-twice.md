# A rule that was broken twice is not a rule

## We asked
Follow the standing rules.

## What happened
The rule files grew to dozens of pages. The same faults came back, and each time a new rule was added.

## Why
A rule needs an agent to remember it at the right moment. Code does not.

## What works now
Each rule gets a check or is deleted.

## Check
`cmd:node checks/rules-without-a-check.js`
