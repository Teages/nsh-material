Badges mark notifications, counts or status on navigation items and icons. A badge
with neither a count nor a label is the 6dp dot; a count renders as the large pill
and is capped at `999+`; a short text label also makes the large pill and wins over
the count. A zero count stays hidden unless the badge asks for it.

A badge pins to its host's top-trailing corner. The measurements are written from
the leading and bottom edges, so the dot keeps a 6dp inset and a pill grows outward,
while the count pill keeps its 12dp horizontal and 14dp vertical offsets. When the
badge is built outside the element it belongs to, it pins to the box it is placed in
instead of wrapping a child.

The common placement rides the **icon**, not the tap target around it: a 24dp
relative box holds the icon and the badge family's `BadgeSlot` sits on its corner,
which is what the navigation chrome itself does. A pill can hang past the icon's
trailing edge, so a host that clips its content crops a pinned badge — a wide pill
needs a host that does not.
