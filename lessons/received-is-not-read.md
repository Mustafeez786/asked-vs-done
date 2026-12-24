# Received is not read

## Asked for
Use the file, spec, feedback or data that somebody sent.

## What goes wrong
The log says received. Nobody opened it, and the next message asks for something that is in it.

## Why
Receiving and reading share one status.

## What works
Everything that arrives starts as NOT READ and is listed until someone writes down what is in it.

## Check
`cmd:node checks/unread-files.js`
