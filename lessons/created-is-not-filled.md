# A thing that was created is not a thing that is filled

## Asked for
A place for something: a folder, a table, a docs site, a dashboard, a test suite.

## What goes wrong
The empty shell is made on day one and reported as done. Weeks later someone opens it and nothing is inside.

## Why
Creating is one step and easy to report. Filling is many steps and nobody looks inside.

## What works
Check the content, not the container: how many items, and how new the newest is.

## Check
`files:docs | min 5 | newer 30d`
