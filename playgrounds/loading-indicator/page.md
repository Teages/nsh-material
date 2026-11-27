The loading indicator is the Expressive shape-morph loop. Without a value it runs
indefinitely; with one it freezes at that value — the morph between the circle and
the soft burst, rotated by the progress — and announces the value through the
progressbar semantics. The contained variant draws the same morph inside its
container, which is a background rather than a smaller stage: the inner canvas
takes the whole footprint and shrinks its own drawing.

The hub's variant table is indeterminate-only; the determinate form is the androidx
overload the library exposes through the `progress` prop. It is not the transition
the guidelines warn about: Material 3 does not recommend turning a loading
indicator into a progress indicator, so use one or the other for a given wait.

Give the indicator an accessibility label that describes the purpose rather than
the component — "Loading the news feed", not "Loading".
