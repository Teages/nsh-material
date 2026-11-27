Checkboxes select one or more items from a list, or turn one item on or off.

## Tri-state

`checked` takes `true`, `false` or `"mixed"`. Pressing a mixed box selects
all (`onChange(true)`); pressing a boolean box flips it.

## Label

A `label` turns the 18dp box in its 40dp state-layer circle into the 48dp
row: the text joins the press target and the one accessibility element. The
layout follows the first mount, so a later `label` does not move it.

## Error and rounded strokes

`error` recolours the outline, container, mark and state layers; it is
ignored while `disabled`, because no disabled-and-error rows are published.
`roundedStrokes` draws the Expressive check with `drawCheck`'s path at 2dp,
round cap and join, on a component-owned canvas; the mixed dash follows the
stroke, and the outline keeps its token border because androidx ignores the
join on a closed round rect.
