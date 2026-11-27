Material 3 has no page for this component: androidx's `ScrollField.kt` is the
specification, so this catalog is the reference.

A scroll field is a wrapping wheel: `count` options (or labelled `values`)
with one selected `value`, committed one row at a time by a drag, a tap, the
arrow keys or the adjustable accessibility actions.

`height` sets how much of the wheel is visible and `itemHeight` the distance
between rows. Rows are typescaled from `itemTypeRole` while unselected and
from `selectedTypeRole` with `selectedTypeSet` when selected.

Fields compose: an hour field beside a minute field reads as a time picker,
and a value field beside a unit field as one amount.
