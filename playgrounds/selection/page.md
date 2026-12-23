Selection is how people choose items to act on. A selected item changes its surface colour and shows a check mark; a disabled item stays visible but takes no press, skips keyboard focus, and is passed over by ranges.

## Usage

`createMultiSelect` is the desktop multi-selection controller for an ordered collection (`MultiSelectItem` has an `id` and optional `disabled`). Wire a `rovingFocus` group for the one-Tab-stop arrow movement, send presses to `handlePress`, and bind `keyBindings()` while the group has focus.

```tsx
import type { MultiSelect, MultiSelectItem } from 'nsh-material'
import { cleanup, effect, keymap, signal } from 'nsh'
import { createMultiSelect, rovingFocus } from 'nsh-material'

function createSelection(items: readonly MultiSelectItem<string>[]) {
  const selected = signal<ReadonlySet<string>>(new Set(['design']))
  let controller: MultiSelect<string> | undefined
  const roving = rovingFocus({
    count: () => items.length,
    id: index => items[index]?.id,
    orientation: 'vertical',
    disabled: index => items[index]?.disabled === true,
    onActivate: index => controller?.rangeStep(items[index]!.id, {}),
  })
  controller = createMultiSelect<string>({
    items: () => items,
    roving,
    orientation: 'vertical',
    selected: () => selected(),
    onSelectionChange: next => selected.set(next),
  })
  effect(() => {
    const unbind = keymap.bind(controller!.keyBindings(), { repeat: true, forFocus: true })
    cleanup(unbind)
  })
  return { controller, roving, selected }
}
```

Each option row spreads `roving.itemProps(index)`, sets `role="option"`, and calls `controller.handlePress(id, event)` on press and `controller.rangeStep(id, {})` on focus. Rows use a vertical roving group (`Shift` + Up/Down); chips use a horizontal one (`Shift` + Left/Right).

## Selection rules

The controller keeps the selected set, the range anchor, and the focused item, and applies these pointer and keyboard rules:

- A plain click selects only that item and anchors on it.
- `Ctrl`/`Cmd` + click (the primary modifier: `control` or `platform`) toggles one item and anchors on it; `Ctrl`/`Cmd` + `Shift` + click adds a range.
- `Shift` + click replaces the selection with the enabled range from the anchor to the clicked item.
- `Shift` + Arrow / `Home` / `End` extend the range to the newly focused item through a wired `rovingFocus` group; plain arrows move focus without changing the selection.
- `Ctrl`/`Cmd` + `A` selects every enabled item, `Space` toggles the focused item, and `Escape` clears the selection and resets the anchor.

## Helpers and controllers

The controller has pure transition helpers (`multiSelectClick`, `multiSelectRangeStep`, `multiSelectToggle`, `multiSelectAll`, `multiSelectClear`, `isPrimarySelectModifier`) and a reactive `createMultiSelect` wrapper that works uncontrolled (`initialSelected`) or controlled (`selected` + `onSelectionChange`). `keyBindings()` returns the shortcuts to spread into a focus-scoped `keymap.bind`, and `handleKey` applies the same rules to a key event.

References: Material Design 3 [Selection](https://m3.material.io/foundations/interaction/selection) and [Design for desktop — Making multiple selections](https://m3.material.io/foundations/desktop/interaction). See also [Controlled State & Styling](/guide/controlled-state) and [Layout, Overlays & Accessibility](/guide/layout-and-overlays).
