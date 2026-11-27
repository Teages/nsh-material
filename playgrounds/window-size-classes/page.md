# Window size classes

A window size class is a label for how much room a window has. Material names
five, and an app changes its layout at each cutoff rather than at a pixel size:

| Class | Width |
|---|---|
| Compact | under 600pt |
| Medium | 600–839pt |
| Expanded | 840–1199pt |
| Large | 1200–1599pt |
| Extra-large | 1600pt and above |

The class is the first thing a layout decides. A compact window shows one pane;
a medium one can hold a list beside its detail or a rail beside its content; from
expanded up there is room for both panes and a permanent drawer.

The library's own responsive rules use the three lower cutoffs — the navigation
suite's chrome picks the bar under 600pt, the rail under 840pt and the drawer
above it, and the canonical feed splits into two columns at 840pt — so an app
that needs the large and extra-large refinements adds them itself.

`windowSize()` is the surface the app renders into (the screen, the window, or
the host view an app is embedded in). It is reactive: read it in a JSX expression
or a `computed` and the layout follows a resize or a rotation without a listener.

The width knob here names a width to classify, so the whole scale can be read
without resizing the window; the card above it reads the window the playground
itself runs in.
