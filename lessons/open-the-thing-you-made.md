# Open the thing you just made

## Asked for
Upload, convert, export or deploy many items.

## What goes wrong
Every call reports success, and the files on the other side are empty, cut off or in the wrong format.

## Why
Success means the call was accepted, not that the result is right.

## What works
Do one, open it, compare size and type, then do the rest.

## Check
`cmd:node checks/remote-size-equals-local-size.js`
