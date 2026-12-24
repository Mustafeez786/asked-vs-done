---
name: backup-doctor
description: Keep work going when the main AI's credit, limit or service runs out, using other models safely. Use when planning any project that depends on one AI provider, when choosing cheaper models for simple jobs, or when a limit was hit.
---

# Backup doctor

One provider means one point of failure. When our limit ran out, everything stopped, including replies to people who were waiting. A second doctor needs three things ready in advance.

**1. The same facts.** Keep the board, the case files and the rules in a database or files that any model can be given. If the knowledge lives only in one product's chat history, no backup can help.

**2. A chain, not a choice.** Try providers in order and take the first good answer. Read the model names from each provider's live list, because names change and a fixed name fails without a sound. Treat an empty answer as a failure.

**3. Smaller hands.** The backup answers, drafts and queues. It does not send, submit, pay or delete. It is told to say "not in the records" when a fact is missing. What it did is logged, so the main AI continues and does not repeat it.

## Which model for which job
| Job | Use |
|---|---|
| Moving, counting, comparing, checking dates | code, no model |
| Sorting, short summaries, first drafts | a small or free model |
| A decision that is hard to undo, or anything for an outsider | your strongest model |

Before sending customer data to a free tier, read whether it may keep prompts, and remove names and numbers if it may.

**Rehearse it.** Turn the main AI off for one hour on a normal day. A backup that was never used is another written rule. Record it: `npx --yes github:Mustafeez786/asked-vs-done ask "Backup answers when the main AI is off" --check "file:backup-drill.md | newer 31d"`.
