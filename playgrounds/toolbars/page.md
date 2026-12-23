Toolbars gather contextual actions. `FloatingToolbar` is the expressive action pill that expands to show labels; `DockedToolbar` is the full-width 64dp bottom bar. `ToolbarFab` is the attached FAB for either.

## Usage

The examples import icon constructors from the helper shown in [Icons & Assets](/guide/icons-and-assets).

```tsx
import type { FloatingToolbarItem } from 'nsh-material'
import { signal } from 'nsh'
import { FloatingToolbar, ToolbarFab } from 'nsh-material'
import { addIcon, deleteIcon, editIcon, shareIcon } from './icons'

const actions: FloatingToolbarItem[] = [
  { id: 'edit', label: 'Edit', icon: editIcon },
  { id: 'share', label: 'Share', icon: shareIcon },
  { id: 'delete', label: 'Delete', icon: deleteIcon },
]

function ContextToolbar() {
  const expanded = signal(true)
  const value = signal('edit')

  return (
    <FloatingToolbar
      items={actions}
      expanded={expanded()}
      value={value()}
      onChange={id => value.set(id)}
      overflow="menu"
      fab={<ToolbarFab icon={addIcon} accessibilityLabel="Add" />}
    />
  )
}
```

```tsx
import type { FloatingToolbarItem } from 'nsh-material'
import { signal } from 'nsh'
import { DockedToolbar, ToolbarFab } from 'nsh-material'
import { addIcon, deleteIcon, editIcon, shareIcon } from './icons'

const actions: FloatingToolbarItem[] = [
  { id: 'edit', label: 'Edit', icon: editIcon },
  { id: 'share', label: 'Share', icon: shareIcon },
  { id: 'delete', label: 'Delete', icon: deleteIcon },
]

function BottomToolbar() {
  const value = signal('edit')

  return (
    <DockedToolbar
      items={actions}
      value={value()}
      onChange={id => value.set(id)}
      arrangement="center"
      overflow="menu"
      scrollBehavior="exit-always"
      scrollOffset={0}
      fab={<ToolbarFab icon={addIcon} accessibilityLabel="Add" />}
      fabPosition="end"
    />
  )
}
```

## Behavior

### Floating toolbar

- `expanded` is controlled: while true the action labels appear beside their icons; false leaves an icons-only pill. An optional `fab` sits beside the pill at `fabPosition` (`"start"` or `"end"`). `leading`, `trailing` and `content` are caller slots, and `variant` picks `"standard"` (default) or `"vibrant"`.
- `overflow` handles actions that do not fit: `"none"` (default) hugs the pill, `"menu"` moves them into a trailing overflow menu, and `"scroll"` scrolls them inside the pill. `maxSize` overrides the measured available run.
- `scrollBehavior` is `"fixed"` (default), `"exit-always"` (hides on a growing offset and returns on a shrinking one) or `"collapse"` (collapses to the single `collapseAction`; a missing or unmatched id stays fixed). `direction` is `"horizontal"` (default) or `"vertical"`; `disabledIds` blocks those actions; `onItemPress` reports every enabled press and `onChange` reports the selected id when `value` tracks a selection.

### Docked toolbar

- The docked bar is full width and 64dp high. Its run aligns with `arrangement` (`"start"`, `"center"` or `"end"`), and `density` is `"auto"` (derived from the window size class), `"compact"` (spreads items evenly) or `"comfortable"`.
- Items are actions (with optional `emphasis` and `width`), custom slots shaped `{ id, slot }`, or decorative dividers shaped `{ id, divider: true }`.
- `overflow="menu"` (default) moves actions that do not fit into a trailing menu; `"none"` always renders them.
- `scrollBehavior="exit-always"` hides the bar on a growing `scrollOffset` and re-enters on a shrinking one; `"fixed"` is the default. An optional `fab` sits at `fabPosition`.

### Scroll wiring

- Both scroll behaviors act on a change of `scrollOffset`: wire it from a real `Scroll`'s `onScroll`. A controlled `scrollOffset` that stays at zero produces no movement. `onVisibilityChange` reports visibility flips and `onOverflowChange` reports `{ visible, hidden, overflow }`.

## Accessibility

- `FloatingToolbar` exposes a `toolbar` role named "Toolbar"; `DockedToolbar` exposes a `toolbar` role named "Docked toolbar". Actions are buttons named by `accessibilityLabel`, then `label`, then a fallback. `ToolbarFab` is a separate button named by its `accessibilityLabel`.
- Floating toolbar actions stay individual Tab stops while enabled, with arrow keys moving between them; the overflow trigger is named "More actions" and reports expanded state. Docked toolbar actions share one Tab stop with horizontal arrows; custom slots keep their own Tab stops, and decorative dividers are hidden from assistive tech.
- `FloatingToolbar` keeps its expanded state and suspends `exit-always`/`collapse` while a screen reader is running.
