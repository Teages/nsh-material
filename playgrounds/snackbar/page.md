A snackbar is a brief inverse-surface pill near the bottom edge of the screen. It
auto-dismisses after 4 seconds without an action and stays until it is dismissed
when it has one, unless a duration — a number of milliseconds, or the `short`,
`long` or `indefinite` preset — says otherwise. The message is clamped to two
lines; an action can move to a third line of its own.

The pill takes a controlled `open` flag and reports a dismissal; the app owns the
flag and the content it shows. `SnackbarHost` is the queueing form: it renders the
first `maxVisible` entries of the caller's queue and reports the id it wants
removed — it never edits the queue itself. In the host, an action press reports the
action and then the dismissal, because the entry leaves either way; a standalone
pill reports only the action and leaves that decision to its caller. One snackbar
at a time is the guidance.

Custom content goes in the children slot. It replaces the default message row but
keeps the pill's container and motion, so it owns its own labels and affordances;
the `message` is then only what is announced. A snackbar never takes focus and
never blocks the screen, and it is not an alert: what it says is announced, and the
caller should repeat lasting feedback elsewhere in the UI.

On web, pressing `Alt+G` moves focus to the action of the most recently shown
snackbar that has one, so a keyboard user can act on it without tabbing to it
first; the shortcut is bound only while such a snackbar is open, and it does not
move focus when the snackbar appears.
