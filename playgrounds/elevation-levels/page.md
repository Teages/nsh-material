Elevation is the distance between two surfaces on the z-axis, expressed in six
levels: 0 rests on the surface and 5 is the highest. Material raises a surface
in two ways, and both are shown here.

A shadow is the level's own token (`md.sys.elevation.level*`) — one box-shadow
per level, tinted with the scheme's shadow role. Tonal elevation raises a
surface without a shadow: the fill becomes the surface-container role that
stands at the level. The **Tonal** knob swaps one for the other on the same
level, so the two mechanisms can be compared directly.

Both come from the library's baseline elevation data, so the shadow and the
roles shown are the spec's values.
