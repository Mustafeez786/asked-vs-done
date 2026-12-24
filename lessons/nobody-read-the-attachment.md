# Received is not read

## We asked
Check the documents a customer sends.

## What happened
A customer sent files. The log said received. Nobody had opened them, and the next message asked for facts that were in them.

## Why
Receiving and reading were one status.

## What works now
Each incoming file starts as NOT READ. After 24 hours it is on the list of misses.

## Check
`cmd:node checks/unread-files.js`
