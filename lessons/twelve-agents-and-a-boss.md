# A manager agent that reads reports manages reports

## We asked
A team that runs without the owner.

## What happened
We added a boss agent, meetings, daily ratings and a rule file for each problem. Work got slower and credit ran out earlier in the week.

## Why
Every layer read the text of the layer below. None looked at the world.

## What works now
Fewer agents, and one piece of code that lists what did not happen. Ratings went from daily to monthly and use results only.

## Check
`cmd:node checks/open-misses.js`
