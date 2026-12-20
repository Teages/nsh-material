The modal variant covers the page with a scrim; the standard variant is a
permanent dock beside the content, and the dismissible one is that dock while
its `open` flag is true. The sheet is 360dp unless its host is narrower, and
a docked variant takes the height its host gives it.

The drawer reports a dismissal on the scrim, Escape, the system back and a
dismissing drag. A destination press reports its id only: the caller owns
`open` and decides whether a selection closes the sheet. Without `onDismiss`
every attempt is refused.
