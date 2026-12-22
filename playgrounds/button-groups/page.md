The group comes in connected and standard variants. A **connected** group
draws one silhouette whose segments share the surface width; a **standard**
group keeps independent buttons that hug their content, grows the held button
by the published 15% and flips the selected button's shape. Both use the same
size sets.

An option may carry a label, an icon, or a caller-built element as its whole
content. With `content`, the segment's chrome, silhouette, selection fill and
press expansion stay managed, while the caller owns the element's colour — a
selected option's label reads on the secondary container.

A vertical group stacks the connected segments. Its expand-on-press variant
shares a definite height that the caller supplies; the pressed segment grows by
15% of its resting share and the neighbours fund it, exactly as the horizontal
group shares a width.

The trailing overflow descriptor collapses the options from an index onward
into a more-vert menu, keeping their state; the caller decides the breakpoint.
