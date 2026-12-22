App bars display information and actions at the top of a screen: the small
top app bar and the expressive medium and large flexible bars, which replace
the baseline medium and large sets, plus the integrated search app bar. The
search app bar pairs the bar's navigation slot, trailing actions, safe-area
insets and scroll behavior with an embedded contained `SearchBar`; it stays a
separate component (`AppBarWithSearch`) that shares this catalog page with the
top app bars.

Trailing actions that no longer fit move into an overflow menu at the bar's
end; `adaptiveActions` measures the row to decide, and `maxVisibleActions` caps
it outright. The scroll behaviors take the page's scroll offset: `none`
changes nothing, `pinned` changes the bar's fill and keeps it in place,
`enterAlways` also gives up its height, `exitUntilCollapsed` collapses a medium
or large bar continuously with the offset and then stays pinned at the small
chrome height, and a medium or large bar with `collapseOnScroll` collapses the
same way down to the small phase by the time the offset passes its expanded
title row (the expanded height less the chrome row).

For the search app bar, `searchBarAlignment` places the field at the start,
center or end of the free span between the navigation icon and actions, and
`searchBarWidth` takes either the bounded policy (filling the span up to 720dp)
or the adaptive policy (filling up to 312dp, then holding it, then taking half
the span), optionally capped by `searchBarMaxWidth`. The bar pads the top and
horizontal system bar insets by default; `insets="none"` leaves that to the
caller. Its scroll behaviors reuse the top app bar's chrome: `enterAlways`
gives up height with the offset, while `exitUntilCollapsed` keeps the pinned
single-row height, and `none` and `pinned` leave the row alone. Pair it with
`SearchView` on the same controlled query and open state; the view's
`returnFocus` can focus the bar's field through its `inputRef`.
