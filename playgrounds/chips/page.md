Chips come in four token sets — assist, filter, input and suggestion — plus an
elevated form for all but input. A filter chip carries a check and puts a
state layer on its container; an input chip is the one with an avatar (24dp,
clipped, 4dp from the leading edge) and is expected to have a remove action.

Filter and input chips are **M3 Expressive by default** (`appearance`, the
`md.comp.chips.*` set): a 12dp unselected corner that morphs to 8dp while
pressed on the standard fast-spatial spring and is fully rounded when
selected, a 4dp gap between the chip's elements, an input chip with an avatar
fully rounded at rest, and an unselected leading icon on surface variant.
`appearance="baseline"` reverts to the M3 baseline sets: the pinned hub's
static 8dp corner and 8dp gap. A group takes `appearance` too and hands it to
every chip.

The baseline hub pins one static 8dp corner and says nothing about corner
morphing. The `shapes` prop is androidx's `ChipShapes`, a ladder of unselected,
selected and pressed corners that REPLACES the appearance's default (an avatar
chip's pill included); under the baseline appearance it is what opts a chip
into morphing. `CHIP_SHAPES` is androidx's own ladder.

Assist and suggestion chips have no expressive set: they keep their baseline
rows under either appearance. The M3 Expressive update recommends an
extra-small button in their place for new designs.

A chip group gives its chips one Tab stop: the arrow keys rove between them
and the group wraps when the row runs out of width. The chips in it keep their
own presses — the group never selects. With `selectionMode="single"` the group
is a radio group: its selectable chips report the radio role with their checked
state, Tab enters on the selected chip, and the caller's press handler keeps
exactly one chip selected. A lone selectable chip reports the checkbox role
unless `selectionRole` says otherwise.
