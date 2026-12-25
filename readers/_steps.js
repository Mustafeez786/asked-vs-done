// The five things a reader can report. `scan` counts them the same way for every AI tool.
const ai = (part) => ({ type: "assistant", message: { content: [part] } });
const tool = (name, input) => ai({ type: "tool_use", name, input });

export const user = (text, time) => ({ type: "user", timestamp: time, message: { content: text } });
export const says = (text) => ai({ type: "text", text });
export const edits = (file) => tool("Edit", { file_path: file });
export const runs = (command) => tool("Bash", { command });
export const looksAt = (file) => tool("Read", { file_path: file });
