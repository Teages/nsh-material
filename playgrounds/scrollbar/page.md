# Scrollbar

m3.material.io has no scrollbar page; the family follows androidx's `Scrollbar`.

`ScrollArea` is a native scroll view with the bar overlaid on its viewport. The bar is not
interactive: it shows the position and amount of the content, and only appears while the content
overflows the viewport. The thumb is 4dp of the `outline` role at 0.7 alpha, with a 2dp track inset
along the scroll axis, and it never shrinks past 24dp.

While `fade` is on (the default), the bar is revealed by a scroll and fades 400ms after the last one;
`fade={false}` keeps it visible instead. `direction="rtl"` moves the vertical bar to the left edge
and mirrors horizontal travel.
