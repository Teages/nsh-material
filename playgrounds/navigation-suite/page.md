Navigation suite is a responsive composition over the library's own chrome — `NavigationBar`, `NavigationRail`, and `NavigationDrawer` — that swaps one for another as the window changes.

## Usage

```tsx
import type { JSX } from 'nsh'
import type { NavigationSuiteEntry } from 'nsh-material'
import { signal } from 'nsh'
import { NavigationSuite } from 'nsh-material'

function Shell(props: { children?: JSX.Element }) {
  const current = signal('inbox')
  const items: NavigationSuiteEntry[] = [
    { id: 'inbox', label: 'Inbox', icon: inboxIcon },
    { id: 'search', label: 'Search', icon: searchIcon },
  ]
  return (
    <NavigationSuite
      items={items}
      value={current()}
      onChange={id => current.set(id)}
      layout="auto"
    >
      {props.children}
    </NavigationSuite>
  )
}
```

## Layouts and breakpoints

`layout="auto"` follows Material's live breakpoints: compact (under 600pt) uses the bottom navigation bar, medium (600–839pt) the collapsed rail, and expanded (840pt and above) the expanded rail. The drawer is an explicit opt-in via `layout="drawer"` (the expanded rail is the default wide presentation), while an explicit `bar`, `rail`, or `drawer` pins one presentation at any width. `navigationSuitePresentation(width, layout)` exposes the same rule as a pure function, and `NAVIGATION_SUITE_BREAKPOINTS` publishes the `medium` and `expanded` cutoffs.

## Destinations

The bar and rail take destinations alone; the drawer also takes group anatomy — section labels, dividers, and a badge with its spoken `badgeLabel`. A press reports the destination's id through `onChange`; the selection stays with the caller. Each destination's `icon` and optional `activeIcon` are `IconSlot` values; see [Icons & Assets](/guide/icons-and-assets).

## Rail

`railVariant` is `auto` (the expanded rail at expanded widths, collapsed otherwise), `collapsed`, or `expanded` with its side-by-side items; an explicit value overrides the width. `navigationSuiteRailVariant(width, layout, railVariant)` exposes that rule. `railModal` hosts the expanded rail as a dismissible overlay: a scrim tap or Escape asks to dismiss through `onRailOpenChange`, and the caller answers by setting `railOpen` false. Dismiss the overlay before changing another layout setting.

`header` is the slot above the destinations (a menu icon, a FAB, or a logo), and `headline` is the drawer's headline row. See [Layout, Overlays & Accessibility](/guide/layout-and-overlays).
