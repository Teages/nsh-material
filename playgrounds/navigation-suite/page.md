# Navigation suite

The suite is a house composition over the library's own chrome — `NavigationBar`,
`NavigationRail` and `NavigationDrawer` — that swaps one for another as the
window changes.

`layout="auto"` follows the live M3 breakpoints: compact (under 600pt) is the
bottom navigation bar, medium (600–839pt) the collapsed rail, expanded (840pt and
above) the permanent drawer. An explicit `bar`, `rail` or `drawer` pins one
presentation at any width. `navigationSuitePresentation(width, layout)` is the
same rule as an exported function, so a caption or a test names the chrome the
suite would pick without reading the tree.

## Destinations

The bar and the rail take the destinations alone; the drawer also takes the group
anatomy — section labels, dividers, and a badge with its spoken `badgeLabel`. A
press reports the destination's id through `onChange`; the selection is the
caller's to keep.

## Rail

`railVariant` picks the collapsed rail or the expanded one with its side-by-side
items. `railModal` hosts the expanded rail as a dismissible overlay: a scrim tap
or Escape asks to dismiss through `onRailOpenChange`, and the caller answers by
setting `railOpen` false. Dismiss the overlay — or press the bar's reload — before
changing another knob.

`header` is the slot above the destinations (a menu icon, a FAB or a logo), and
`headline` is the drawer's headline row.
