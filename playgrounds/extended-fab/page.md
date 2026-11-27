The extended form is the labeled FAB: the extended size sets are small (56dp),
medium (80dp) and large (96dp), and the label's presence is what makes the form
extended.

Unlike standard FABs, extended FABs do not require an icon; with only a label
the container stays text-only.

`expanded` is the controlled expand/collapse. `undefined` keeps the static form
(labeled whenever a label is set); `false` collapses it to a square of the
extended row's height — not the 40dp small FAB — and `true` shows the icon and
label, morphing between the two on the layout spring.
