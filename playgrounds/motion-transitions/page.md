Motion transition patterns answer different moves. A top-level change fades through: the
old content fades out, the content swaps, the new content fades in. Forward and
backward slides one page into a hierarchy and reverses on the way out; lateral
does the same between peers, in unison and without a fade. A container
transform grows a card into a detail surface and back. Enter and exit plays an
element on its own, and skeleton loaders hold the place of content until it
arrives.

The slide distance follows androidx: a shared-axis slide is 0.2 × the pane's
width, measured by the playground, and a lateral slide is the whole width. The
container transform measures both frames (the card and the destination) and
maps the target onto the source; its content fades in once the container
arrives.

`navigationSharedAxis(md, { width })` builds the androidx horizontal shared-axis
preset for destination switches. It returns the canonical forward
`PageTransition`; `createPageTransition().go(spec, direction, swap)` applies
`forward` or `backward` once through `withDirection`, so forward enters from the
trailing side and backward mirrors the slide. The fade runs a 90 ms linear ramp
after a 50 ms delay, RTL mirrors the horizontal axis,
`navigationDirection(fromIndex, toIndex)` picks the direction from an ordered
destination list, and reduced motion keeps only the fade. The prebuilt
`navigationTransitions.sharedAxis` / `.forward` / `.backward` presets and
`createNavigationTransition(md, direction, options)` cover direct `Motion.play`
consumers without handing an already-directed spec back to the page controller.
