import test from "node:test";
import assert from "node:assert/strict";
import gemini from "../readers/gemini-cli.js";
import { user, says, edits } from "../readers/_steps.js";

const lines = (...records) => records.map((r) => JSON.stringify(r)).join("\n");
const header = { sessionId: "s", projectHash: "p" };

test("Gemini CLI: subagent history is not a person's request", () => {
  const raw = lines(
    { ...header, kind: "subagent" },
    { type: "user", content: "Task assigned by an agent" },
    { type: "gemini", content: "Done.", toolCalls: [{ name: "replace", args: { file_path: "a.js" }, status: "success" }] },
  );
  assert.deepEqual(gemini.steps(raw), []);
});

test("Gemini CLI: cancelled and erroneous edits do not count", () => {
  const raw = lines(
    header,
    { type: "user", content: "Fix it" },
    { type: "gemini", content: "Done.", toolCalls: [
      { name: "replace", args: { file_path: "denied.js" }, status: "cancelled" },
      { name: "write_file", args: { file_path: "failed.js" }, status: "error" },
      { name: "replace", args: { file_path: "changed.js" }, status: "success" },
    ] },
  );
  assert.deepEqual(gemini.steps(raw), [user("Fix it"), edits("changed.js"), says("Done.")]);
});
