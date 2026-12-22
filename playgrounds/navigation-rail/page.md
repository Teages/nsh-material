The rail itself always runs vertically; `orientation` is the ITEM set — the
icon-over-label item, or the expanded one with the label beside it. The header
slot sits above the destinations: the built-in menu reports its press and never
takes the variant over, and a caller's FAB is the caller's to transition
(`header`'s function form receives the rail's effective expansion).

The collapsed rail is 96dp wide by default; `width="narrow"` opts into the 80dp
rail.

`modal` is the expanded rail's styling, the surface a side sheet shares.
`dismissible` presents that expanded rail over a scrim, dismissed by the scrim,
escape or the system back. `hideOnCollapse` defaults to `true`: the dismissible
rail is hidden when closed and opens over the scrim. With `hideOnCollapse={false}`
the collapsed rail stays inline, `open` defaults to `false`, and opening mounts
the expanded rail as a modal overlay over the scrim (Escape or a scrim press
dismisses it back to the collapsed inline rail). `responsive` follows the window
size classes: compact hides the rail behind a trigger, medium shows the collapsed
rail, expanded the expanded one.
