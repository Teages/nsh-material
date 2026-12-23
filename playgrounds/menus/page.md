A menu is anchored to the view that opened it. The panel hangs from the
trigger's bottom edge by default (`align`) with an 8dp gap (`gap`), and the
gap and the alignment only place it — the panel's own tokens come from the
menu namespace.

The baseline menu's rows can lead with an icon, trail with a shortcut or an
icon, and carry supporting text. Passing `selected` (either value) fills the row
with the selection and draws its trailing check; the row reports as a radio item
by default, or a checkbox item with `selectMode="multiple"`. A divider groups
rows; a row with a `submenu` opens the cascading panel beside itself, never over
itself.

The Expressive vertical menu is the default; `variant="baseline"` opts into the
legacy M3 menu. Expressive menus add `MenuSectionLabel` rows, colour styles
(`standard`, `vibrant`), `MenuGroup` containers and `MenuGap` spacers: each group
is its own rounded surface with position-aware group and item shapes, separated
by a transparent gap. A scrollable menu scrolls with a persistent scrollbar
only once its entries no longer fit, capped at `maxHeight` (default
`windowHeight - 96`); one that fits is not clipped, its groups' shadows
included. An anchored menu is also held to the room it has on its trigger's
side (the overlay reports it), so a long list never runs past the window,
and it still opens above its trigger when it fits there whole.

The field forms build on the same menu: an exposed dropdown shows the
committed value in a read-only field; an editable exposed dropdown accepts
typing and filters the list by it; a multi-autocomplete collects several
choices as input chips in the field. Each takes `variant` (`"outlined"` or
`"filled"`) and defaults `appearance` to `"expressive"`, the same field a
sibling `TextField` draws; `ExposedDropdown` and `AutocompleteField` take
`"baseline"` to opt into the select and autocomplete token sets. A field's
menu scrolls by default (`menu.scrollable`), held to the room under the field;
`menu={{ scrollable: false }}` opts out.

A field's menu rows can be composed by the caller: passing `children` to
`ExposedDropdown`, `AutocompleteField` or `MultiAutocompleteField` replaces the
built-in option rows with static JSX or a render callback that receives a
reactive scope (`query`, `select`, `toggle`, `close`, …). Their `open`,
`onOpenChange` and `menu` props control the panel and forward menu behavior.
For custom anchors, `FieldMenuBox` wraps any trigger and menu content with the
same open-state scope, measured field width and optional option-field tokens.
