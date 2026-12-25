# Contributing

Thank you for looking. Most parts here are one small file, so a first contribution can be done in an evening.

## Start

```bash
git clone https://github.com/Mustafeez786/asked-vs-done
cd asked-vs-done
npm test        # nothing to install, Node 18 or newer
node cli/avd.js help
```

## What you can add

**An exhibit** for the [Museum of Done](museum): what your AI called done, what was really there, and the check that would have caught it. [Add it in the browser](https://github.com/Mustafeez786/asked-vs-done/new/main/museum?filename=give-it-a-name.md&value=---%0Asaid%3A%20All%20tests%20pass.%0Atruth%3A%20There%20were%20no%20tests.%0Aai%3A%20which%20AI%20it%20was%0Aby%3A%20your-github-name%0A---%0AWhat%20happened%2C%20in%20a%20few%20sentences.%20True%2C%20yours%2C%20and%20without%20names%2C%20companies%20or%20keys.%0A%0ACheck%3A%20%60cmd%3Anpm%20test%60%0A).

**A reader** lets `scan` read the history of one more AI tool. One file in `readers/`, one made-up sample in `test/readers/`. [How](readers/README.md)

**A check** is one more way to see that something is really there. One file in `checks/`, one test in `test/checks/`. Say which real failure the present checks could not see. [How](checks/README.md)

**A lesson** is something that went wrong when an AI did the work. Copy the form of any file in `lessons/`: Asked for, What goes wrong, Why, What works, Check. It must come from your own work, fit any project, and its check must be able to fail. Leave out names, companies and keys.

**A skill**: short, from use, with what did not work.

**A bug or a wrong count**: an issue with what you saw is already a help.

## Picking something

Issues marked [good first issue](https://github.com/Mustafeez786/asked-vs-done/labels/good%20first%20issue) say what to make and when it is finished. Write "I take this" under it. If nothing has happened for 10 days, someone else may take it.

## Pull requests

- One thing per pull request, with a test. `npm test` must pass.
- No packages: only what comes with Node.
- Used an AI? Fine, most of us do. Say so, run the result yourself and write what you saw. That is what this tool is about.
- You get an answer within 3 days. Small things are repaired together, not sent back.
- Pull requests that only change spacing or wording to raise a contribution count will be closed.

Be kind and assume good intent. Trouble with someone? Open an issue or write to the maintainer on GitHub.
