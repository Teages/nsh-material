The scale is linear on `space100` (8dp = 1x): `space0` and the 1x–9x
multiples, plus the nested 0.25x, 0.5x, 0.75x and 1.25x units used for common
layouts. A product's custom units are its own extension and are deliberately
absent from the system scale.

Each bar is exactly its token's width. A spacing token is a number of points
put into a style's width, padding or gap; it has no named style of its own. MD3
density is 1:1 here, so a dp is a pt.
