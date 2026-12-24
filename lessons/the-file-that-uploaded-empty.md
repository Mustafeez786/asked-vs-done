# Open the thing you just made

## We asked
Put 16 documents into cloud storage.

## What happened
The upload reported success 16 times. The storage had converted each PDF and photo into an empty text document.

## Why
One option was missing in the call, and success meant only that the call was accepted.

## What works now
Compare type and size after the first upload, before the other fifteen.

## Check
`cmd:node checks/remote-size-equals-local-size.js`
