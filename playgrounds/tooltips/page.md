A plain tooltip is a short single-line label pill on the element it describes. A
rich tooltip is the larger card: an optional headline, its body text, at most two
text actions and an inline link. Both share the same reveal rules — a long press,
a hover or a keyboard focus, plus a quick tap for a persistent rich tooltip — and
both can instead be driven by the caller with `trigger="controlled"` and `open`.
The knob view defaults to `trigger="controlled"`: the neutral wrapper keeps its
inner anchor as the keyboard stop, so Tab reaches it with a visible ring and
Enter or Space opens the tooltip. A gesture (`longpress`) tooltip on a `neutral`
wrapper is pointer/touch-only by design — use the `anchor` wrapper or
`controlled` when keyboard activation is needed.

Only one tooltip shows at a time: another taking the slot asks the first one to
hide through `onDismiss`. A rich tooltip with an action or a link is persistent
until it is dismissed; without one it auto-hides after 1500ms by default, and a hover reveal
ends when the pointer leaves instead. On desktop a hover reveals after a short delay
(`delay`, 400ms by default), skipped when the pointer moves on from another tooltip that just
closed. A caret-less pill is an overlay: no container clips it, stays inside the window, and
wraps an over-long plain label instead of running past the viewport.
Keyboard
focus stays on the control the tooltip describes.

The caret that points at the anchor is opt-in — androidx's mechanic rather than a
published token row — and takes one of four placements. The wrapper's mode matters
for assistive technology: `"anchor"` makes the wrapper one element that offers the
tooltip as a labeled action, while `"neutral"` keeps it out of the tree and the Tab
order so a control inside keeps its own role and focus.
