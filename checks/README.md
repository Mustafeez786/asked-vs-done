# Checks

One file here is one way to see that something is really there. Drop a file in and `avd` finds it: no list to edit.

```js
// checks/file.js  is used as  file:report.md | newer 1d
export default {
  options: ["contains", "newer", "min"],  // what may follow after " | " (leave out if none)
  help: ["file:report.md | newer 1d", "a file that exists, is not empty, is fresh"],
  async look({ at, contains }, { root, span }) {
    return { ok: false, saw: "one short line: what was seen" };
  },
};
```

- `at` is the text after the colon. Options arrive under their own name, as text. `newer` is already known to be like `30m`, `12h` or `7d`, and `min` to be a number.
- `root` is the project folder. `span("7d")` gives milliseconds.
- Return `ok: false` when the thing is not there. Return `blind: true` as well when nobody could look, for example without a network: that is not the same as "not done".
- `saw` is what a person reads. Say what you saw, not only that it failed.
- Only packages that come with Node. Nothing is sent anywhere except to the address the user wrote.
- Add a test in `test/checks/` with one case that passes and one that fails.
