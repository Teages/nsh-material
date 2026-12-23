`NavigationRail` is the vertical side navigation for medium and expanded windows, collapsed to icons or expanded with labels. It can also present a dismissible modal overlay or follow the window size classes.

## Usage

The example imports icon constructors from the helper shown in [Icons & Assets](/guide/icons-and-assets).

```tsx
import type { NavigationRailItem } from 'nsh-material'
import { signal } from 'nsh'
import { NavigationRail } from 'nsh-material'
import { homeIcon, searchIcon, settingsIcon } from './icons'

const items: NavigationRailItem[] = [
  { id: 'home', label: 'Home', icon: homeIcon },
  { id: 'search', label: 'Search', icon: searchIcon },
  { id: 'settings', label: 'Settings', icon: settingsIcon },
]

function SideRail() {
  const value = signal('home')

  return (
    <NavigationRail
      items={items}
      value={value()}
      onChange={id => value.set(id)}
      variant="collapsed"
      width="wide"
      alignment="top"
      menu={{
        onClick: () => toggleExpanded()
      }}
    />
  )
}
```

## Behavior

- The rail itself always runs vertically. `orientation` is the item set: `"vertical"` stacks the icon over the label and `"horizontal"` places the label beside the icon (the default for an expanded rail).
- `header` sits above the destinations and accepts an element or a function receiving `{ expanded }` (the rail's effective expansion). The built-in `menu` reports its press through `onClick` and exposes its expanded state; it never changes `variant` on its own. A caller FAB placed in `header` is the caller's to transition.
- The collapsed rail is 96dp wide by default; `width="narrow"` opts into the 80dp rail.
- `modal` applies the expanded rail's surface styling (surface-container, level 2, corner-large) shared with side sheets.
- `dismissible` presents the expanded rail over a scrim, dismissed by the scrim, Escape or system back. `hideOnCollapse` defaults to `true`: the dismissible rail is hidden when closed and opens over the scrim. With `hideOnCollapse={false}` the collapsed rail stays inline, `open` defaults to `false`, and opening mounts the expanded rail as a modal overlay over the scrim.
- `responsive` follows the window size classes: compact hides the rail until opened, medium shows the collapsed rail, and expanded shows the expanded rail.

## Accessibility

- The rail is a `tablist` and each destination is a `tab` named by `accessibilityLabel` or `label`, reporting selected and disabled state. The built-in menu button is named `menu.label` (default "Menu") and reports expanded state.
- Destinations form one Tab stop: arrow keys move focus, Enter/Space press the focused row, and disabled rows are skipped.
- The open focus order is the menu button, then `headerRef` when provided, then the first enabled destination.
- With `dismissible`/`responsive` overlays, the scrim is a dismiss button when `onDismiss` is provided (named "Dismiss navigation rail"), and Escape dismisses only when `onDismiss` is set.
