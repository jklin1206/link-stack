# Apple design

The design philosophy of this stack. It decides *how the app behaves and what it leaves out*. The client's look decides font, color and corners.

Sources, read 2026-12-22: Apple Human Interface Guidelines ([design principles](https://developer.apple.com/design/human-interface-guidelines/design-principles), [macOS](https://developer.apple.com/design/human-interface-guidelines/designing-for-macos), [typography](https://developer.apple.com/design/human-interface-guidelines/typography)) and Emil Kowalski's [`apple-design`](https://www.ui-skills.com/skills/emilkowalski/apple-design) skill. For gesture, spring and material code, read the full guide at `~/.link-stack/skills/apple-design/SKILL.md`.

## Decide with these, in order

| Principle | Test on the screen |
| --- | --- |
| Purpose | Name the one job of the screen. Remove what does not serve it. |
| Agency | Every slip has Undo. Only a step that cannot be undone asks first. Nothing traps the user. |
| Responsibility | Say what the app does with data. Preview a step with real consequences. |
| Familiarity | The same thing looks, behaves and sits the same everywhere. Break a known pattern only with proof. |
| Flexibility | Keyboard, pointer and touch all work. People can resize and hide panels. |
| Simplicity | The most important thing is the most obvious. Simple is not empty: keep the context a decision needs. |
| Craft | You can defend each spacing, size and duration. |
| Delight | It comes from the other seven. It is never decoration. |

Simplicity is not minimalism. A dense work table keeps its group bands, surfaces and one clear button color. Stripping those makes it worse.

## Build with these

| Part | Rule |
| --- | --- |
| Response | Feedback on press, not on release. A drag follows the pointer 1:1 from the point grabbed. |
| Motion | It can be interrupted, and it starts from the position on screen. No bounce, unless a flick caused it. |
| Place | A thing leaves by the way it came. Menus grow from their button. |
| Frequency | Keyboard actions and things done all day are instant. |
| Materials | Translucency is for bars and panels that float over content, never glass on glass. Text on it is darker and slightly heavier. |
| Type | System font. macOS body 13/16, title 22/26, 17/22 and 15/20, smallest 10. Tighten large text, leave body near 0. Emphasize with weight. |
| Large displays | More content, fewer nested levels, fewer dialogs, comfortable density. |
| Settings | Handle `prefers-reduced-motion`, `prefers-reduced-transparency` and `prefers-contrast`. |

Done when each screen passes the first table, and you checked it with a pointer, a keyboard and reduced motion.
