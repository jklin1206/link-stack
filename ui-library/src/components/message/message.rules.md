---
name: Message
summary: Where a person tells the agent what to do.
find:
  - a chat input, prompt box or composer to type to the assistant
  - write a free text instruction or follow-up to the AI
  - a text field to talk with the bot about a record
  - type and send a prompt
  - stop generating button
  - cancel the answer while it writes
  - attach files to a prompt
  - model picker in the chat box
---

## Use it for

The request is hard to express with a button.

## Don't use it for

There are three or fewer things to ask. Use buttons.

Instead: agent-panel, comments, text-area

## Rules

- Enter sends. Shift and Enter adds a line.
- The box never moves when a reply arrives.
- Give it `working` and `onStop`. A Stop button then stands beside Send, and Escape does the same.
- Keep the draft in the app with `value` and `onChange` when there are several chats.
- When nothing can be sent, give `blocked` with the reason and the way out.
