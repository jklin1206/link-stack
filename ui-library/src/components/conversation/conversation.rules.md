---
name: Conversation
summary: What a person and the agent said.
find:
  - chat messages
  - thread with the assistant
  - message bubbles
  - auto scroll that stops when I read
  - copy retry and thumbs up on an answer
  - edit my message and send again
---

## Use it for

People talk with an agent.

## Don't use it for

They talk with each other about a record. Use comments.

Instead: comments, chat-screen

## Rules

- The person's words have a soft box. The agent's words have none.
- It follows the newest line until the person scrolls up.
- Parts such as tool calls and approvals sit inside the talk.
- Give `text`, `onRetry`, `onEdit` and `onFeedback` for copy, retry, edit and good or bad.
- A failed turn says why, with a way to try again.
