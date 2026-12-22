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
ends when the pointer leaves instead. A plain tooltip is transient the same
way unless `persistent` is set: then, once a hover, a focus, a long press or
the controlled `open` reveals it, it stays up until something dismisses it —
Escape, a press outside its anchor, a press on the anchor itself, another
tooltip taking the slot, or the `open` flag. On desktop a hover reveals after a short delay
(`delay`: 400ms on `Tooltip`, 0ms on `RichTooltip`), skipped when the pointer moves on from
another tooltip that just closed. A caret-less pill is an overlay: no container clips it, stays inside the window, and
wraps an over-long plain label (at 320dp at most) instead of running past the viewport.
Keyboard
focus stays on the control the tooltip describes.

The caret that points at the anchor is opt-in — androidx's mechanic rather than a
published token row — and takes a placement: above, below, start or end. The
wrapper's mode matters for assistive technology: `"anchor"` makes the wrapper
one element that offers the tooltip as a labeled action, while `"neutral"` keeps
it out of the tree and the Tab order so a control inside keeps its own role and
focus. While a pill is mounted, its view is named by the trigger's
`accessibilityDescribedBy`, so screen readers read the tooltip after the
trigger's name: in `"anchor"` mode the wrapper carries it, and in `"neutral"`
mode the control inside describes itself through a shared scope (`Button`,
`IconButton` and `Fab` read it). An empty tooltip, or one whose text matches the
trigger's accessible name after trimming, is skipped to avoid redundant speech.
