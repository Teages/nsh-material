Only top app bars live here: the small bar and the expressive medium and large
flexible bars, which replace the baseline medium and large sets. A search app
bar is the search component's surface — a search field in the bar's place, with
the search view it opens — not a variant of `TopAppBar`.

Trailing actions that no longer fit move into an overflow menu at the bar's
end; `adaptiveActions` measures the row to decide, and `maxVisibleActions` caps
it outright. The scroll behaviors take the page's scroll offset: `none`
changes nothing, `pinned` changes the bar's fill and keeps it in place,
`enterAlways` also gives up its height, and a medium or large bar with
`collapseOnScroll` drops to the small phase once the offset passes its
expanded title row (the expanded height less the chrome row).
