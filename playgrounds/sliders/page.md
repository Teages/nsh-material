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
disabled, orientation). The anchor positioning stays the component's. A `thumb`
slot draws the whole thumb, its keyboard focus ring included: M3 specs a ring
for the default handle only, so the component paints none inside the slot, in
single and range mode alike. In range mode the slot sits beside the thumb's
accessibility box rather than inside it, so `state.focused` is its only focus
channel there and reads a pointer focus as a keyboard one (nsh has no JS
focus-visible signal); in single mode the root's `group/md-slider` reaches the
slot, so `group-focus-visible/md-slider:` can gate a keyboard-only ring.
