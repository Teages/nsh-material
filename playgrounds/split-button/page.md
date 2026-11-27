A split button is two segments: the leading action and the trailing toggle that
opens an attached menu of related choices. The halves sit `between-space` apart,
each with its own pill corners, inner-corner morph, border and elevation.

The leading action's label is optional. Omitting it (and keeping an icon) gives
the icon-only leading action; then `actionAccessibilityLabel` supplies the name
it would otherwise lose.

The trailing toggle only opens the menu: it is not a toggle state of its own,
so it stays unchecked. Its accessible name should say it reveals related
choices — "More save options" for a "Save" action.

The attached menu hangs from the trailing segment (below by default, above with
`menuAlign: 'top'`) and repositions to a side with room when its edge is cut
off. A row can be shown but not selectable: it stays visible, focusable and
announces its disabled state.
