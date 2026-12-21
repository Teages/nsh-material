An app bar with search integrates a contained search field between the
navigation slot and the trailing actions. The field aligns at the start, center
or end of the free span, and takes either the bounded policy (filling the span
up to 720dp) or the adaptive policy (filling up to 312dp, then holding it, then
taking half the span), optionally capped by `searchBarMaxWidth`.

The bar pads the top and horizontal system bar insets by default; `insets="none"`
leaves that to the caller. Its scroll behaviors reuse the top app bar's chrome:
`enterAlways` gives up height with the offset, while `exitUntilCollapsed` keeps
the pinned single-row height, and `none` and `pinned` leave the row alone.

Pair it with `SearchView` on the same controlled query and open state; the
view's `returnFocus` can focus the bar's field through its `inputRef`.
