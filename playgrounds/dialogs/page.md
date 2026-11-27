# Dialogs

A dialog interrupts the flow for one decision. There are two sets, and the
choice between them is the task, not the emphasis: **basic** for a prompt with
a headline, a body and up to two actions, **full-screen** for a multi-step task
that owns the whole surface.

## The basic dialog

The card is an `alertdialog` named by its headline. Its parts are optional in
the hub: an icon above the headline, a body, a divider above the actions, and
the actions themselves — a cancel/confirm pair at the end of the card. A dialog
with no action at all is legal; the actions are dropped when the caller passes
neither.

Block content goes in the `form` slot, beside the body and above the actions,
not inside the body text.

## The full-screen dialog

A full-bleed surface with a 56dp header: the close icon at the start and the
caller's text action (Save) at the end. The header action is never disabled and
never opens a second dialog. Since it covers the window, the header carries the
way out, and a divider under it is optional.

## Focus and dismissal

The first interactive element gets the focus when the dialog opens, so a form
whose field should be the first stop names it through `initialFocus`; the first
action (or the card) is the default. A scrim press, Escape, back or a swipe asks
the caller to close — omitting `onDismiss` refuses every one of them.
