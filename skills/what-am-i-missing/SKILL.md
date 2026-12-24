---
name: what-am-i-missing
description: Tell the user which tools, connectors, plugins, skills and habits the best people in their kind of project use and this project does not have yet. Use at the start of a project, when the user names what they are building (videos, an app, a shop, a website, research, content), asks how to get more out of AI, or keeps doing by hand what a tool does.
---

# What am I missing

People use a small part of what is possible, because nobody tells them the rest exists. Find the gap between this project and the best ones of its kind, and close the biggest one first.

## 1. See what is already here
List the connectors, MCP servers, plugins, skills, scripts and accounts this project really has. Look, do not ask. Then ask one question only if you must: what should come out at the end, and how often?

## 2. Write down the steps of this kind of work
Name each step from idea to result, and beside it how it is done today: by hand, by AI, by code, or not at all.

| Project | Steps that are often missing or done by hand |
|---|---|
| Videos | topic research from real demand, script and hook, voice, image and video generation, captions, thumbnail tests, upload with title and chapters, reading watch-time to choose the next topic |
| App | design source, tests, preview for each change, error tracking, usage numbers, backups, security check |
| Website or content | what people search for, a source for each fact, live check after publishing, index status, clicks per page, improving old pages |
| Shop | product data, photos, stock sync, payment and shipping tests, reviews, abandoned carts, profit per product |
| Data or research | source access, repeatable cleaning, a second check of the numbers, a source for each claim, scheduled refresh |

Not in the table? Make the row yourself in the same way.

## 3. Look up today's best tool for each gap
Do not answer from memory. Tools change every month and yours is old. Search now, in this order:
1. the connector, plugin and skill directories of the AI the user works with
2. the official site of the app they already use: does it have an API, an MCP server or a command line tool?
3. what people who do this well say they use, from this year. More than one source, and not only the maker

Open the tool's own page before you name it: does it still exist, what does it do, what does it cost today? Then use the trust check in `best-tool-first`.

## 4. Tell them, short
At most five gaps, the biggest gain first:

| Missing | What it would change for you | Tool | Cost | Set-up needs you for |
|---|---|---|---|---|

Then one sentence: "Start with this one, because ...". Free and already paid tools come before new subscriptions. If they already have what they need, say so: the gap may be a habit, such as never looking at the numbers, and not a tool.

## 5. Close the first gap now
Set it up as far as you can without a login or payment, use it once on real work, and record it with a check that it is really in use:
`npx --yes github:Mustafeez786/asked-vs-done ask "Captions are made by the tool, not by hand" --check "files:captions | min 1 | newer 14d"`

Look again once a month, or when the work changes.

## Do not
- list twenty tools. A long list is why people use none
- name a tool, price or feature you did not look up today
- promise a rank or a result. A tool removes a limit, the work still counts
