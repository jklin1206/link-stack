---
name: ui-craft
description: "Craft guides and the shared spacing and layout rules for building or polishing a UI: motion, tables, lists, panels, control states, loading, dates, editors, layout, type, color, copy, number formats, accessibility. Use while building or fixing any interface, when it feels flat, slow or unpolished, or for a full interface review."
---

# UI craft

One index for these guides. Each guide is at `~/.link-stack/skills/<guide>/SKILL.md`; paths inside a guide are relative to its own folder. A guide that names a sibling skill means the sibling guide in the same place. If that sibling does not exist, use the row below for its topic.

Start from [`APPLE.md`](APPLE.md), how the app behaves, and [`LAYOUT.md`](LAYOUT.md), the spacing and layout every app uses. The guides below carry the detail.

## Steps

1. Name the problem in the user's terms ("the rows jump when an order changes group").
2. Read the one guide in the **Read** column for that problem, in full. Open **Also** only for the case it names.
3. Build it with the guide's values.
4. Run the guide's checker, if it has one, on the app source: `node ~/.link-stack/skills/<guide>/scripts/check-<guide>.mjs <src>`. Fix real problems; name the false alarms.
5. Watch the change run in the app. Done when the checker is clean or explained, and you saw the change work with pointer, keyboard and reduced motion.

## Defaults

The guides fix one problem. The behaviors every app needs, without a request, are in the "Build with these" table in [`APPLE.md`](APPLE.md). Check that table first.

## Which guide

| Problem | Read | Also | Checker |
| --- | --- | --- | --- |
| **Motion** | | | |
| Should this move at all? How fast? | `emil-design-eng` | `animate` for recipes in code | |
| Rows are added, removed, sorted, regrouped | `list-motion` | | yes |
| A menu, dialog or card opens from a control | `surface-morph` | | yes |
| Digits, labels or streamed text change | `text-motion` | | yes |
| Several things move in one change | `choreograph` | | |
| Drag, swipe, sheets, snap points | `drag-physics` | `apple-design` for springs, flick and velocity code | yes |
| A chart's data changes | `chart-motion` | | yes |
| Motion jumps, restarts or blocks clicks when interrupted | `interrupt-ui` | | |
| Motion stutters or drops frames | `animation-performance` | | |
| Where should a screen or app gain, fix or lose motion? | [`MOTION-PASS.md`](MOTION-PASS.md) | | |
| Critique the motion in one change | `review-animations` | | |
| One page changes to another | `page-transitions` | List-to-detail travel, nested pages or a multi-page site | yes |
| **Behavior** | | | |
| Hover, press, focus, disabled, pending, error | `interaction-states` | | yes |
| Tables: sort, sticky, select, resize columns, edit | `table-behaviors` | | yes |
| Sidebars, split panes | `resizable-panels` | | yes |
| Waiting: skeletons, optimistic updates, prefetch | `perceived-speed` | | yes |
| Dates and times | `date-craft` | | yes |
| Rich-text editor | `editor-craft` | | yes |
| **Look** | | | |
| Spacing, alignment, page width, what changes on a narrow window | [`LAYOUT.md`](LAYOUT.md) | `impeccable`, `reference/layout.md`, when the structure itself is wrong | yes, on the running page |
| Narrow, wide or container sizes | `responsive-strategy` | | yes |
| Feels like a website on a phone: tap, zoom, notch, scroll | `mobile-native` | | |
| Type scale, font choice | `typography-details` | `impeccable`, `reference/typeset.md`, for the scale and the font | yes |
| Palette, tokens, contrast | `better-colors` | | |
| Radius, shadows, icon alignment | `impeccable`, `reference/craft-floor.md` | | |
| Glass | `liquid-glass` | | yes |
| **Words and data** | | | |
| Capital letters are not consistent | `ui-casing` | Its checker is `scan-casing.mjs`; the default rule is sentence case | yes |
| Labels, errors, empty states | `ux-writing` | `impeccable`, `reference/clarify.md`, for a rewrite | yes |
| Currency, percent, units, missing values | `data-formatting` | | yes |
| **Parts** | | | |
| The app has no component for this (charts, drag and drop, very long lists) | `pick-ui-library` | | |
| Compare 3–5 versions of one part, live in the app | `prototype` | | |
| **Whole interface** | | | |
| Keyboard, screen reader, forms, zoom | `better-accessibility` | | |
| Ranked review of a screen or flow | `impeccable`, `reference/critique.md` | | |

## When guides disagree

- The project's own rules win over every guide. After them, `APPLE.md` wins, and `LAYOUT.md` for spacing, page width and window widths. Colors and type come from the client's look.
- Duration: in an app people use all day, keep motion under 300 ms and make keyboard actions instant, even where a guide gives 400 ms.
