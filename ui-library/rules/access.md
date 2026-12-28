# Everyone can use it

Part of `../DESIGN.md`. Read it when you write a part, and when you check a screen.

The parts do most of this. Check it in every screen you put together, and in every part you write.

- **Native first.** A button acts, a link goes somewhere. Never a click on a `div`. A wrong `role` is worse than none. A row of choices that stays on the page is a radio group, never a listbox.
- **Every control has a name.** A field has a `label`, and a placeholder is not one. An icon button has an `aria-label`. Where a word is in view, the name holds that word.
- **The keyboard does everything.** Tab goes from part to part, arrows move inside one, Escape closes the newest layer. The order follows the page, so no `tabindex` above 0. A drag also has a button or a menu that does the same.
- **More than color, more than hover.** A state has a word or a shape too. What shows on hover also opens with a press and with the keyboard. A chart says its highest and last value to a screen reader.
- **The focus is always in view,** with a contrast of 3 against what is next to it, and never behind a bar that sticks. When a button goes away, the next one in its part takes the focus. `keyboard.ts` does this for every part.
- **A layer takes the focus and gives it back.** The page behind a dialog is `inert`. When it closes, the focus goes to what opened it. A new page puts it on the title, and changes `document.title`. A focus given back changes nothing: a refused tab or choice is not asked for again.
- **Changes are said once.** `role="status"` for a result, in a region that was there before its text. `role="alert"` only for an urgent problem that has no field. A wrong field has `aria-invalid` and points to its message.
- **Large enough.** A target is 24 by 24 at least, and 44 under a finger. A small thing gets unseen room around it there, and is not drawn larger. Two targets never overlap.
- **Contrast**, in light and dark: 4.5 for text, 3 for text from 24 px and for a picture or mark that carries meaning.
- **It survives zoom.** Text at 200%, and a page 320 px wide without scrolling sideways. Only a table, a map or code scrolls in its own box. Never block zoom.
- **Pictures say their purpose.** `alt=""` when it is decoration, the action when it is a button, else what it means.
- **The page has a shape**: one `main`, titles in order, and a link that skips the menu.
- **Nothing needed is on a timer.** What moves by itself for more than 5 seconds has a pause.
