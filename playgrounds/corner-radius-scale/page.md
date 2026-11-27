The corner radius scale is the `md.sys.shape.corner.*` set: 0, 4, 8, 12, 16, 20,
28, 32 and 48 dp, from none to extra extra large. Every Material component
takes its shape from these tokens.

The last step is not a fixed radius. `full` is container-relative: it clamps to
half the container's smaller side, so a square becomes a circle and a wider
container becomes a pill. The **Size** knob shows that — one token on three
containers — while every fixed token stays the same radius whatever the box.
