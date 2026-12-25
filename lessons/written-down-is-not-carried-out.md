# Written down is not carried out

## Asked for
Sixteen working rules for an agent that looks after a website, each one to be followed every day.

## What goes wrong
All sixteen were written into the agent's instructions, neatly, and the report said so. The owner heard "all sixteen are in" and took it as "all sixteen are done". When code looked at the live site, two of sixteen could be seen. Five were plainly not done, and nine could not be seen at all, because nobody had said what proof would look like.

## Why
Writing a rule feels like finishing it, for the agent and for the owner. A long list hides it better: some parts work, so the whole sounds true. And a rule without a visible result cannot fail, so nobody notices.

## What works
- Count a list by its parts. "2 of 16 seen", never "the list is in".
- For every part, name what can be looked at: a number on the live page, a dated line in a file, a sent message. If you cannot name it, rewrite the rule until you can.
- Let code look at what code can see, with one verdict for every part, so that a missing one stands out as a gap.
- Run in this order: the work, the look, a second worker who finishes what the look found missing, the look again. The last word belongs to the look, not to the worker.
- Give long parts a daily portion and a date. "56 left, five a day" is honest. "In progress" is not.
- Check the check first. One of ours counted a harmless link as a fault on every page.

## Check
`cmd:test "$(grep -c '^- .* => ' rules.md)" -eq "$(grep -c '^- ' rules.md)"` fails while any rule has no way to be seen. Then `avd ask "Our rules" --parts rules.md`, and `avd check` counts them one by one.
