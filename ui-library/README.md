# UI library

Original React screens, flows, blocks and controls, each with the rules for when to use it. The name is in `library.json`, and only there.

## For an agent that builds a screen

```sh
node ~/.link-stack/ui-library/bin/ui.mjs find "approve many invoices"
```

It finds the largest part that fits a need, a whole screen first. It shows its rules, props and an example, and copies its code into an app. `check <src>` finds restyled parts, colors and sizes outside the scales, and homemade copies of parts. Run it without arguments to see every command. Do not edit the copies: change the part here, and run `add` again. They need React 19, and `add` names the one package that most parts use.

## The site

```sh
npm install
npm start
```

It opens at http://127.0.0.1:48796. Search it, or pick a group on the left. Each part has a live preview, its code, its rules, and the text that an agent gets.

## Work on the library

Read `AGENTS.md` and `DESIGN.md` first. `npm run check` runs every check.

## License

MIT, see `LICENSE`. Adapted code keeps its own notices in `src/base/credits.md`, which `add` copies with the parts.
