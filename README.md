# link-stack

Link takes app work from an idea to a merged PR with a coding agent, in five steps: decide, design, build, check, ship. You are needed three times: to settle the idea, to pick the design, and to approve the finished product.

It is a set of skills for Claude Code and Codex, plus `link-review`, a small MCP server that shows decision, design and review cards in [T3 Code](https://t3.codes).

## Install

You need a Mac, Node 22 or newer, and T3 Code. `ffmpeg` is optional and shrinks the pictures and videos in cards.

```sh
git clone https://github.com/jklin1206/link-stack ~/.link-stack
~/.link-stack/install.sh
```

The script links the skills into `~/.claude/skills`, and into `~/.codex/skills` when you have Codex. It skips a skill name that you already use. It downloads the UI library into `~/.link-stack/ui-library`. It also downloads Chromium and WebKit for the checks; `--no-browsers` leaves them out.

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

Update with `git -C ~/.link-stack pull`, then run `install.sh` again. That updates the UI library too. `install.sh --uninstall` removes the links.

## What is in it

| Part | Skills |
| --- | --- |
| The workflow | `link` |
| Decide | `grill-with-ui` |
| Design and build the UI | `design`, with its guides and checkers, `svg-icons`, `prototype` |
| Check and ship | `break-it`, `deslop`, `two-axis-review`, `pr` |
| Learn from your week | `weekly-review`, `weekly-architecture`, `learn-taste` |
| Help around it | `catch-up`, `codex-computer`, `writing-for-agents` |
| React parts | [`ui-library`](https://github.com/jklin1206/ui-library): 228 screens, flows, blocks and controls, in its own repo |
| Cards | [`link-review`](link-review/README.md) |

`codex-computer` also needs Codex with computer use and the Herdr command `hc`. The skills work without T3 Code, but there the cards do not show.

## License

MIT for the parts written here. Many skills are the work of others and keep their own license: see [THIRD_PARTY.md](THIRD_PARTY.md).
