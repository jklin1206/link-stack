# link-stack

Link takes app work from a request to a PR that is ready to merge, with a coding agent, in five steps: decide, build, check, PR, merge or hold. You decide twice at most: which design, when there is a real choice, and then merge or hold. It never merges before you say so.

One download has everything: 10 skills for Claude Code and Codex, a UI library of 239 React parts that the agent builds with, and `link-review`, a small MCP server that shows decision, design and review cards in [T3 Code](https://t3.codes).

## Install

You need a Mac, Node 22 or newer, and T3 Code. `ffmpeg` is optional and shrinks the pictures and videos in cards.

```sh
git clone https://github.com/jklin1206/link-stack ~/.link-stack
~/.link-stack/install.sh
```

The script links the skills into `~/.claude/skills`, and into `~/.codex/skills` when you have Codex. It skips a skill name that you already use. It also downloads Chromium and WebKit for the checks; `--no-browsers` leaves them out.

Then do two things by hand, because they change your own settings:

1. In T3 Code, open Settings → Tools and add a server named `link-review` with the command `/Users/you/.link-stack/link-review/server.mjs`.
2. For Claude Code, add this to `~/.claude/settings.json`, so that the agent stops when a card appears:

```json
"hooks": {
  "PostToolUse": [
    {
      "matcher": "mcp__link-review__(ask_decision|show_versions|submit_for_review)",
      "hooks": [{ "type": "command", "command": "echo '{\"continue\":false,\"stopReason\":\"Card shown\"}'" }]
    }
  ]
}
```

Start a new thread, and say "link this" with what you want to build.

Update with `git -C ~/.link-stack pull`, then run `install.sh` again. `install.sh --uninstall` removes the links.

## The skills

| Say | Skill | What it does |
| --- | --- | --- |
| "link this", "ship it", "test it", "break it" | `link` | Takes a request to a tested and reviewed PR, then shows you a card: merge or hold. A fresh agent tests it before you see it |
| "design", "mockup", "prototype", "options" | `design` | Finds the right screens and flow: what people come to do, how good products solve it, and 4 working versions to pick from |
| "polish", "animate", "make it feel better" | `polish` | Finishes the picked screen: states, motion, five guides, and one command that runs 14 checkers |
| "cross review", "review loop", "second model" | `cross-review` | A model from another company reviews the code in a loop. Claude's code goes to GPT, and GPT's to Claude |
| "council" | `council` | Models from different companies judge the same code, plan or decision apart from each other, then you get one verdict |
| "weekly" | `weekly` | Reviews your week: choices you repeated, bugs that came back, code you kept patching, rules to cut |
| "deslop" | `deslop` | Removes AI slop and comments from a change. `link` runs it |
| "catch up" | `catch-up` | Gets you back into an old thread, or closes it |
| "grill me" | `grill-with-ui` | Interviews you about a new idea on a local page |
| "use my computer" | `codex-computer` | Works your Mac's screen through Codex. It needs Codex with computer use and the Herdr command `hc` |

`link`, `design`, `polish`, `cross-review` and `codex-computer` also start when the work needs them. The skills work without T3 Code, but there the cards do not show, and `council` needs T3 Code to reach a second company. `cross-review` can use the other company's command line instead.

## The UI library

[`ui-library`](ui-library/README.md) holds 239 React screens, flows, blocks and controls, each with the rules for when to use it, and `DESIGN.md`, the design rules. Agents find and copy parts with one command:

```sh
node ~/.link-stack/ui-library/bin/ui.mjs find "approve many invoices"
```

To browse it yourself, run `npm install` and `npm start` in `~/.link-stack/ui-library`, then open http://127.0.0.1:48796.

## The cards

[`link-review`](link-review/README.md) shows the decision, design and review cards.

## License

MIT for the parts written here. Many skills are the work of others and keep their own license: see [THIRD_PARTY.md](THIRD_PARTY.md).
