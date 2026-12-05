The library vendors the 35 public androidx `MaterialShapes` constructions with
their numbers verbatim and draws every one of them; the first seven are the
loading indicator's cycle, in cycle order, and the rest follow androidx's
declaration order. The static cards draw the cubic outlines produced by the
`RoundedPolygon.kt` parametrization. An unsmoothed corner uses a cubic
approximation of a circular arc. A smoothed corner adds two flanking curves.

The morph playground and loading indicator use a shared 72-ray grid. A
shape from this library can be either endpoint of a morph that interpolates
the radii on that grid.
