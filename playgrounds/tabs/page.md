`Tabs` organizes content into primary or secondary tabs with a sliding active indicator. Tabs can scroll horizontally and accept a custom indicator.

## Usage

```tsx
import { signal } from 'nsh'
import { Tabs } from 'nsh-material'

const tabs = [
  { id: 'overview', label: 'Overview' },
  { id: 'details', label: 'Details' },
  { id: 'activity', label: 'Activity' },
]

function PageTabs() {
  const value = signal('overview')

  return (
    <Tabs
      items={tabs}
      value={value()}
      onChange={id => value.set(id)}
      variant="primary"
      scrollable
      align="start"
    />
  )
}
```

## Behavior

- `variant="primary"` (default) draws the 3dp inset indicator; `"secondary"` draws a 2dp full-width indicator.
- Tab items take `id`, an optional `label` (or `accessibilityLabel` when there is no visible label), `icon`, `iconPosition`, `badge` with `badgeLabel`, and `disabled`. A stacked icon (`iconPosition: "top"`, default) raises the row to 64dp; `"leading"` puts the icon beside the label instead.
- `scrollable` wraps the row in a horizontal scroll: tabs shrink-wrap their content (minimum 90dp) instead of sharing the widest width, so give the row a bounded width. The active tab is scrolled into view when the selection changes or receives focus.
- `align` is the fixed row's group alignment (`"start"` default or `"center"`); it has little room to show when the tabs already fill the row. Scrollable rows ignore it.
- `indicator` replaces the default bar with the caller's element, called with `{ selectedId, selectedIndex, tabPositions }` measured from the laid-out tab frames. While set, the default indicator is suppressed and the row divider remains.
- `onScroll` reports the scrollable row's horizontal offset and `onLabelLayout` reports each label's frame.

## Accessibility

- The row is a `tablist` and each tab is a `tab` named by `accessibilityLabel` or `label`, reporting selected and disabled state. Every tab needs a label or an accessible name.
- While a tab holds focus, Left/Right move focus and select the next or previous enabled tab, Home/End jump to the first or last enabled tab, and movement clamps at the ends without wrapping. Disabled tabs are skipped. Enter/Space activate the focused tab through its press handler.
- Badge text is composed into the tab's accessible name through `badgeLabel`, because the tab is one accessibility element.
- A custom indicator is visual only; it does not change the tab semantics.
