# A manager agent that reads reports manages reports

## Asked for
A team of agents that runs by itself.

## What goes wrong
A boss agent, meetings and ratings are added. Work gets slower and the credit runs out sooner.

## Why
Every layer reads the text of the layer below. None looks at the world.

## What works
Fewer agents, and one piece of code that lists what did not happen.

## Check
`cmd:node checks/open-misses.js`
