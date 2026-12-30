---
name: Tool call
file: ToolCall
summary: One thing the agent did, with what went in and what came back.
find:
  - show the tool calls of the agent
  - function call with input and output
  - agent action status running done failed
  - expandable tool result
  - what did the assistant look up
---

## Use it for

The agent calls tools and the person may check them.

## Don't use it for

Only a short account of the steps is needed. Use trace.

Instead: trace, run, approval

## Rules

- Say the verb and the thing: Looked up order #6038.
- Done is a quiet line, not a box. Only running, failed and needs approval stand out.
- Several calls in a row are one line that opens.
- Raw data is one step away, never the first view.
