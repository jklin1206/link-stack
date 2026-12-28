# Edge cases

Take the groups this change can break, the likeliest first. In each, run the **bold** cases with real clicks and keys, then the others most likely to break it. A group is `passed` only when its bold cases ran. Report a group you did not reach as `not_tested` with the reason in the label.

| Group | Try |
| --- | --- |
| Input | **Nothing, only spaces, very long with and without spaces**, one character, quotes, commas, line breaks, emoji, `<b>`, a duplicate, a paste |
| Values | Zero, negative, decimals, very large; today, yesterday, a far past and a far future date, the last day of a month |
| Amount of data | **No items, hundreds of items** (add them through the app or its stored data, in your copy only), one item, the last item deleted |
| Timing | **Double click on every button that changes something, then look at the neighbouring items too; reload and Back in the middle**, double Enter, a second action before the first one ends, actions out of order, Cancel and Escape in the middle |
| Two at once | **The same item open in two tabs, changed or deleted in one, then saved in the other** |
| Failure | The request is slow, fails or returns nothing; storage is full or blocked. The user must see what happened and keep what they typed |
| Combination | The change together with each filter, search, sort and export that is already there |
| Screen | **375 px and about 900 px wide, the keyboard only, with visible focus after each action**, large text |
| Access | Signed out, or a role that may not do this, also through the direct address |
