Every role renders through `typeStyleFrom(md, role)`, so its size, line height,
weight and tracking come from the same token tree the components read. The 15
roles are display, headline, title, body and label, each in large, medium and
small, from display large (57/64) down to label small (11/16).

The scale is a set of roles, not a set of sizes to pick freely: a display role
is for short, high-emphasis text, a body role for reading, and a label role for
controls and supporting text.
