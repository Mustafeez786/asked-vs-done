# A folder that was created is not a folder that is filled

## We asked
One fixed folder per customer, with all their papers in it, so nobody has to ask where a paper is.

## What happened
The folders were made on day one and the rule was written down. Nineteen days later the owner asked where the papers were. Most folders were empty, and the papers were still in mailboxes and chats.

## Why
"The folder exists" was treated as the result. No code moved the papers and nothing looked inside.

## What works now
Papers are moved by a script, and an hourly check lists every paper that has not reached its folder.

## Check
`files:customers | min 1 | newer 7d`
