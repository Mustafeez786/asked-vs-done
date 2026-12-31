# asked-vs-done

**Your AI says "done". Did it look at its own work?** See your number in ten seconds:

```bash
npx --yes asked-vs-done
```

**Want the receipt?** One picture, numbers only, ready to show others:

```bash
npx --yes asked-vs-done receipt
```

<img src="docs/receipt.png" width="420" alt="A till receipt from an AI. Work handed over as finished: 49. It never looked: 16. It also said Perfect 88 times. No refunds.">

That is a real result: 28 [public Claude Code sessions](https://github.com/daaain/claude-code-log/tree/main/test/test_data/real_projects) of one developer. In a third of the cases nothing was run, tested or opened after the last change, and he was the first to find out whether it worked. All 16 were read by hand to make sure.

It reads your Claude Code or Codex history on your own computer. It sends nothing and changes nothing. It does not judge words, so it works in every language. The last lines hold numbers only, so you can show them to others.

## The Museum of Done

![Said: "Uploaded 1 file(s)." The page still said: drop your file here.](docs/museum.png)

| It said | What was there |
|---|---|
| "Uploaded 1 file(s)." | The page still said: drop your file here. |
| "SUCCEEDED" | The job ran every day. The report it should write was never there. |
| "Received." | It was. Then it asked for something that was written in it. |
| "Broken." | It was fine. The checker had no internet. |

All true, each with the check that would have caught it. **Has your AI said "done" too? [Put it in the museum](https://github.com/Mustafeez786/asked-vs-done/new/main/museum?filename=give-it-a-name.md&value=---%0Asaid%3A%20All%20tests%20pass.%0Atruth%3A%20There%20were%20no%20tests.%0Aai%3A%20which%20AI%20it%20was%0Aby%3A%20your-github-name%0A---%0AWhat%20happened%2C%20in%20a%20few%20sentences.%20True%2C%20yours%2C%20and%20without%20names%2C%20companies%20or%20keys.%0A%0ACheck%3A%20%60cmd%3Anpm%20test%60%0A)**: two minutes, in the browser, nothing to install. [All exhibits](museum)

## Make it look every time

In your project folder, before the first task:

```bash
npx --yes asked-vs-done init
```

Then talk to your AI as you always do. It finds the instructions, asks where you want to go, writes down what you ask for and adds a way to see it. After `init`, the first command shows what is really done in this project.

**Only want the skills?** They work in any agent that reads skills:

```bash
npx skills add Mustafeez786/asked-vs-done
```

**Only want one file?** Paste the text in [CHAT.md](CHAT.md) into your project's instructions. It works in ChatGPT, Gemini, Kimi or any other chat.

Now every thing you ask for has a check. An item closes only when the check sees the result, and it opens again when the result stops being there. An agent's report never closes anything.

```console
$ npx --yes asked-vs-done check
Asked 4, seen working 1, open 3

NOT DONE   #1 Every feature has a page in the docs  (asked 19d ago)
             saw: 0 file(s), 1 needed
BROKE      #3 Daily report by 9 am  (asked 12d ago, writer)
             saw: last changed 2026-12-21T03:31, older than 1d
             said done 2x when it was not
NO PROOF   #4 Backup answers when the main AI is off  (asked 5d ago)
             saw: nobody said how to see it: avd prove 4 "<check>"
```

**Gave it a list?** A list of 16 rules is 16 asks. One file, one line each, and none can hide behind the others:

```bash
npx --yes asked-vs-done ask "The rules for our site" --parts rules.md
```

```markdown
- Every page opens => cmd:node check-links.js
- One comparison a day => file:notes/compare.md | newer 1d
- Easy to read
```

`check` then says `NOT WHOLE  The rules for our site: 2 of 3 seen working, left: #3`. A line without a check stays open, because nobody can see it yet.

No dependencies, no account, no server.

## The same need in every project

| You build | You ask | "Done" often means | The check looks for |
|---|---|---|---|
| An app | "Add password reset" | the code was written | the test that resets a password passes |
| A website | "Put the new prices up" | the edit was saved | the live page shows the price |
| Data work | "Refresh the numbers every morning" | the job ran | today's file is there and not empty |
| Content | "One article a week" | a draft exists | a published page newer than 7 days |
| Research | "Give a source for each claim" | a list was made | your script finds no claim without a link |
| A team of agents | "Tell me if something breaks" | an agent was created | the alert from last week's test arrived |

## It does not spend your AI credit

The looking is done by plain code on your computer, not by a model. No command here calls an AI or needs a key. Your agent reads a few short lines at the start instead of going through old files to find out what is still open. `npx --yes asked-vs-done init --ci` adds a daily look that runs on GitHub's own machines. It turns red only when something that worked has stopped (`check --broke`), because a run that is red every day is not read. And if you ask for "everything" with a check that looks at one file, it tells you so.

## Works with the AI you have, and the next one

It is tied to no AI. The instructions are plain text in the places coding agents already look (`AGENTS.md`, `CLAUDE.md`, `.agents/skills`, and `GEMINI.md` or Copilot instructions if you have them), and the commands are ordinary terminal commands. A new agent that can read a file and run a command can use it on its first day.

- **Coding agents** such as Claude Code, Codex, Cursor or Gemini CLI: the commands above.
- **A chat without a terminal**, such as ChatGPT: paste [CHAT.md](CHAT.md) into the project's instructions.
- **No AI at all**: it is a command line tool.

So far it has been tried with Claude Code. Reading Codex history is new and tested only on made-up files. If something is off with your agent, open an issue with its name. **Is your AI tool missing? It is one small file:** [how to add it](readers).

Claude Code users can also take it as a plugin, which shows open asks at the start of each session:

```
/plugin marketplace add Mustafeez786/asked-vs-done
/plugin install asked-vs-done@asked-vs-done
```

## Checks

| Check | Passes when |
|---|---|
| `file:report.md \| newer 1d \| contains Total` | the file exists, is not empty, is fresh, has the text |
| `files:docs \| min 3` | the folder is really filled |
| `url:https://example.com/page \| contains Price` | the live page says it |
| `gone:tmp/draft.html`, `gone:port:3000` | a leftover file, folder or server is really away |
| `cmd:npm test` | any command of yours exits 0 |
| `same:data.db \| as backup/data.db` | the copy is really the same as the original |

Need another way to look? [A check is one small file](checks).

`check` exits 1 while anything is open, so cron or CI can run it. `cmd:` checks run commands from `.asked/asks.json`, so review that file in pull requests as you would a script.

## Different from a test or a "verify before done" hook

Those look at one task at the moment it ends, and you should use them too. This looks at everything you ever asked for, again and again: the report that stopped coming, the folder nobody filled, the rule that was only written down. Most of it is not code, so no test suite covers it.

## The skills

| Skill | For |
|---|---|
| `know-the-destination` | your final goal, its number and what moves it, before any task |
| `start-a-project` | the eight things to settle before the first task |
| `asked-vs-done` | recording asks, choosing checks that can fail, auditing old asks |
| `follow-the-intention` | reading a rough prompt for its aim and doing the better version |
| `what-am-i-missing` | the tools and habits the best projects of your kind have and yours does not, biggest gain first |
| `best-tool-first` | code, connector and plugin before browser; telling people what is possible |
| `spend-fewer-tokens` | where the credit goes, and how to get the same work for less |
| `never-ask-twice` | one file per topic: have, told, never, missing |
| `one-look-recall` | a short card and only what is new, so agents stop re-reading |
| `backup-doctor` | other models ready for the day the credit runs out |
| `few-agents-many-checks` | what should be code, and who checks |
| `close-what-is-done` | putting away the tabs, servers and files a finished job leaves behind |
| `learn-back` | turning a mistake into a check the next project starts with |

**Do they help?** In a [first small test](docs/skills-test) with three jobs: two about equal, one clear mistake avoided, 3 to 5% more tokens. One run each, so a hint and not a proof.

## Tabs that agents leave open

[A small Chrome extension](tab-closer) closes tabs nobody uses any more. It keeps half-written forms, shows what it closed, and sends nothing. It is separate: the command line tool does not install it.

## The lessons

[Sixteen short pages](lessons) on what goes wrong when AI does the work: what was asked for, what goes wrong, why, what works, and the check that catches it. They come from daily use of AI agents and are written for any project.

## Did it find something?

Show your number, or give the command to one person whose AI also says "done". That is the only way others hear of it.

## Add something of yours

Four things are made so that one small file is enough, and the tests tell you if it fits:

| You use | You can add |
|---|---|
| an AI tool that is not read yet | [a reader](readers) |
| a kind of result that no check can see | [a check](checks) |
| a hard-won lesson | [a lesson](lessons) |
| a good story | [an exhibit](museum) |

Open work with a clear end is under [good first issue](https://github.com/Mustafeez786/asked-vs-done/labels/good%20first%20issue). First pull request ever? Welcome, say so and you get help.


If an agent team failed you in a way that is not listed, [send it](CONTRIBUTING.md): one short file about something from your own work, written so that it fits any project, with the check that would have caught it.

## What it runs, reads and sends

- **Runs** only when you or your agent call it. As a Claude Code plugin it also runs once at the start of a session, to show open asks from `.asked/asks.json` in your project.
- **Reads** the ledger and the files your checks name. `scan`, which is also what runs with no command before `init`, reads your Claude Code and Codex history folders.
- **Writes** in your project only: the ledger, and at the first set-up the instruction and skill files listed above.
- **Sends** nothing ([privacy](PRIVACY.md)). No account, no tracking. The only web addresses it opens are the ones you put in a `url:` check. A `cmd:` check runs the command you wrote.

## Limits

- A check is as good as you write it. `file:` proves a file is there, not that it is right.
- An agent that can edit the ledger can weaken a check. Old checks are kept in the file, so a change shows in review.
- `scan` sees whether something was looked at, not whether it was right. A one-line change nobody needs to test is counted too. "You had to say it again" knows English only.
- The instructions and the names of thirteen skills cost about 1,000 tokens at the start of each session. Delete the skills you do not use.
- It finds what is missing. It does not do the work.

An **Alam Lab** project: small open tools for people who build with AI. MIT licence.
