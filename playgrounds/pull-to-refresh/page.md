m3.material.io has no page for pull to refresh; the component follows the androidx
`PullToRefreshDefaults` implementation. It wraps nsh's native refresh host: the
scroll reports the pull, and the wrapper draws the Material chrome itself — a 40dp
`surfaceContainerHigh` box that follows the pull and carries a level-2 shadow only
while pulling or refreshing.

The default chrome is replaced by the `indicator` slot, which receives the pull
value, so the app can draw its own indicator while the wrapper keeps the geometry.
When the pull passes the threshold the wrapper calls `onRefresh`; `refreshing` is
controlled by the caller, and a refresh is never started while it is true or while
the area is disabled.

A desktop mouse cannot pull. The scroll carries a "refresh" accessibility action
for the same trigger, and that action is also the path for assistive technology,
which cannot perform a pull gesture.
