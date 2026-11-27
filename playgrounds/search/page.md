Search pairs the query pill with the focused surface it opens.

`SearchBar` is the entry point: a controlled `value`, a leading slot that
defaults to the search glyph (passing `null` hides it), a trailing slot
(omitted, a nonempty query grows the auto-clear action), optional trailing
actions and an avatar. `variant: "divided"` swaps the contained pill's
morphing focus margins for a flat bar, and `constrainWidth` clamps the pill
to 360–720dp unless the host sizes it.

`SearchView` is the focused state in two layouts: `fullScreen` fills the
window, `docked` is a popup over a scrim. Both own the open flag — back, a
scrim press and Escape request `onOpenChange(false)`, while `onSubmit`
reports the query without closing. Results come from a caller slot or from
the built-in `resultItems`, whose rows form one Tab stop with arrow
navigation.
