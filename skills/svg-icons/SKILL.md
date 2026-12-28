---
name: svg-icons
description: Premium SVG icons and animated SVG icons for app UI and AI chat interfaces, with a ready set, house rules and a checker that renders a contact sheet. Use when an interface needs icons, or when drawing, animating, picking or reviewing an icon.
---

# SVG icons

A quiet, geometric, monoline icon style in the Lucide family, tuned for AI products. The set lives in `icons/` (static) and `animated/` (CSS motion). `scripts/check.mjs` is the single source of truth for the format rules: it fails on any breach.

## Steps

1. **Reuse.** List `icons/` and `animated/`. Take an existing icon when its meaning fits. If the project already ships an icon library (`lucide-react`, Heroicons, Phosphor), use that library first and draw only the missing icons, at that library's stroke width.
2. **Draw** each missing icon on the grid below. Copy the root `<svg>` tag from any file in `icons/`. Save as `<kebab-name>.svg` (the project's icon folder, or this skill's `icons/` when it is a reusable icon).
3. **Animate** only when the icon shows a live state (thinking, recording, sending, done). Follow the motion rules below.
4. **Check.** Run `node <skill>/scripts/check.mjs <files or dirs> --out <dir>`. Then `Read` `<dir>/sheet.png`: it shows every icon at 16, 20, 24, 32 and 48 px on light and dark. Done when the script prints `all checks pass` and, on the sheet, the new icon reads clearly at 16 px and matches its neighbours in weight and size. `<dir>/sheet.html` is a live gallery: animations play and a click copies the SVG.
5. **Ship** with the usage rules below.

## Grid

| Rule | Value | Why |
| --- | --- | --- |
| Canvas | `viewBox="0 0 24 24"`, live area 2–22 | 2 units of padding keep optical weight even across the set |
| Stroke | `1.75`, on the root only, `round` caps and joins | One weight for the whole set; 1.75 reads finer than Lucide's 2 |
| Colour | `currentColor` only; tints are `fill="currentColor" opacity=".16"` | The icon takes its colour from the text around it, in light and dark mode |
| Coordinates | Whole or half units; at most 2 decimals | Crisp at 24 px and small files |
| Corners | Radius 2.5–3 on frames, 1–1.5 on small inner shapes | Soft, consistent corners |
| Optical size | Circles to r 9 (18 wide); squares to 15–17 wide; triangles reach the live-area edge | Round and pointed shapes look smaller at the same width |
| Detail | 1–4 shapes; 2 units or more between parallel strokes | Survives 16 px |
| Duotone | Tint layer first, the same shape stroked on top | See `icons/mic.svg` |

## Style

The set has its own signature, so it does not read as Lucide. Every new icon uses these four marks:

| Mark | Rule | Examples |
| --- | --- | --- |
| Slot | A ring or container opens at 45° top-right (arc gap 22°–68°, or the frame's top-right corner removed). The slot holds the state: a dot = AI or live, a plus = new | `ai-mark`, `chat-ai`, `chat-new`, `web-search`, `done` |
| Solid dot | Nodes, knobs, handles and accents are solid dots (r 1.1–2.5), not hollow circles | `branch`, `sliders`, `tool-call`, `mic`, `waveform` |
| Soft frame | Frames use large radii (r 5 on a 15–17 frame). The chat bubble has one sharp bottom-left corner instead of a tail | `chat`, `stop`, `image`, `sidebar` |
| Detached segment | A short separate stroke shows motion or a handle | `send` (trail), `search` (handle) |

- Secondary strokes inside an icon use `opacity=".55"`. A tint fill uses `.16`.
- AI is the ring with a dot in its slot and a solid core (`ai-mark`). The dot moves round the ring in `thinking`. Hard guardrail: no sparkles, stars, magic wands or robot faces; they read as generic AI decoration.
- **Agent avatars** live in `agent-avatars/`: 8 bodies (`pebble`, `orb`, `duo`, `petal`, `segments`, `capsule`, `prism`, `wave`), each in 7 states as `<body>-<state>.svg` (`idle`, `listening`, `thinking`, `speaking`, `working`, `done`, `error`). Pick one body per product and swap the file when the agent's state changes. A new body stays inside r 6.5 so the state rings (r 7.75–9.25) fit; add it to the generator pattern in `avatars.json` order.
- **Agent characters (3D)** live in `agent-characters/`: 9 bodies with soft depth (`blob`, `ghost`, `planet`, `cube`, `drop`, `pill`, `cloud`, `globe`, `orb`) in the same 7 states, with expressions (happy eyes on `done`, worried brows and a sweat drop on `error`, thought dots on `thinking`, an opening mouth on `speaking`). Depth comes from a radial gradient of `currentColor` at 10–60 % opacity plus a ground shadow, so CSS `color` on the parent recolours the whole character. Gradient and clip ids start with the file name (`url(#<file>-g)`).
- **Agent actions** are in `icons/`: `plan`, `run`, `pause`, `browse`, `code`, `tool-call`, `web-search`, `memory`, `handoff`, `subagents`, `workflow`, `question`, `approve`, `schedule`, `done`, `failed`.
- **AI mark concepts** live in `ai-marks/` (15 marks in 4 families: how models work, monogram, material, forces; each `<name>.svg` plus `<name>-live.svg`; ideas in `marks.json`). To pick or show one, run `node <skill>/scripts/showcase.mjs <out.html>` and open the page; it shows the character and avatar state matrices, the agent actions and the marks.

## Motion

- CSS in one `<style>` inside the SVG. Prefix every class and `@keyframes` with `an-<file-name>-`: inlined SVG styles are global, and the prefix stops two icons from clashing.
- Animate only `transform`, `opacity` and `stroke-dashoffset` (GPU-cheap). Rotate and scale around the canvas centre: `transform-origin: 12px 12px`.
- Draw-on: `pathLength="1"`, `stroke-dasharray:1`, animate `stroke-dashoffset` 1 → 0.
- Timing: loops 1–3 s with a rest inside the loop; one-shots 300–600 ms with `forwards`. Moves use `cubic-bezier(.65,0,.35,1)`; pulses use `ease-in-out`.
- `@media (prefers-reduced-motion:reduce)` stops every animation and leaves a meaningful still frame. SMIL (`<animate>`) cannot obey that media query, so the checker rejects it.
- Scaled strokes (expanding rings) take `vector-effect="non-scaling-stroke"`.

| File | State it shows |
| --- | --- |
| `thinking` | Model is reasoning (slot dot orbits the ring, core pulses) |
| `typing` | Reply is about to start (3 dots hop) |
| `streaming` | Text is being written (lines draw on) |
| `voice` / `listening` | Audio playing / mic open (bars / rings) |
| `spinner` / `regenerating` | Generic wait / regenerating an answer |
| `sending` | Message leaves (arrow rises out and returns, trail fades) |
| `success` | Action done (ring and check draw, then the slot dot appears) |

## Usage

- **Inline** the SVG (HTML, or a component). `<img src>` loses `currentColor` and cannot be styled.
- **React/JSX**: rename attributes to camelCase (`strokeWidth`, `strokeLinecap`, `strokeLinejoin`, `viewBox` stays), and pass `size`/`className` through. One component per icon, or one `Icon` component that maps names to bodies.
- **Accessibility**: decorative icons keep `aria-hidden="true"`; an icon-only button carries `aria-label` on the button. A standalone meaningful icon swaps `aria-hidden` for `role="img"` plus a `<title>`.
- **Size**: set `width`/`height` (16, 20, 24) or CSS `1em`; the stroke scales with the icon.
