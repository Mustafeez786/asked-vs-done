---
name: few-agents-many-checks
description: Decide how many agents a project needs, what should be code instead, and who checks the work. Use before creating an agent, a schedule or a team of agents, and when agents are busy but nothing moves.
---

# Few agents, many checks

More agents, a boss agent and more rules feel like progress. Every layer then reads the reports of the layer below, and nobody looks at the result. Fewer agents and an outside check work better.

**Before adding an agent, ask in this order**
1. Can code do it? A rule with a clear answer is code. It costs nothing and never forgets.
2. Can an existing agent do it in a run it already has?
3. Only then a new agent, with one job and one number that shows the job was done.

**No agent grades its own work.** The check reads the live system: the live page, the passing build, the message that arrived. An agent's log is a claim. A manager agent that reads logs is a claim about claims.

**Misses, not activity.** Once an hour, list what should have happened and did not, with the proof. A line closes only when the next check sees the result. After a day it goes to a different owner, and after two days the route must change, because trying the same thing a third time is not a plan.

**A repeated fault becomes a check, not another rule.** If a rule was broken twice, turn it into code or delete it. A rules file that no agent can read in one run is not followed.

**Nothing waits on the owner by accident.** Each question to the owner carries a default and a time. The exceptions are money, legal steps and anything that cannot be undone.
