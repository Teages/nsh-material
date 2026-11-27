Sliders come in five Expressive size sets — XS (16dp track), S, M, L and XL
(96dp) — and three behaviours: standard, centered (the fill grows from the
track's midpoint, for a range that straddles zero) and range (`value2` adds a
second handle; the track sorts the two ends even when the slots cross).
Vertical sliders are standard single-mode only; the caller gives the height,
and zero sits at the bottom unless `topToBottom` asks for androidx's top-min.

Passing `step` snaps both the drag and the keys onto that grid; `stops` draws
one 4dp indicator per grid value. `labeled` shows the value indicator above the
active handle while dragging. An `insetIcon` sits inside the leading end of the
track (sizes M–XL, standard sliders); icons outside the ends are the caller's
composition, and an icon riding at the thumb is the `thumb` slot composing the
default bar (`SliderThumb`) with an icon.

The `thumb` and `track` slots replace the default layers, and each receives the
live `SliderState` (both values, the handle's fraction, dragged/focused/
disabled, orientation). The anchor positioning stays the component's.
