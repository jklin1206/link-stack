# Everyone can use it

The parts do their share: names, arrows, focus in layers, touch size. These are yours, in every screen you put together:

- **The page has a shape**: one `main`, titles in order, and a link that skips the menu.
- **A button acts, a link goes somewhere.** Never a click on a `div`.
- **Every control has a name.** A placeholder is not a label. An icon button has an `aria-label`. Where a word is in view, the name holds that word.
- **The order of Tab follows the page.** No `tabindex` above 0.
- **What shows on hover** also opens with a press and with the keyboard.
- **The focus is always in view**, with a contrast of 3 against what is next to it, and never behind a bar that sticks. When a button goes away, say where the focus goes.
- **Changes are said once.** `role="status"` for a result, in a region that was there before its text. `role="alert"` only for an urgent problem that has no field.
- **Contrast**, in light and dark: 4.5 for text, 3 for text from 24 px and for a mark that carries meaning.
- **It survives zoom**: text at 200%, and a page 320 px wide without scrolling sideways. Only a table, a map or code scrolls in its own box. Never block zoom.
- **Pictures say their purpose.** `alt=""` for decoration, the action when it is a button, else what it means.
- **Nothing needed is on a timer.** What moves by itself for more than 5 seconds has a pause.
