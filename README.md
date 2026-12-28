# link-stack

Link takes app work from an idea to a merged PR with a coding agent, in five steps: decide, design, build, check, ship. You are needed three times: to settle the idea, to pick the design, and to approve the finished product.

One download has everything: 8 skills for Claude Code and Codex, a UI library of 228 React parts that the agent builds with, and `link-review`, a small MCP server that shows decision, design and review cards in [T3 Code](https://t3.codes).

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
| "link this", "ship it", "test it", "break it" | `link` | Takes app work from idea to merged. A fresh agent tests it before you see it |
| "design", "prototype", "options" | `design` | All UI work: rules, five guides, checkers, and 4 versions to pick from |
| "council" | `council` | Models from different companies judge the same code, plan or decision apart from each other, then you get one verdict |
| "weekly" | `weekly` | Reviews your week: choices you repeated, bugs that came back, code you kept patching, rules to cut |
| "deslop" | `deslop` | Removes AI slop and comments from a change. `link` runs it |
| "catch up" | `catch-up` | Gets you back into an old thread, or closes it |
| "grill me" | `grill-with-ui` | Interviews you about a new idea on a local page |
| "use my computer" | `codex-computer` | Works your Mac's screen through Codex. It needs Codex with computer use and the Herdr command `hc` |

`link`, `design` and `codex-computer` also start when the work needs them. The skills work without T3 Code, but there the cards do not show, and `council` needs T3 Code to reach a second company.

## The UI library

[`ui-library`](ui-library/README.md) holds 228 React screens, flows, blocks and controls, each with the rules for when to use it, and `DESIGN.md`, the design rules. Agents find and copy parts with one command:

```sh
node ~/.link-stack/ui-library/bin/ui.mjs find "approve many invoices"
```

To browse it yourself, run `npm install` and `npm start` in `~/.link-stack/ui-library`, then open http://127.0.0.1:48796.

## The cards

[`link-review`](link-review/README.md) shows the decision, design and review cards.

## License

MIT for the parts written here. Many skills are the work of others and keep their own license: see [THIRD_PARTY.md](THIRD_PARTY.md).
