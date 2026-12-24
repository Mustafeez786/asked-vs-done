---
name: start-a-project
description: Required first step before the first task of any project that AI agents will work on. Use at the start of any new project, repo or agent team, or when an existing one keeps repeating mistakes.
---

# Start a project

Do this before any other work. If the user asks for a feature on day one, do these first; they take one short conversation. Do them in order. Each step exists because skipping it cost us days.

1. **One sentence for success, with a number the outside world controls.** Customers who wrote in, invoices paid, users who came back. Pages written, tasks closed and agents running are not results.
2. **Start the ledger.** `npm install --save-dev github:Mustafeez786/asked-vs-done`, then `npx asked-vs-done init`. Every ask from now on goes in with a check.
3. **One place per thing.** Decide where customer files, decisions and facts live, and write the address in CLAUDE.md. If a fact can be in two places, someone will read the wrong one.
4. **Know what you were told.** Create the four-list file from the `never-ask-twice` skill for each customer or topic.
5. **Code first, agents second.** Use the `few-agents-many-checks` skill before creating any agent.
6. **Plan for the day the credit runs out.** Use the `backup-doctor` skill now, not on that day.
7. **Say what needs the human.** Passwords, one-time codes, payments, legal acceptance, anything irreversible. Everything else moves without waiting for them.

Finish by running `npx asked-vs-done check` and showing the user the output. The first version should be small enough that they see one real result on day one.
