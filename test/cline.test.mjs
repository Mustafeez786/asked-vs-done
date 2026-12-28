import test from "node:test";
import assert from "node:assert/strict";
import cline from "../readers/cline.js";
import { user, says, looksAt } from "../readers/_steps.js";

test("Cline: feedback in tool results is user text, not tool output", () => {
  const raw = JSON.stringify([
    { role: "user", content: "First request" },
    { role: "assistant", content: [{ type: "tool_use", name: "attempt_completion", input: { result: "Finished." } }] },
    { role: "user", content: [{ type: "tool_result", content: [{ type: "text", text: "The tool returned this\n<feedback>Second request</feedback>" }] }] },
    { role: "user", content: "[execute_command for 'npm test'] Result:\nPassed" },
    { role: "user", content: [{ type: "text", text: "[execute_command for 'npm test'] Result:\n<feedback>Third request</feedback>" }] },
    { role: "assistant", content: [{ type: "tool_use", name: "read_files", input: { files: [{ path: "a.js" }, { path: "b.js" }] } }] },
  ]);
  assert.deepEqual(cline.steps(raw), [
    user("First request"), says("Finished."), user("Second request"), user("Third request"), looksAt("a.js"), looksAt("b.js"),
  ]);
});
