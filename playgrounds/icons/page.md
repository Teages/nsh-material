The library ships one procedural icon set: every glyph is drawn on a
`Canvas` on a 24×24 design grid, stroked with round caps and joins, and scaled
to the requested size. There is no font, no network asset and no separate
filled or outlined family — a weight change is the **Stroke width** knob, which
applies to these Canvas glyphs only, since an imported SVG asset cannot be
reweighted.

**Size** scales the same drawing rather than swapping in a different glyph, so
20, 24, 40 and 48 dp are one shape at different sizes. A component's icon slot
accepts a built-in name or Iconify content (an SVG document or an icon object);
the content form keeps its own colors unless it paints with `currentColor`.
