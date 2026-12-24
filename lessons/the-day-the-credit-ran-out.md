# Build the backup before the limit is hit

## Asked for
Work goes on when the main AI is out of credit or down.

## What goes wrong
The limit is reached and everything stops, because all knowledge is inside one product.

## Why
No other model can read what the first one knew.

## What works
Facts and rules live in plain files or a database. Another model can read them, drafts only, and logs what it did.

## Check
`file:backup-drill.md | newer 31d`
