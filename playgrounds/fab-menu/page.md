The menu hangs above its FAB anchor. The anchor is part of the component: closed
it is the FAB (icon-only, or the extended form when a `label` is set) and open it
transforms into the close button, while the rows stagger in above it. Guidelines
put two to six entries in the menu; the column scrolls when the window cannot
hold them.

`open` is controlled. The anchor toggles it, and an item press reports its id
and then closes the menu — `onChange(false)` — as do Escape, the Android back
button and a press outside.

Closed, the anchor's accessible name describes the menu it opens
(`anchorLabel`); open, it reads as the close button with its expanded state.
The anchor's colorway picks the menu's color set: a `surface` FAB opens the
primary set.

A list row can be disabled (`itemDisabled`): it stays visible, announces its
disabled state and takes no press.
