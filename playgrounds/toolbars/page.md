The floating toolbar is the expressive action pill: a contextual set of
actions whose labels appear while the caller's `expanded` is on, with an
optional FAB beside it. Actions that do not fit either move into a trailing
overflow menu or scroll within the pill (`overflow`), and a scroll can also
collapse the pill to one caller-named action (`scrollBehavior="collapse"` with
`collapseAction`).

The docked toolbar is the full-width 64dp bar, the catalog's bottom app bar.
Its run can align to the start, the center or the end (compact density spreads
it evenly instead), and it exits offscreen on a growing scroll offset with
`scrollBehavior="exit-always"`.

Both scroll behaviors act on a CHANGE of the offset: set the behavior, then
move the Offset slider up from zero — a page wires it from a real `Scroll`'s
`onScroll`.
