Five emphasis variants share the size sets: standard, filled, tonal, outlined and
the component-owned `tinted`, which has no hub or AndroidX token set of its own.

Sizes are XS (32dp), S (40dp, the default), M (56dp), L (96dp) and XL (136dp).
Below 48dp the press target grows to the minimum around the visual container.
The round silhouette is the default; `shape="square"` uses the per-size square corner
(12 / 12 / 16 / 28 / 28dp) and shares the pressed corner with round.

The width configuration is the container's horizontal padding around the icon:
`narrow`, `default` (the default) and `wide`.

A toggle is a button that passes `selected`: it uses the variant's toggle rows,
inverts its resting shape and morphs it on a press, and reports its pressed
state. `selectedIcon` replaces the glyph while selected.

`tooltip` adds a label that reveals on hover, long press or keyboard focus
(`expanded` suppresses the focus reveal); the wrapper is neutral — out of the
accessibility tree and the Tab order — so the button stays the one element and
the one stop. Omitted, the tooltip falls back to `accessibilityLabel`;
`tooltip={false}` turns the pill off while `accessibilityLabel` still names the
button. While mounted, the pill describes the button through
`accessibilityDescribedBy` unless its text matches the button's accessible label
after trimming.
