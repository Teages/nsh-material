The six patterns answer different moves. A top-level change fades through: the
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
