The rail itself always runs vertically; `orientation` is the ITEM set — the
icon-over-label item, or the expanded one with the label beside it. The header
slot sits above the destinations: the built-in menu reports its press and never
takes the variant over, and a caller's FAB is the caller's to transition
(`header`'s function form receives the rail's effective expansion).

`modal` is the expanded rail's styling, the surface a side sheet shares.
`dismissible` presents that expanded rail over a scrim, dismissed by the scrim,
escape or the system back. `responsive` follows the window size classes: compact hides the rail
behind a trigger, medium shows the collapsed rail, expanded the expanded one.
