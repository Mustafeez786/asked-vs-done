# A guard that cannot see reports that all is well

## Asked for
Before opening a page, look whether it is open already and use that tab. Clean up what is left over.

## What goes wrong
The order was given many times, written into every agent's rules, and a cleaning script ran for weeks. Double tabs came back each time. Nothing reported a fault.

## Why
Three faults hid behind one symptom:
1. The rule asked for something the agents could not do. Their browser tool shows each run only its own tabs. "Look at all open tabs first" cannot be obeyed, however often it is repeated.
2. The cleaner knew a tab by its Close button. In a narrow window Chrome draws that button on the front tab only. The cleaner saw 3 tabs where 14 entries stood in the tab bars, closed almost nothing, and its log stayed clean.
3. A time limit is only as good as the clock that looks at it. "Close after 6 hours", looked at once a day, means 24 to 30 hours.

A better tool had been written. It lay in a repository and was never installed on the computer with the problem.

## What works
- Before a rule is repeated, try it once with the agent's own tools. If the tool cannot do it, the rule goes and code takes the job.
- A guard writes down how much it could see, next to how much is there. A large difference is an alarm, not a quiet day.
- Look at least four times within any time limit.
- A fix counts from the moment it is seen working at the place of the fault.

## Check
`cmd:node checks/guard-sees-as-many-as-there-are.js`
