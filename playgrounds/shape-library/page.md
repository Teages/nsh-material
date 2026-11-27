The library vendors the 35 public androidx `MaterialShapes` constructions with
their numbers verbatim and draws every one of them; the first seven are the
loading indicator's cycle, in cycle order, and the rest follow androidx's
declaration order. The seven shapes whose corners use a non-zero smoothing
value are expanded with the official `RoundedPolygon.kt` corner-cubic
parametrization, not approximated.

Each construction is sampled onto the same 72-ray vertex grid. That is what
makes any two of them morphable: a frame between two shapes is a per-vertex
radius interpolation, so a shape from this library can be a start or an end of
the same morph the loading indicator runs.
