The hub sizes the handle 16dp off, 24dp on or with an icon, and 28dp pressed, but
nsh cannot animate width or height, so one 24dp box carries every diameter as a
scale (16/24, 28/24) — two animating sizes let the release overshoot the 28dp
maximum. The slide runs 20dp: androidx's 24dp `maxBound` less a 4dp inset.

The hub grows the handle "when tapped or dragged", androidx on tap alone, so the
drag is this library's: a horizontal pan claimed past the 6pt axis lock, whose
grant cancels the press, released past the midpoint of the travel to select.
Velocity is never consulted — the hub publishes no rule for it.

The hub files the hover and focus state layers under the track, but the drawn
hover feedback is androidx's unbounded 40dp circle on the handle, so the circle
rides the handle and no blend touches the track. Focus paints no circle: the
hub's states figure rings the focused track alone. The pressed ink stays clipped
to the track's rounded frame while that circle extends past it: nsh clips only
through a style's `overflow`, never through a corner radius.

A press snaps, androidx's `SnapSpec` landing the 28dp diameter and the offset at
once, so a flip under the finger only re-snaps the slide. Disabled applies the
hub's single 0.12 track opacity to the outline as well and draws no glyph at
all. The accessibility label defaults to "Switch", the track holding no text.
