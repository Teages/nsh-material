A custom brand colour replaces the baseline source color. The source here is the
brand's own asset — a person's hex, not a theme value — and the scheme is
generated from it by the library's real scheme generator (the official
material-color-utilities algorithm), so every role in the scope is the value
that source produces.

The preview is a real provider scope: the buttons and the role swatches render
from the generated scheme, and the stage outside it keeps the app's baseline
roles. A brand never edits the shared baseline color data — a page that wants
one scopes it. The **Variant** knob picks one of the nine official variant
algorithms, and **Contrast** the official contrast level from -1 to 1.
