---
name: Theme button
summary: Light or dark, in one press.
find:
  - dark mode toggle
  - switch between light and dark
  - sun and moon button
---

## Use it for

People switch the theme from a bar or a settings row.

## Don't use it for

They may also follow the computer. Use a segmented control with Light, Dark and System.

Instead: segmented-control, settings-rows

## Rules

- The new theme spreads from the button. After a key press, with reduced motion and in an older browser it changes at once.
- Change the `theme` of `PartsProvider` in `onChange`, at once. Save it after that.
- The icon and the name say what the press gives, not what shows now.
