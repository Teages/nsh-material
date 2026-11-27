# Divider

A divider is a 1dp `outline-variant` rule that groups content. It is decorative: the accessibility
guidance sets no contrast minimum for it.

`inset` keeps the rule aligned with a list's leading content: `start` insets the leading edge by
16dp, `end` the trailing edge, `both` each side.

`orientation="vertical"` draws the same rule at a fixed 1dp width and stretches it with its parent
row — androidx's `VerticalDivider`. Vertical dividers take no insets.
