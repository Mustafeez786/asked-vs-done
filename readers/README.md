# Readers

One file here lets `scan` read the history of one AI tool. Drop a file in and `scan` finds it: no list to edit.

```js
import { user, says, edits, runs, looksAt } from "./_steps.js";

export default {
  name: "My AI",                          // shown to the user
  folder: () => "/home/me/.my-ai/history", // where the tool keeps its history
  ext: ".jsonl",                          // which files to open, everything below the folder
  steps(raw) {                            // one file's text in, a list of steps out, oldest first
    return [
      user("fix the login", "2026-12-01T10:00:00Z"),
      edits("src/login.js"),
      runs("npm test"),
      says("I fixed the login."),
    ];
  },
};
```

The five steps are all that `scan` needs:

| Step | When |
|---|---|
| `user(text, time)` | the person wrote something (not tool output, not text the tool added itself) |
| `edits(file)` | the AI changed or created a file |
| `runs(command)` | the AI ran a terminal command |
| `looksAt(file)` | the AI opened a file, a page or a screenshot |
| `says(text)` | the AI wrote to the person |

Skip what you do not know. Skip broken lines too, never stop on them.

**Send with it** a small made-up history file in `test/readers/`, in the tool's real format, and say in the pull request which version of the tool you looked at. Never send a real history: it holds private work.
