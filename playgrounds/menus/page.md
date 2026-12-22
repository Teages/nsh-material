A menu is anchored to the view that opened it. The panel hangs from the
trigger's bottom edge by default (`align`) with an 8dp gap (`gap`), and the
gap and the alignment only place it — the panel's own tokens come from the
menu namespace.

The baseline menu's rows can lead with an icon, trail with a shortcut or an
icon, and carry supporting text. Passing `selected` (either value) turns a row
into a radio item and draws its trailing check. A divider groups rows; a row
with a `submenu` opens the cascading panel beside itself, never over itself.

The Expressive vertical menu is the default; `variant="baseline"` opts into the
legacy M3 menu. Expressive menus add section labels, two colour styles
(`standard`, `vibrant`), and `MenuGroup` containers: each group is its own
rounded surface with position-aware group and item shapes, separated by a
transparent gap. Once a menu is scrollable it caps its height at `maxHeight`
(default: the window's) and scrolls with a persistent scrollbar.

The three field forms build on the same menu: an exposed dropdown shows the
committed value in a read-only field; an editable exposed dropdown accepts
typing and filters the list by it; a multi-autocomplete collects several
choices as input chips in the field.

A field's menu rows can be composed by the caller: passing `children` to
`ExposedDropdown`, `AutocompleteField` or `MultiAutocompleteField` replaces the
built-in option rows with static JSX or a render callback that receives a
reactive scope (`query`, `select`, `toggle`, `close`, …). Their `open`,
`onOpenChange` and `menu` props control the panel and forward menu behavior.
For custom anchors, `FieldMenuBox` wraps any trigger and menu content with the
same open-state scope, measured field width and optional option-field tokens.
