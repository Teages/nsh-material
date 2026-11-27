# Side sheets

A side sheet shows secondary content beside — or over — the pane it complements. It docks to the
trailing edge with the corner-large shape on that side, a title-large headline and an always-present
close affordance in the header.

The standard sheet is inline: it shares the layout with the primary content, which must stay usable
beside it, so it belongs to medium and expanded windows. The modal sheet slides in over a 32% scrim
and traps the keyboard focus; the scrim, the close icon and Escape all dismiss it.

An optional leading icon in the header is a button only when the caller gives it a handler;
otherwise it is decorative and does not dismiss. The pinned action row is left-aligned and reads
dismissive first: Cancel, then the confirming action. The divider above it is conditional.
