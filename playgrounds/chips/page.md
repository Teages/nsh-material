Chips come in four token sets — assist, filter, input and suggestion — plus an
elevated form for all but input. A filter chip carries a check and puts a
state layer on its container; an input chip is the one with an avatar (24dp,
clipped, 4dp from the leading edge) and is expected to have a remove action.

The pinned hub pins one static 8dp corner and says nothing about corner
morphing. The opt-in `shapes` prop follows androidx's `ChipShapes`: filter and
input chips morph between the unselected, selected and pressed corners; leave
it unset for the hub's static corner.

A chip group gives its chips one Tab stop: the arrow keys rove between them
and the group wraps when the row runs out of width. The chips in it keep their
own presses — the group never selects.
