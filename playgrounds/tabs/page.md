Primary tabs carry the 3dp inset indicator and secondary tabs a 2dp full-width
one. A stacked icon raises the primary row to 64dp; the leading-icon
composition puts the icon beside the label instead.

`scrollable` wraps the row in a horizontal scroll: tabs then shrink-wrap their
content (minimum 90dp) instead of sharing the widest width, so give the row a
bounded width. `align` is the fixed row's group alignment, and it has little
room to show when the tabs already fill the row.

`indicator` replaces the default bar with the caller's element, positioned from
the measured tab frames the slot receives.
