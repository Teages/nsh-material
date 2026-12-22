Material 3 published the scroll-field spec in the expressive update
(`m3.material.io/components/scroll-fields`); the catalog is this entry's own
reference until the docs mirror that page.

A scroll field selects a value from a scrolling list: `count` options (or
labelled `values`) with one selected `value`, committed one row at a time by a
drag, a tap, the arrow keys or the adjustable accessibility actions. A
**looping** list (the default) wraps past both ends; a **finite** one
(`looping={false}`) stops at its first and last option.

Rows travel toward the selected style: each row's colour and type blend by its
distance from the centre slot while the wheel moves, and land on the selected
row when it snaps. `itemTypeRole` styles the unselected rows and
`selectedTypeRole` with `selectedTypeSet` the selected one.

`height` sets how much of the wheel is visible (200dp by default, 120dp at the
least) and `itemHeight` the distance between rows. A field hugs to the minimum
width of its size — `digits`: 100dp for two digits, 120dp for three, 186dp for
four — unless `width` fixes or fills it.

The wheel reaches its option on the spec's selection spring
(`selectionAnimationSpec` replaces it), and a release settles on the row it is
over (`flingBehavior` lets a fast one walk on).

For keyboard users a field pairs with a text entry: `allowTextInput` lets
Space/Enter swap the wheel for it, and a caller that places a keyboard toggle
beside the field holds its `mode`. The entry commits what `parseInput` reads as
an option and falls back to the committed one otherwise.

Fields compose: an hour field beside a minute field reads as a time picker,
and a value field beside a unit field as one amount.
