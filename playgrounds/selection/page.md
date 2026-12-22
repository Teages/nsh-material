# Selection

Selection is how people choose items to act on. A selected item changes its
surface colour and shows a check mark; a disabled item stays visible but takes
no press, skips keyboard focus and is passed over by ranges.

`createMultiSelect` is the desktop multi-selection controller for an ordered
collection (`items` with an `id` and optional `disabled`). It keeps the selected
set, the range anchor and the focused item, and applies these pointer and
keyboard rules:

- A plain click selects only that item and anchors on it.
- `Ctrl`/`Cmd` + click (the primary modifier: `control` or `platform`) toggles
  one item and anchors on it; `Ctrl`/`Cmd` + `Shift` + click adds a range.
- `Shift` + click replaces the selection with the enabled range from the anchor
  to the clicked item.
- `Shift` + Arrow / `Home` / `End` extend the range to the newly focused item
  through a wired `rovingFocus` group; plain arrows move focus without changing
  the selection.
- `Ctrl`/`Cmd` + `A` selects every enabled item, `Space` toggles the focused
  item, and `Escape` clears the selection and resets the anchor.

The controller has pure transition helpers (`multiSelectClick`,
`multiSelectRangeStep`, `multiSelectToggle`, `multiSelectAll`,
`multiSelectClear`) and a reactive `createMultiSelect` wrapper that works
uncontrolled (`initialSelected`) or controlled (`selected` +
`onSelectionChange`). `keyBindings()` returns the shortcuts to spread into a
focus-scoped `keymap.bind`, and `handleKey` applies the same rules to a key
event. In this playground rows use a vertical roving group (`Shift` + Up/Down)
and chips a horizontal one (`Shift` + Left/Right).

References: Material Design 3
[Selection](https://m3.material.io/foundations/interaction/selection) and
[Design for desktop — Making multiple selections](https://m3.material.io/foundations/desktop/interaction).
