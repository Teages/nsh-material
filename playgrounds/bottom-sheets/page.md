# Bottom sheets

Modal and standard variants share one card. The **modal** is a scrim over the
screen with a docked sheet that enters from below: a scrim tap, Escape, a drag
past the threshold or the handle dismisses it, and an expanded sheet collapses
before it closes. The **standard** variant is an inline dock with no scrim,
shown where the caller puts it.

## Anchors

`peekHeight` gives the standard dock androidx's collapsed and expanded anchors:
a handle press or a drag toggles them, the body scrolls inside the collapsed
height, and the caller expands from elsewhere in the app. The collapse glyph
belongs to the app bar above the sheet, not to the sheet.

The peek must show more than the handle. The handle block is 22 + 4 + 22 and a
one-line list row is 56, so androidx's 56dp default would leave only the handle
visible:

```ts
const ONE_ROW_PEEK = 22 + 4 + 22 + 56
```

`expanded` is the controlled anchor: omit it and the dock keeps the state
itself, pass it and every request arrives at `onExpandedChange`.

## Content

The sheet is a surface for the caller's content — a title and text, a list, or a
list that scrolls inside the sheet with its own bounded `Scroll`.
