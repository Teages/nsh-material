# States

A component's state is the feedback it paints on itself as it is pointed at,
focused, pressed or dragged. The library paints these layers in the component —
a `Button` or a `Card` carries its hover and focus layer on the element itself
and clips the ink ripple to its own rounded frame — so nothing in an app has to
draw them, and what the playground shows is the component's real state.

| State | What the person did | Where the layer comes from |
|---|---|---|
| Hover | A pointer rests on the surface | `hover:` styles and `onMouseEnter` |
| Focus | The keyboard moved the focus (Tab) | `focus:` — the keyboard's cue |
| Pressed | A press is held on the surface | the ink ripple plus the pressed layer |
| Dragged | A drag moved a control | the control's own drag geometry |

A disabled surface takes no press and paints no state layer of any kind.

Focus is the keyboard's cue, not a press's: `focus-visible` shows when the
keyboard moved the focus, while a focus a press or a tap left behind draws only
`focus:`. A ring on the resting style would frame the first item after every
click.

The slider is the drag control: its handle narrows while dragged and, with
`labeled`, the value indicator appears above it. A drag reports through
`onChange`; the value stays the caller's.
