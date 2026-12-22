Where the hub and androidx disagree the hub wins: a disabled label and icon are
`on-surface` at 0.38, the outlined border `outline-variant`, and every disabled
container fills `on-surface` at 0.10 — even the outlined and text styles, which
androidx leaves unpainted.

The hub's `focus.indicator` rows survive in its deprecated `<variant>-button`
sets only, the current sets publishing none, and every variant still draws the
ring. Hovered elevation is deprecated too and stays unpainted; the small size
takes the 16dp padding in place of the legacy 24dp.

A selected toggle wants a filled glyph, and where none exists the hub says to
"increase the weight" without a number: 2.5, one step above the 2-grid build
stroke. The set only strokes, so `favorite` and `star` are filled by name and
any other built-in takes that stroke — unless `selectedIcon` replaces the glyph.

The hub sets no minimum width, so androidx's `ButtonDefaults.MinWidth` supplies
58dp. A width-bounded label wraps instead of clipping — the guidelines want a
single line, the accessibility page allows two at 200% text. Loading keeps the
leading slot's width, the icon mounted and hidden under the spinner, so the
button does not resize mid-action.

Wrapped in a neutral `Tooltip`, the button describes itself with the pill through
`accessibilityDescribedBy`; an empty tooltip, or one whose text matches the
button's own accessible name (`accessibilityLabel`, else `label`) after trimming,
is skipped.
