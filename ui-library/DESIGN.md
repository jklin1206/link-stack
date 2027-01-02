# Design rules

These hold on every screen, in this library and in an app. When two sources differ, the first one wins:

1. `DESIGN.md` in the root of the app. It holds only its differences, each with its reason.
2. The client's look, also on spacing, sizes and page color.
3. This file, `patterns/`, and the rules of each part.

## Every screen

- **Arrange first, then choose parts.** List the jobs people come for, most important first. Remove what serves none or repeats something already on the screen, and say so.
  <!-- 2026-12-24: "the dashboard's reasoning is terrible" -->
- **Sort from the person's last action.** What they just added or changed shows first. Urgency is a filter or a count, not the default order.
  <!-- 2026-12-24: "I just did something, I should see it right away" -->
- **Experts see everything.** In tools for expert users, every field and stage stays visible and finished work stays editable. Guide with highlights for what is missing and where they are, never by hiding or locking steps.
  <!-- 2026-11-13: showing only missing fields "locks you from doing stuff"; finished stages "just disappear" -->- **Use the part.** `node ~/.link-stack/ui-library/bin/ui.mjs find "<what the person must do>"` finds it, and `show <part>` gives its rules. The layout around the parts is yours.
- **If nothing here fits, stop and say so.** Do not restyle a part, and do not build another version of one. Say what is missing, and what you would add to the library.
- **One main action in a view.** The rest are quiet, or behind a menu. The most important thing is at the top left.
- **Show what belongs together by distance.** The space around a group is larger than the space inside it.
- **Color has four uses**: the main action, the current place, a status, the data of a chart. A state also has a word or a shape.
- **Every slip has a way back.** Offer Undo. Ask first only when a step cannot come back, and nothing typed is ever lost.
- **Say what will happen before it happens**, when a step reaches other people or cannot come back. Say also what the app does with people's data.
- **The same thing looks and sits the same everywhere.** Break a known pattern only with proof.
- **Mouse, keyboard and touch all do the whole job**, at every width.
- **Simple is not empty.** Keep the facts a decision needs. A dense work table keeps its groups and its surfaces.

## Read what fits

Read `arrange` for a new page. Read each other file when the screen has the thing it is about.

| File                                       | Read it when                                                          |
| ------------------------------------------ | --------------------------------------------------------------------- |
| [arrange](patterns/arrange.rules.md)       | You lay out a page: what goes on it, what comes first, cards, columns |
| [spacing](patterns/spacing.rules.md)       | You set a space, a size or the width of a page                        |
| [phone](patterns/phone.rules.md)           | The page also opens on a phone                                        |
| [look](patterns/look.rules.md)             | You need a color, a surface or an edge, or set a client's look        |
| [lists](patterns/lists.rules.md)           | People read, filter, choose or work through many things               |
| [forms](patterns/forms.rules.md)           | People type or choose, then save                                      |
| [actions](patterns/actions.rules.md)       | A button deletes, sends or charges, or cannot be used now. Menus      |
| [messages](patterns/messages.rules.md)     | You say that something worked, failed or needs attention              |
| [waiting](patterns/waiting.rules.md)       | Something loads, saves or takes a while                               |
| [navigation](patterns/navigation.rules.md) | People go from one place to another, and back                         |
| [motion](patterns/motion.rules.md)         | You want something to move                                            |
| [words](patterns/words.rules.md)           | You write a label, a number, a date or an error                       |
| [access](patterns/access.rules.md)         | You put a screen together, and again when you check it                |

## Before you finish

1. Run `node ~/.link-stack/ui-library/bin/ui.mjs check <src>`. It finds restyled parts, colors and sizes outside the scales, and homemade copies of parts.
2. Look at the running page in light and dark, with long text, and on a phone. Then use it with only the keyboard, and with reduced motion.
