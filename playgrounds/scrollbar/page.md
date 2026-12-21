# Scrollbar

m3.material.io has no scrollbar page; the family follows androidx's `Scrollbar`.

`ScrollArea` is a native scroll view with the bar overlaid on its viewport. The bar is not
interactive: it shows the position and amount of the content, and only appears while the content
overflows the viewport. The thumb is 4dp of the `outline` role at 0.7 alpha, with a 2dp track inset
along the scroll axis, and it never shrinks past 24dp.

While `fade` is on (the default), the bar is revealed by a scroll and fades 400ms after the last one;
`fade={false}` keeps it visible instead. `direction="rtl"` moves the vertical bar to the left edge
and mirrors horizontal travel.

With `interactive` the bar takes presses, as androidx's `interactiveScrollbar`: its track is 8dp,
2dp in from the edge, and only that strip is a touch target — the content under the rest of the bar
still scrolls by finger. Dragging the thumb scrolls the content, pressing the track jumps to that
position, and a pointer hovering the track shows the bar and keeps it visible. The thumb is the
`outline` role at 0.70, 0.80 hovered and 0.95 pressed or dragged. A bar that is faded out takes no
press until a scroll or a hover shows it. `InteractiveScrollbar` is the same bar on its own, for a
scroll host the app owns: it takes the scroll metrics as props and reports each press through
`onScrollTo`.
