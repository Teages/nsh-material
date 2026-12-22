# Carousel

A carousel is a row of items that scrolls on and off the screen. Its layouts are
keylines over a measured viewport: **multi-browse** (a large item and a small
one), **uncontained** (uniform items that flow past the edge), **hero** (one
large item, start- or center-aligned), **multi-aspect** (each width from the
item's aspect ratio) and **full-screen** (one item at a time). **Fading** is a
library extension: the multi-browse keylines with a scroll-linked alpha as items
leave — the Material sources define no fading layout.

## Orientation

The `orientation` prop picks the scroll axis, `horizontal` or `vertical`. Every
layout scrolls horizontally by default except **full-screen**, which scrolls
vertically: its items fill the container width and stack with the 16dp gap.
Setting `orientation` overrides either default, so full-screen can be a
horizontal pager and any other layout can become a vertical column.

A vertical carousel moves between items with the Up and Down keys; selection
changes announce the current item ("…, 2 of 8").

## What an item is given

`renderItem` receives the item's visible width, its height, whether it holds the
focal keyline, and its parallax translation — a media layer may ride the scroll
inside the item while the text stays put. The width changes continuously while
scrolling, so an item that hides its title when it shrinks reads the width where
it paints rather than once at setup.

## Item text

A large item keeps the title and the label, a medium item hides the title, and a
small item (40–56dp) paints no sentence that would collapse to an ellipsis.

## Show all

Accessibility guidance asks for a way to reach every item off the row: `showAll`
renders a trigger — the header's trailing arrow button (which also scrolls the
row to the end) when there is one, or a trailing text button under the row when
there is not — and calls `showAll.onPress()` so the caller opens a dedicated,
vertically scrolling page of all items.

The container is a named `group` — nsh has no carousel role, and a labelled
non-container role would swallow the items on iOS — while each item is one
`button` labelled "…, 2 of 8" through `itemLabel`.
