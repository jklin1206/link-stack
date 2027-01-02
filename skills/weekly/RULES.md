# From a correction to a rule

Adapted from learn-taste (https://aiforui.dev/skills/learn-taste), see `LICENSE`.

- **Only the user's taste.** Each rule traces to something the user said, changed or confirmed. A good practice you like is not a rule.
- **Never invent a why.** With no reason given, propose one marked *inferred* and get it confirmed.
- **A check beats a sentence.** When code can find the breach, propose a lint rule, a token limit or a test.
- **Write for an agent that was not here.** Name the kind of component, the value, the token, the file.

1. **Filter.** Would a fresh agent on a different task make the same mistake? No: skip it. A rule that says this already exists: make it stricter, with a number or "never", and add no second one. It contradicts a rule: show both, the user picks.
2. **Choose the width.** "The pricing card gets a shadow" is too narrow. "Never use borders" is too broad. "Raised surfaces separate with `shadow-raised`, never a solid border" is right. The same correction on two different parts proves the wider level.
3. **Write it** as "When X, do Y", with its why and the case where the agent must still ask. Read only that text and picture the first task: if an agent could still do it wrong, it is too vague.
4. **Place it**, the first that fits:

| The rule is about | Place |
| --- | --- |
| How one app looks or behaves | `DESIGN.md` in that app |
| How every app looks or behaves | `~/.link-stack/ui-library/DESIGN.md` |
| How agents work on something a skill covers | That skill in `~/.link-stack/skills` |
| A fact or choice about one project | `AGENTS.md` in that project's folder, or its `CLAUDE.md` if it has only that |
| None of these | `~/.claude/CLAUDE.md`, one line. Every agent reads it each time, so use it last |

Read the file first. In a `DESIGN.md`, put the date and the user's words in a comment under the rule.
