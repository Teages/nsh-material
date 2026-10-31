# Token stack — provenance, conflicts, decisions

The record behind the L1 design data (`src/foundation/tokens/*.json` + each
family's `src/components/<family>/tokens.json`), `src/foundation/theme.ts`
(L2 resolution) and the rebuilt `src/components/button/index.tsx` (L4 reference component).
Every value in the data files cites its source; this file records the
conflicts, the rulings and the framework deviations.

## Where a value lives now (2026-10-31, token-stack v2)

The stack gained a **token layer above `theme.ts`**: every value a component
paints is addressed by its final long path, and one resolver serves both the
component and the app.

| Kind of value | Home | Read through |
|---|---|---|
| **Published color hexes** (the 34 `md-*` light/dark roles, `md-space-*`) | `theme.json` (unchanged) — they must stay byte-identical to the class path | `md.sys.color.*` nodes; a scope's scheme overrides them |
| **Reference tones** (`md.ref.palette.*`) | computed: the reading scope's scheme ladder, else the classic baseline ladder (`src/color/baseline.ts`) | `md.ref.palette.<name><tone>()` |
| **Numbers, flags, geometry** (typescale, corner radii, elevation, motion, springs, component sizes/shapes/widths) | `src/foundation/tokens/sys.json` + each component's own `src/components/<family>/tokens.json` — still the cited design data | `md.sys.*` (sys) and each component's own `md.comp.*` defaults (component) |
| **Color *references* and *derivations*** (`→ sys.color.primary`, `on-surface @0.38`) | the component's `src/components/<family>/tokens.ts` — a reference is CODE, not data | `useCompTokens<XTokenContract>("<name>", <X>_TOKENS)` inside the component — the name is required and first; `md.comp.<name>.*` for a theme that registers the same defaults in `defineMaterialTheme({ comp })` |

Rules that follow from it:

- **One leaf, one home.** A component JSON no longer carries color rows: those
  columns were dead data the moment the definitions existed (nothing read them
  and nothing could fail), so they were deleted with their provenance moved into
  the definition file's header.
- **Overrides are keyed by the final long path** (`sys.color.primary`,
  `ref.palette.primary40`, `comp.button.filled.container`). Resolution walks the
  scope chain nearest-first; an absent leaf keeps walking, so overriding one
  leaf never disturbs its siblings. `scheme={null}` is the explicit reset.
- **A component default is one of three forms**: a literal (an object literal
  is ALSO a group — see the token node model), a type-locked *reference*
  returning a `TokenNode` (`(md: BaseTheme) => md.sys.color.primary`), or an
  explicit `derive((md) => …)` for a composed value. Calling a token in a
  default does not compile; a component token may only reference `ref`/`sys`
  (its parameter type has no `comp`), which keeps the graph acyclic. An object
  value needs no wrapper: a plain object default is read field by field, and an
  override merges into it field by field (arrays are replaced whole).
- **A component renders unregistered**: its defaults live in its own definition.
  Registering it in an app theme is what adds `md.comp.<name>` to that app's
  type and makes those paths overridable — the registration key must match the
  required first argument the component passes to `useCompTokens`.

Migration status (2026-10-31, history): **every component family with applied
color tables is migrated** — each family's `src/components/<family>/tokens.ts`
(41 tables; IconButton keeps its own `button/icon-button-tokens.ts`), each
family's color columns removed from its JSON. (History: those files were written under
the earlier `defineComponentTokens`/`useComponentTokens` wrapper, which the
direct `useCompTokens` API has since replaced — same defaults objects, no
wrapper.) That covers Button, IconButton, Checkbox, Radio,
Switch, Card, Divider, Progress, Chip, Badge, SegmentedButton, SplitButton,
ButtonGroup, NavigationBar, NavigationRail, NavigationDrawer, Tabs, List,
TextField, SearchBar, SearchView, Menu, SideSheet, Tooltip, RichTooltip,
TopAppBar, Snackbar, Slider, BottomSheet, FAB, FabMenu, LoadingIndicator,
Carousel, ScrollField, Scrollbar, Dialog, TimePicker, DatePicker,
DateRangePicker.

What is deliberately NOT a component token:

- **`md.sys.color.onSurface` in `src/foundation/icon.tsx`** — an Icon's default color, which every
  component overrides with its own content token (icons draw on Canvas and
  cannot inherit).
- **`md.sys.color.surfaceContainerHighest` in `src/foundation/transition.tsx`** — the container-transform overlay's
  background: a motion primitive, not a component surface.
- The **exposed-dropdown / autocomplete field** inside the menu is a composite:
  its colors are `md.comp.menu.autocomplete.*` (6 leaves), the filled-field
  anatomy the pre-token code hard-coded — the hub publishes no menu-specific
  field rows.
- **Pure data components** with no applied colors (`spacing`,
  `pull-to-refresh`) and the shape library.
- **State-layer opacities** stay `sys.state` / `STATE_LAYER_OPACITY` (one value
  read by many components), except where a component token publishes its own
  opacity leaf (`carousel.disabled.containerOpacity`, `scrollbar.thumb.opacity`,
  segmented/button-group `contentOpacity`).

One deviation recorded with the tooltip migration: `typeStyle()` reads
`sys.json` (androidx v31.0.11), so the rich tooltip's body tracking is 0.2, not
the legacy `typography.ts` `TYPESCALE` 0.25 — the sys table is the authoritative
one, and the tooltip pair is the first place where the two disagreed. A theme
may now override ONE field of a role (`sys.type.<role>` is a single object
value, merged field by field): `{ fontWeight: 700 }` keeps the baseline size,
line height and tracking; a whole `TextStyle` replaces every field it names.

## Token node model

Every `md.*` value is addressed as a **node**, not a pre-built leaf. A token is
a PATH; a node is a handle to one path in one scope.

```ts
md.sys.color.primary              // a node — nothing is read
md.sys.color.primary()            // the value at that path
md.sys.type.bodyLarge             // a node
md.sys.type.bodyLarge.fontWeight  // a node (one field of the object)
md.sys.type.bodyLarge.fontWeight()// that field's value
md.sys.type.bodyLarge()           // the effective object at that path
md.sys.color()                    // the whole color group as one object
md.ref.palette()                  // the reference palette, likewise
```

**Path vs read boundary.** Property access only EXTENDS the path; calling the
node (`node()`) resolves the value. Building or descending a node resolves
nothing, so a tree costs nothing until it is read. TypeScript owns path
validity and value types (a node maps an object value to a node per field, so a
wrong field is a compile error); the runtime only addresses paths.

**Objects are both groups and values.** There is no "is this a group or an
object-valued leaf?" decision to make: for an object value `md.title.fontWeight()`
reads one field and `md.title()` aggregates the effective object, and the two
always agree. A definition does not need a marker type or a schema pass for
this.

**Native animation nodes are LEAVES.** nsh's `AnimatedNode` (what
`createAnimatedValue(...)` and `.interpolate(...)` return) is an object at the
value level, but it is ONE value to the token layer: property access extends a
path, while the CALL at that path returns the node ITSELF — same identity,
same native graph. The token layer never evaluates it to the current frame,
never rebuilds `{ __av: id }`, and never exposes its graph members
(`add`, `interpolate`, …) as token paths or override fields. The runtime
recognises it by the real class (`instanceof AnimatedNode`, the class nsh
exports; `__av` is only nsh's wire encoding, not a JS shape to sniff for), so a
default, a `derive(...)` result, a reference's value and a theme override all
stay leaves through the contract, the override type and the read.

Whether a slot may hold a node is the CONSUMING field's decision, not a
global token rule: `ViewStyle["backgroundColor"]` (and `borderColor`,
`shadowColor`, a text's `color`) accepts `ColorValue | AnimatedNode`, while
`ViewStyle["borderStartColor"]` (and `withAlpha` / `blend` / a ripple color)
is `ColorValue` only. A token used in several places must satisfy ALL of them,
which is why a color that is mixed with `withAlpha`/`blend` stays a static
`ColorValue` (the component-token files record those exceptions).

**Arrays are ONE value.** An override replaces the whole array (never merged by
index), but the indexes a tuple declares — and every index of a plain array —
are readable as nodes. Array METHODS are not token paths: no `push`/`map`, and
`length` is only special if the contract itself names a field `length`.

**Optional fields.** A value type with an optional field reads `undefined` for
an absent one (`node.field()` yields `undefined`); presence is the definition's
and the overrides' business, not the resolver's. A field NODE is always there —
no `?.` is needed to reach it, only its value carries `undefined` — and a
possibly absent object propagates that absence downward: when the token's type
is `X | undefined`, every child read is `| undefined` as well. An optional
TOKEN may be OMITTED from the defaults entirely: its handle still exists, and
its read plus every child read is `undefined` — no placeholder such as
`maybe: undefined` and no schema are required. Path validity is a compile-time
concern: a component-token path that bypasses the types is ABSENT at runtime
(`undefined`), not an exception.

**Override merging.** One read walks the scope chain NEAREST first, collecting
every assignment of that exact final path (a resetting scope stops the walk).
A scalar, array or `null` assignment wins outright. An object is merged field by
field: the key union of the default, the reference/derivation's own keys and
every assignment at or below that path, each field resolved by the same rule —
so an absent field keeps inheriting (from the next scope out, or the default),
and overriding one leaf never disturbs its siblings. Only a plain RECORD is
answered field by field: a scalar, `null` or array assignment REPLACES the
subtree, so a path beneath it reads `undefined` instead of inheriting the
default (`title = null` makes `title.weight()` absent, not 500), and a replaced
array loses the indexes it no longer has. No assignment and no default: a
component-token path reads `undefined` (the definition is an open, contract-first
namespace whose path validity TypeScript owns — an omitted optional token is
absent), while the closed `sys`/`ref` namespaces throw, because there a typo is
the only way to reach an undeclared path.

**References and derivations.** A default may be a literal, a *reference* — a
function returning a NODE, `(md) => md.sys.color.primary` — or a *derivation*,
`derive((md) => withAlpha(md.sys.color.onSurface(), 0.38))` for a value composed
from several tokens. Both are evaluated in the scope that READS the token,
which is what keeps a definition written once following the consumer's theme.
A reference is type-locked: its parameter has only `ref` + `sys` (a component
token can never reference another component token, so the graph stays acyclic),
and calling a token inside it is a type error (that would bake a value instead
of a reference). A sub-path under an object-valued reference/derivation reads
through the resolved parent, so `md.sys.type.bodyLarge.fontWeight()` works for
a value the reference produces.

**Metadata.** The final long path lives under a SYMBOL (`TOKEN_META`), read with
`tokenPath(node)` → `"comp.card.filled.container"`. No string property carries
it, so a contract field named `path`, `name` or `length` is a token like any
other. The former `node.path` string property is gone — use `tokenPath(node)`.

**Cache and identity.** Nodes are cached per (definition/namespace, scope,
path): `md.title === md.title`, and `tokenPath(md.title)` is stable for as long
as that tree lives. A component's tree (`useCompTokens`) is cached per
(scope, name, defaults object) and holds no `computed()`, so a shared tree is
not owned — and not disposed — by whichever component read it first. Two
different defaults objects under the SAME name share the `comp.<name>`
override address but remain separate definitions: each falls back to its own
defaults where no override covers a leaf, and neither aliases the other.

**In a component.** Pass the NODE and read it where it is consumed
(`<Title tokens={md.title} />`, then `tokens.title.fontWeight()` in the
consuming expression); call the token (`md.title()`) only when an API wants a
plain object. nsh re-evaluates JSX expressions, not component bodies, so a
value read in a body freezes at mount.

**The component-token API.** `useCompTokens<Contract>(name, defaults)` is the
ONE component-token API: the component NAME comes first and is required, the
defaults object second. The plain defaults object IS the definition — there is
no wrapper, no provider and no schema step before a component can read its own
tokens. The type parameter publishes the platform value types so a literal
default cannot narrow the public type, and so a theme's override object is
checked against the contract rather than the literal defaults; it does not
restrict the default FORMS: under a contract a leaf may still be a literal, a
`derive(...)`, or a reference (`(md) => md.sys.color.surface`), because each is
checked against the contract's value type. The name IS the override address
(`comp.<name>`): the app registers the same defaults under the same key
(`defineMaterialTheme({ comp: { card: CARD_DEFAULTS } })`) to add
`md.comp.card.*` to its type and make those paths overridable. There is no
anonymous call, no synthetic namespace, no second argument order, and no
identity from function name, call order or call stack. Trees are cached per
(scope, name, defaults object): the same defaults under one name are built once
per scope and shared between the component and the app; two DIFFERENT defaults
objects under the SAME name share the override address but stay separate
definitions (ordinary resolution, not a registry). `derive(fn)` marks a computed
default, and `componentTokenTree(defaults, scope, name)` is the direct
(defaults, scope) entry point shared by `useCompTokens` and
`defineMaterialTheme` (same required name). A component renders unregistered;
registering it in an app theme only adds `md.comp.<name>` to that app's
override surface.

## Component-slot audit: AnimatedNode contracts (2026-10-31, historical)

> **Superseded where it conflicts with a family's contract (2026-10-31).**
> This table was written before the contract migration and in several rows
> named the DEFAULT's construction (`layer()`/`withAlpha`) as the static
> consumer. The authoritative classification is each family's
> `<Family>TokenContract`. The contracts corrected: Dialog `scrim`, DatePicker
> `scrim` + disabled/outside-month day `content`, DateRangePicker disabled day
> `content`, Radio disabled `content`, Switch disabled handles/outlines,
> Checkbox disabled containers, and TextField `indicator`/`label`/`input`/
> `prefix`/`suffix`/`supporting` to `AnimatedColor`, because their only
> consumers are animated View/Text slots.

Every component color leaf is checked against the nsh field that CONSUMES it.
A leaf is typed `AnimatedColor` only when EVERY consumer ends in a field nsh
animates (`View` `backgroundColor` / `borderColor` / `shadowColor`, a `Text` /
`Input` text `color`, a `CanvasPaint`); a leaf that any consumer passes through
`withAlpha(...)`, `blend(...)` / `stateLayerBackground(...)`, a ripple/ink
color, the `Icon` Canvas color, a JS Canvas `fillStyle` / `strokeStyle`
composition, an `interpolate(...)` output range or a string operation stays
`StaticColor` (a plain color string). A leaf with BOTH an animated and a static
consumer stays static — the token is not split, snapshotted or re-coloured, and
no cast was used to force a leaf past its static consumer.

Each family's token file therefore writes every color leaf as a direct
reference (`(md) => md.sys.color.<role>`) or, when it applies an opacity, an
explicit derivation (`derive((md) => withAlpha(md.sys.color.<role>(), opacity))`);
its resolver and any public color prop are typed per slot from those same
leaves. The `StaticColor`/`AnimatedColor` aliases live in
`src/foundation/component-tokens.ts`; the runtime treats an `AnimatedNode` as a
leaf (see "Native animation nodes are LEAVES"). A public component prop is
widened to `AnimatedColor` only when the value lands directly in an animated
slot (`Scrollbar.thumbColor` / `trackColor`, the six `ScrollField.*Color`
props); a prop that feeds a blend/layer stays `string`.

**All 40 color-bearing families were audited end to end in this slot pass —
none was left in the old deferred bucket.** The table records that pass; the
authoritative per-leaf types are now the family contracts (next section). The
static column names the operation the audit attributed to the default, which is
why the correction note above supersedes rows that named a derived default:

| Family | Animated leaves (consuming slot) | Static leaves (exact consumer) |
|---|---|---|
| Badge | `container` → View `backgroundColor`; `content` → Text `color` | — |
| BottomSheet | `container`, `dragHandle` → View `backgroundColor` | `scrim.color` (`withAlpha`) |
| Button | `outlined.*.outline` (incl. disabled/toggle-unselected) → View `borderColor` | `container` (`blend` hover/focus); `content` (Icon Canvas color); `stateLayer` (`withAlpha` Android ripple, `ripple.ink`, `blend`, `CircularProgress`); disabled pairs (`layer()` → `withAlpha`) |
| ButtonGroup | — | `container` (`stateLayerBackground`); `content` (Icon + Text); `stateLayer` (`withAlpha` / ink); disabled pairs (`layer()`) |
| Card | `outlined.outline`, `outlined.focusOutline` → View `borderColor`; every variant's `disabled.container` / `disabled.outline` → the final View `backgroundColor` / `borderColor` (see the contract correction note above) | enabled `*.container` (`blend` hover/focus input); `*.stateLayer` (`blend`, `ripple.ink`, `withAlpha` Android ripple) |
| Carousel | `withOutline.outline` → probe Text `color` (renderer does not paint the outline yet) | `container` / `content` (`blend`, `ripple.ink`, `withAlpha` ripple); `disabled.container` (transcribed, no applied prop) |
| Checkbox | `selected.container`, `errorSelected.container` → View `backgroundColor`; `unselected.*.outline.rest/hover/focus/pressed`, `errorUnselected.*`, and the disabled box `container`/`outline` → View `backgroundColor`/`borderColor` | `content` / mark (Canvas `strokeStyle` + Icon); `stateLayer` / `pressedLayer` (`withAlpha`, ink, Android ripple); `disabled.*.content` (Icon/Canvas; its `layer()` default does not lock the box slots) |
| Chip | enabled `outline.{rest,focus}` → View `borderColor`; enabled `label` → Text `color` | `container` / `elevatedContainer` (`layerBackground` `withAlpha`/`blend`); icons (Icon; trailing also `withAlpha` ripple); `stateLayer` / `pressedLayer`; disabled rows (`layer()`) |
| DatePicker | `container`, `docked.menuButton.label`, `modal.header.{headline,supporting}`, `modal.divider`, `day.unselected.content`, `day.today.{content,outline}`, `day.selected.content`, `weekdays`, `modalInput.container`, `modalInput.header.{headline,supporting}`, `day.disabled.content`, `day.outsideMonth.content`, `scrim` → View bg/border, Text `color` | `day.*.stateLayer` (`withAlpha`, ink, `blend`); `day.selected.container` (`blend` input) |
| DateRangePicker | `day.{unselected,today,selected,inRange}.content`, `day.today.outline`, `day.disabled.{content,selectedContent}`, `weekdays`, `subhead` → Text `color` / View `borderColor` | `day.{selected,inRange}.container` (`stateLayerBackground` blend); `day.*.stateLayer` (`withAlpha`, ink); `day.disabled.selectedContainer` (`blend`/`stateLayerBackground` input) |
| Dialog | `container`, `headline`, `supportingText`, `action.label`, `divider`, `scrim`, `fullScreen.container`, `fullScreen.header.container`, `fullScreen.header.headline`, `fullScreen.action.label` → View bg / Text `color` | `icon`, `fullScreen.header.icon` (Icon Canvas); action/full-screen state layers (ripple / `withAlpha`) |
| Divider | `color` → View `backgroundColor` | — |
| DockedToolbar | — | `*.container` (`stateLayerBackground`); `content` (Icon); state layers (`withAlpha`, ink); disabled (`layer()`) |
| Fab | — | `container` (`blend`, plus AnimatedFab's JS Canvas `fillStyle`); `content` (Icon/Text); `stateLayer` (`withAlpha`, ink, `blend`); disabled pairs (`layer()`) |
| FabMenu | — | item/anchor/close containers (View bg + `blend`); `content` (Icon/Text); state layers (`withAlpha`, ink, `blend`); disabled rows; joint audit with the reused `FAB_TOKENS` |
| FloatingToolbar | `container` → the toolbar bar's View `backgroundColor` | row `unselected` / `selected.container` (bg + `stateLayerBackground`); `content` (Icon + expanded label Text); `stateLayer` (`blend` / `withAlpha` / ink); disabled (`layer()`) |
| List | `text.{headline,supporting,overline,trailing}`, `selected.text.*`, `expand.itemContainer`, `expand.chip.{collapsed,expanded}` → Text `color` / View `backgroundColor` | `container` / `selected.container` / `disabled.selectedContainer` (bg + hover/focus `blend`); `leadingIcon` / `trailingIcon` / `expand.chipIcon` (Icon); `stateLayer` (`withAlpha`, ink, `blend`); `disabled.content` (`layer()`) |
| LoadingIndicator | `indicator`, `contained.container` → Canvas paint / View `backgroundColor`; `contained.track` (nullable result field, same canvas slot) | — |
| Menu | `container`, `divider`, `item.trailingText`, `autocomplete.container`, `autocomplete.outline`, `autocomplete.input` → View bg/border, Text/Input `color` | `focusIndicator`, `autocomplete.trailingIcon` (no applied consumer); `item.label` (Text color + selected check Icon); `item.icon` / `submenu.indicator` (Icon); `item.stateLayer.*` (`blend`, ink, `withAlpha`); `item.selected.container` (bg + `blend`); `item.selected.content` (`withAlpha`); `item.disabled.content` (`layer()`); `autocomplete.label` (Text + Icon); `autocomplete.selection` (`selectionColor`) |
| NavigationBar | `item.indicator` → View `backgroundColor`; `item.active.{label,labelHorizontal}`, `item.inactive.label` → Text `color` | `container` (`blend`); `item.*.icon` (Icon); `item.{active,inactive}.stateLayer` (`blend`, `withAlpha`, ink); `item.disabled.content` (`layer()`) |
| NavigationDrawer | `container.standard`, `container.modal`, `headline`, `item.<active\|inactive>.label` → View bg / Text `color` | `item.*.icon` (Icon); `item.indicator` / hover / focus / pressed (`withAlpha` / `blend` / ripple); `container.scrim` (`withAlpha`) |
| NavigationRail | `container.{collapsed,expanded,modal}` → View `backgroundColor`; `item.active.{label,labelHorizontal}`, `item.inactive.label` → Text `color` | `item.active.indicator` (`withAlpha(..., 0)` while unselected); `item.*.icon` (Icon); `item.*.stateLayer` (`withAlpha`, ink); `scrim` (`layer()`) |
| Progress | `activeIndicator` / `track` / `stopIndicator` → `CanvasPaint` | — |
| Radio | `selected.content`, `unselected.content`, `unselected.interactedContent`, `disabled.*.content` → ring `borderColor` + dot `backgroundColor`; `label` → Text `color` | `stateLayer` (`withAlpha`); `pressedLayer` (ink / `withAlpha`) |
| RichTooltip | `subhead`, `supportingText`, `action.labelText` → Text `color` | `container` (pill bg + caret + `stateLayerBackground` blend); `action.stateLayer` (`withAlpha`, ink, `blend`) |
| Scrollbar | — | `thumb.color` (`withAlpha` with `thumb.opacity`); `track` (no applied consumer). Public `thumbColor` / `trackColor` are `AnimatedColor` (direct View bg) |
| ScrollField | `colors.content`, `colors.selectedContent` → row Text `color` | `colors.container` (`withAlpha` disabled rows); `colors.disabledContent` (`withAlpha`). Public `*Color` props are `AnimatedColor` |
| SearchBar | `inputText` → Input text `color` | `container` (bg + `blend`); `hover.stateLayer` (same `blend`); `leadingIcon` / `trailingIcon` (Icon; trailing also `withAlpha` ripple); `supportingText` (`placeholderTextColor`); `pressed.stateLayer`, `focusIndicator` (recorded-not-applied) |
| SearchView | `container`, `background`, `divider` → View `backgroundColor`; `header.inputText` → Text `color` | `scrim.color` (`withAlpha`); `header.leadingIcon` / `header.trailingIcon` (Icon; trailing also `withAlpha` / ink); `header.supportingText` (`placeholderTextColor`) |
| SegmentedButton | `outline` → group View `borderColor` | `divider` (`borderLeftColor`, a static-only style field); `container` (`stateLayerBackground`); `content` (Icon/Text); `stateLayer` (`withAlpha`, ink, `blend`); disabled rows |
| SideSheet | `container.standard`, `container.modal` → View `backgroundColor`; `headline` → Text `color` | `container.scrim` (`withAlpha`); `icon` (Icon); `action` / `divider` (no applied consumer) |
| Slider | `enabled` / `hover` / `focus` / `pressed.{activeTrack,inactiveTrack,handle,stopActive,stopInactive}`, `valueIndicator.{container,text}` → View bg / Text `color` | `disabled.*` (`layer()` → `withAlpha`); `insetIcon` (Icon) |
| Snackbar | `supportingText.color` (message Text), `action.labelText.color` (action Text) | `container.color` (`stateLayerBackground` blend); `action.*` / `icon.*.stateLayer` (`withAlpha`, ink, `blend`); `icon.color` (Icon) |
| SplitButton | `outlined.outline`, `outlined.disabled.outline` → View `borderColor`; `outlined.divider` → View `backgroundColor` | `container` (`stateLayerBackground`); `content` (Icon/Text); `stateLayer` (`withAlpha`, ink, `blend`); filled/tonal/elevated and every disabled divider (`layer()`) |
| Switch | `selected` / `unselected.handle.{rest,hover,focus,pressed}`, `disabled.{selected,unselected}.handle` → child View `backgroundColor`; `unselected.outline`, `disabled.*.outline` → View `borderColor` | `container` (`blend`); `stateLayer` (`blend`, ink, `withAlpha` ripple); `content` (Icon) |
| Tabs | `divider`, `indicator.{primary,secondary}` → View `backgroundColor` | `container` (bg + `blend`); all label/icon leaves (`withAlpha` disabled projection + Icon); `stateLayer*` / `pressedLayer` (`blend`, `withAlpha`, ink) |
| TextField | `indicator` → View `backgroundColor`; `label` / `input` / `prefix` / `suffix` / `supporting` → Text `color` (enabled and disabled rows) | `container` / `stateLayer` (`stateLayerBackground`); `outline` (Canvas `strokeStyle` notch composition); `placeholder` / `caret` (`placeholderColor` / `selectionColor`); leading/trailing icons; the disabled `container` (`layer()` composite) |
| TimePicker | `container`, `dial.container`, `vibrant.container`, `dial` / `vibrant.timeSelector.{selectedContainer,unselectedContainer}`, `field.focus.{container,outline,label}`, `vibrant.input.{fieldFocusContainer,fieldFocusOutline,fieldFocusLabel,fieldErrorContainer,fieldErrorOutline}`, `supportingText.error`, `dialog.{title,supportingText}`, `scroll.container`, `vibrant.scroll.container` → View bg/border, Text `color`; `headline` (input-family row, no applied consumer yet) | `dial.clockDial.*`, `vibrant.selector` (Canvas 2D `fillStyle` / `strokeStyle`); all stateLayer/period rows (`withAlpha`, ink, `blend`); `dim()` leaves (`withAlpha`); `separator`, `periodSelector.outline` (disabled `withAlpha`); `field.container` / `field.label` + vibrant counterparts (`blend` input / `withAlpha`); `scroll.{content,selectedContent}` (`withAlpha`); `dialog.scrim` (`layer()`); `periodSelector.stateLayer.*` (recorded-not-applied) |
| TopAppBar | `title.color`, `subtitle.color` → Text `color` | `container.color`, `onScroll.container.color` (bg + `scrollBg` `interpolate` output); `leadingIcon` / `trailingIcon` (Icon) |
| Tooltip | `container` → View `backgroundColor`; `supportingText` → Text `color` | — |

Evidence: `src/foundation/token-node.test.tsx` ("native animation leaves")
covers a literal default, a `derive(...)`, an app override, an object field and
a REAL library family override (Divider), plus the manual-clock frame evidence;
`playground/fixtures/token-animated.tsx` is the fixture. The negative type case
is `rule: NonNullable<ViewStyle["borderStartColor"]>` (an `AnimatedNode` is
rejected) while `tint`/`group.fill` use `ViewStyle["backgroundColor"]`. The
per-family override surfaces are pinned by type-only cases on the REAL token
tables: `card.test.tsx` (animated `outlined.outline`/`focusOutline`, static
`container`) and `navigation-rail.test.tsx` (animated containers/labels,
static `item.active.indicator`). `CanvasPaint` accepts an `AnimatedNode`, but a
`Canvas` call that pre-composes or interpolates a color in JS (the icon set,
the shape painters, AnimatedFab) is a static consumer, not a canvas slot.

## Contract-first: every family (2026-10-31)

The Card pilot's pattern is now the rule for ALL 41 component-token tables (the
40 color-bearing families + IconButton). Each `src/components/<family>/tokens.ts`
declares its public value contract interfaces BEFORE the defaults and annotates
`X_TOKENS: ComponentDefaults<XTokenContract>`; no public type is inferred from
`typeof X_TOKENS`, and there is no per-family tree alias — every place that
needs the accessor type (component prop, geometry/data helper, resolver
parameter, fixture, test) writes `ComponentTokenTree<XTokenContract>` itself,
imported from `src/foundation/component-tokens` inside `src/` and from the
public barrel outside it. Every component, fixture and test reads
`useCompTokens<XTokenContract>("<name>", X_TOKENS)`, and every app registration
states the contracts explicitly (`defineMaterialTheme<{ card: CardTokenContract }>({ ... })`).

The contract's leaf type is the CONSUMING nsh field, never the default's
construction. Card's enabled `container`/`stateLayer` stay `StaticColor`
(their values feed `blend`/`withAlpha`), its border leaves and disabled pair are
`AnimatedColor | null`; `disabled.container: null` widens instead of locking the
slot because its only consumer is the final View `backgroundColor`. A
`withAlpha(...)`/`derive(...)` default therefore does not make its slot static, and a null default never locks it. Defaults remain literal, reference or
`derive(...)` forms resolved in the reading scope; no Material value, visual or
interaction changed.

Evidence: `card.test.tsx` pins the app-override type surface (animated borders +
disabled pair accepted; enabled container/stateLayer reject `AnimatedNode`; a
`null`-default disabled container accepts a color/node; a wrong key is rejected)
and the defaults check (missing field / wrong leaf rejected); the real
`playground/fixtures/component-tokens-card.tsx` mount overrides the disabled
container/outline with a native graph node and asserts the resolver/`md.comp.card`
read it back by identity. Every family carries the same contract-first shape;
its type-only override cases (where present) are pinned beside the family suite.

## Mirror-free consumers: removed resolvers and retained computations (2026-10-31, B phase)

Contract-first defaults made the old `*Colors` resolvers a second, redundant
transcription layer. A resolver was removed when its body only copied token
nodes into same-named fields; every production consumer, fixture probe and test
now reads the bound token node at the point that consumes it. A resolver stayed
only where it performs a real selection or composition, and even then only that
computation remains — plain leaves are read directly.

Removed public exports (no compatibility alias kept):

| Removed | Was | Consumers now |
|---|---|---|
| `tooltipColors` / `TooltipColors` | 2-field copy | `TOOLTIP_TOKENS` nodes in the pill, caret and fixture probes |
| `progressColors` | 3-field copy | `PROGRESS_TOKENS` nodes in `drawColors` and probes |
| `dialogColors` | 6-field copy | `DIALOG_TOKENS` nodes in the dialog/FullScreenDialog and probes |
| `badgeColors` | 2-field copy | `BADGE_TOKENS` nodes in the pill/dot and probes |
| `dividerColors` | 1-field copy + a JSON constant | `DIVIDER_TOKENS.color()` and `DIVIDER.thickness` |
| `menuColors` | 2-field copy | `MENU_TOKENS` container/divider nodes |
| `datePickerColors` | 7-field copy | `DATE_PICKER_TOKENS` surface nodes; `datePickerDayColors` stays (real day-state selection) |
| `cardColors` / `CardColors` / `CardColorsState` / `containerFallbackOpacity` | variant/disabled mirror + composites | `Card` reads `tokens[variant]` directly; see below |
| `bottomSheetColors` | copy + modal scrim | sheet token nodes; the fixture composes the modal scrim with `withAlpha` |
| `sideSheetColors` | variant copy | sheet token nodes; the variant selects `container.modal()`/`container.standard()` directly |
| `searchViewColors` | copy + scrim | SearchView token nodes; the scrim uses `withAlpha(tokens.scrim.color(), tokens.scrim.opacity())` |
| `topAppBarColors` | copy + scrolled container | TopAppBar token nodes (`container.color()` / `onScroll.container.color()`) |
| `scrollbarColors` | copy + thumb alpha | `withAlpha(tokens.thumb.color(), tokens.thumb.opacity())` in the component; `tokens.track()` |
| `searchBarColors` / `SearchBarColorState` | copy + hover fill | token nodes; hover uses `blend(container, hover.stateLayer, hover.opacity)` |
| `loadingIndicatorColors` / `LoadingIndicatorColorState` | contained/plain selection | `tokens.activeIndicator()` / `tokens.contained.*` at the four draw sites |
| `timeInputColors` | dead export (no production caller) | — |

**Card (the user-named pain point)** now holds
`useCompTokens<CardTokenContract>("card", CARD_TOKENS)` and reads
`outline`/`focusOutline`/`disabled.outline`/`stateLayer` directly in its JSX
consumers. Only genuinely computed values remain as component accessors: the
disabled container selection, `blend` hover/focus layers, the `withAlpha`
pressed ripple, and the JSON elevation levels. No mirrored field object, no
retired `containerFallbackOpacity`, no visual or interaction change.

Retained layers and their real computation (audited, not mirrors):

- `buttonColors`, `iconButtonColors`, `buttonGroupColors`, `segmentedButtonColors`,
  `splitButtonColors`, `dockedToolbarColors`, `floatingToolbarColors`,
  `fabMenuAnchorColors`, `fabMenuItemColors`, `navigationBarItemColors`,
  `navigationDrawerItemColors`, `navigationRailItemColors`, `menuItemColors`,
  `switchColors`, `datePickerDayColors`, `dateRangePickerColors`, `sliderColors`,
  `textFieldColors`, `checkboxColors`, `listItemColors`, `listExpandColors` —
  select the enabled/selected/disabled/interaction token row from state; the
  selected row IS the return value.
- `chipColors`, `radioColors`, `tabs` `tabColors` — select a row AND build the
  `withAlpha`/`blend`/`stateLayerBackground` composites the painter consumes.
  `carouselColors`, `scrollFieldColors`, `snackbarColors` and the `rich-tooltip`
  action layers build those composites without a row input. Splitting any of
  these would duplicate the M3 state-layer math at every JSX site.
- `timePickerColors` — selects the `vibrant` / standard color subtree behind one
  stable flat interface, so the shared dial JSX branches once instead of at
  every leaf; it performs no compositing.
- `snackbarContainerStyle` — composes the shared `PILL_FRAME` (layout/elevation)
  with the resolved container color for both Snackbar and SnackbarHost; it is a
  shared frame assembly, not a color-copy mirror.

Every remaining `*Colors` export was re-read against its consumers in this
pass. Fixtures/tests assert the bound node values (or the same foundation
compositing helpers the component uses); no test calls a resolver to recreate a
mirror. This phase changed no Material value, default, state priority, ripple,
disabled rule or layout. The R10–R12 wave summaries later in this file
describe the state at the time they were written; the removal table above is
authoritative for which of those resolvers no longer exist.

## MD token value types → nsh native values

The MD token types map onto nsh's own value types rather than a parallel token
vocabulary. The style layer's value types (generated from the core's style
property table; importable as types from `nsh`, whose entry does
`export type * from "./types"`):

| nsh style value type | Definition | Where |
|---|---|---|
| `ColorValue` | `string` (`#rgb`, `#rrggbbaa`, `rgb()`/`rgba()`, named colors) | every color field |
| `AnimatedNode` | nsh's native animation graph node (`createAnimatedValue`, `.interpolate`, `.add`, …) | ONLY the fields nsh declares animatable: `backgroundColor`, `borderColor`, `shadowColor`/`shadowOpacity`/`shadowRadius`, `opacity`, a text's `color`, sticky `top`/`left`, transform parts. A token contract names the whole field type (`NonNullable<ViewStyle["backgroundColor"]>`), so a static-only slot (`borderStartColor`, `withAlpha`, `blend`, ripple) rejects a node at compile time. |
| `DimensionValue` | ``number \| `${number}%` \| "auto"`` | layout sizes, inset, margin |
| `LengthValue` | ``number \| `${number}%``` | lengths without `auto` |
| `EnvValue` | `env(…)` / `calc(…)` | padding and margin only |
| `ViewStyle` / `TextStyle` / `ImageStyle` | the concrete field types (`TextStyle["fontWeight"]`, `ViewStyle["transitionTimingFunction"]`, …) | the source for any component contract |

The motion side has a SEPARATE set: `Easing` (`{}` | a
`[x1, y1, x2, y2]` tuple | `EasingCurve` | `EasingSteps`), `MotionSpec`,
`SpringConfig` — none of which is a style value type.

nsh's core token kinds are only **`Color` / `Number` / `Font`**
(`crates/nsh-core/src/element/tokens.rs`). `theme.json` is read through
`Theme::from_json` (shadcn `cssVars`): a color, a length → number, or a
`font-*` family becomes a token; a value of no token kind (a shadow, letter
spacing, a `300ms` with a unit) is DROPPED. That is why duration, easing and
shape stay in `sys.json` + the `md.sys.*` TS layer, not in `theme.json`.

| MD token type | nsh native | Status | Notes |
|---|---|---|---|
| Color | `ColorValue` (`string`) | ✅ | hex / `rgb()` / named; the scheme supplies `md-*` roles, scope overrides a role |
| Dimension | `DimensionValue` / `LengthValue` | ✅ (approximate) | style props take a BARE NUMBER (`12`, not `"12px"`/`"0.75rem"` — those are class-string syntax); `%` is legal only in `DimensionValue`/`LengthValue` fields (sizes, inset, margin, padding), `auto` only where `DimensionValue` is accepted. dp → pt is recorded as a 1:1 NUMERIC assumption (nsh lengths are points / density-independent pixels) |
| Number | `number` | ✅ | opacity, elevation level, icon size, stroke width |
| FontFamily | `string` | ✅ | no nominal type; an imported font evaluates to its family name |
| FontWeight | ``"normal" \| "bold" \| number \| `${number}``` | ✅ (superset) | `normal` = 400, `bold` = 700; the value is NOT validated to 100–900, so an MD weight passes as-is |
| Duration | `number` (ms) | ✅ | the style property also takes `"150ms"`/`"0.2s"` strings, but the bare number is ms BY CONVENTION — the token carries no unit, which is why a duration cannot go into `theme.json` as a value with a unit |
| Easing | `Easing` (motion) vs `transitionTimingFunction` (style) | ⚠️ | one concept, two representations: style side `"linear" \| "ease" \| "ease-in" \| "ease-out" \| "ease-in-out" \| cubic-bezier(…)`; motion side the `Easing` tuple/curve/steps. In this repo `bezier()` returns the cubic-bezier STRING, while `motion.ts` keeps the tuple — the two are not interchangeable |
| Shape | — | ❌ | style has only `borderRadius` (`number`) and `borderCurve` (`"circular" \| "continuous"`): no `full`, no percentage radius, no `clipPath`. The MaterialShapes library is drawn on Canvas (`src/foundation/shape.ts`), not expressed as a style |
| Reference | — | ❌ | the style layer has no reference concept. A reference is this repo's token-layer way of DEFINING a value (a function returning a node), not a value type a component consumes |

**Consequence.** A component's contract is written in the consuming field's
type — `backgroundColor: ColorValue`, `paddingX: LengthValue`,
`fontWeight: TextStyle["fontWeight"]`,
`transitionTimingFunction: ViewStyle["transitionTimingFunction"]` — with the
`useCompTokens<Contract>` type parameter carrying it. There is
deliberately no unified `TokenValue` union and no `toNshValue()` conversion
layer, and `sys.json` gets no runtime `kind` marker: the MD names/hierarchy
come from the data, the types come from nsh, and the node resolver needs
neither a union nor a marker.

### Dead entries removed (2026-10-31, final pass)

The scope walk has ONE implementation (`src/foundation/token-node.ts`). The
remaining duplicate or deprecated scope helpers were deleted, not aliased:

| Removed | Why |
|---|---|
| `chainValue` / `assignedValues` (`theme-scope.ts`) | a second chain walker with no caller; the resolver owns that walk |
| `NO_RESET` | a constant no scope ever passed |
| `typeIn` | chain-walking sibling of `typeAtScope`, which the `sys.type` hook uses |
| `cornerIn` | chain-walking sibling of `cornerAtScope`, which the `sys.shape.corner` hook uses |
| `resolveComponentToken` / `tokenValueAt` | a path-level entry with no consumer; `useCompTokens` and `componentTokenTree` are the entry points |
| `dockedToolbarContainerColor` | a one-leaf copy (`tokens[variant].container()`); the bar reads that node directly |

`md.ref.palette.*`, `md.sys.color.*` and `md.sys.shape.corner.*` defaults now
publish the app's static baseline only: the per-scope answer comes from the
namespace's `scopeValue` hook, so a read walks the chain once instead of twice.
No resolved value changed. The ambient `role()` / `refValue()` / `refIn()`
getters were removed. The per-scope resolvers (`baselineRole`, `roleAtScope`,
`refAtScope`, `cornerAtScope`, `typeAtScope`, `asColor`) live in the internal
`src/foundation/theme-resolve.ts`, which the structure guard keeps out of the
barrel; `md.sys.*` / `md.ref.*` remain the one public read path.

## Source hierarchy (ruling order)

1. **Hub** — `.agents/skills/material-3/references/md3-reference-hub`
   (m3.material.io snapshot 2026-05-21): the requirement source.
2. **AndroidX** — `.agents/skills/material-3/references/androidx-material3`
   (commonMain tokens; per-file `VERSION` headers, `v0_11_0` except
   `TypeScaleTokens.kt` at `31.0.11`): concrete value/behavior evidence.
3. **Legacy mirror** — removed official mirror `typography-and-shape.md`
   (visible in git history): the only official source of the elevation
   CSS box-shadow strings, kept in `sys.json` with that provenance.

Where hub and AndroidX disagree, the hub wins and the delta is recorded in
the data file (`androidxDelta` fields) — never silently merged.

## Foundation (sys.json)

| Area | Values | Source | Notes |
|---|---|---|---|
| Color roles | 33 roles (`md-*` in theme.json, incl. new `md-surface-tint` = primary) | hub color/roles + androidx ColorSchemeKeyTokens | Fixed roles (12) not yet transcribed — unused by any current component |
| Shape corners | none 0 · xs 4 · sm 8 · md 12 · lg 16 · lg-inc 20 · xl 28 · xl-inc 32 · xxl 48 · full = half min side | hub corner-radius-scale | unchanged from the pre-rebuild library |
| Typescale | 15 baseline + 15 emphasized rows | androidx v31.0.11 | hub numeric tables are snapshot placeholders (lost TOKEN_TABLEs). **Deltas vs the classic M3 table**: display-lg tracking −0.2 (classic −0.25), title-md 0.2 (0.15), body-md 0.2 (0.25). Emphasized set: display/headline/title-lg/body → weight 500; title-md/sm + labels → weight 700 |
| Elevation | levels 0–5: 0/1/3/6/8/12 dp | dp: hub elevation/tokens (= androidx ElevationTokens); boxShadow strings: legacy mirror §255 | hub snapshot carries dp only |
| Motion springs | expressive + standard schemes (fast/default/slow × spatial/effects) | androidx Expressive/StandardMotionTokens | expressive scheme is the GM3 default |
| Easing + duration | standard family + emphasized decelerate/accelerate; 16 duration steps 50–1000 ms | hub motion tokens-specs | hub: physics system supersedes easing/duration for component motion; emphasized (two-segment path) has no CSS bezier — hub directs standard as fallback |
| State | state layers hover 8% / focus 10% / pressed 10% / dragged 16%; disabled 12%/38% generic | hub states + androidx StateTokens (agree) | **changed from the pre-rebuild 12%/12%**; buttons' disabled container is the component token 0.10 |
| A11y / layout | 48 dp min touch target; 4 dp grid | hub states / grids-spacing | hitSlop lifts sub-48 views |

## Button (button.json) — and what it fixed

All from hub `md.comp.button.*` (sizes xsmall…xlarge + color sets), cross-checked
against androidx `Button*Tokens.kt`. The pre-rebuild implementation's
misalignments, now corrected:

- **Rest shape**: pill (`full`) for every size — lg/xl rested at 16.
- **Press morph direction**: corners SHRINK on press — xs/sm→8, md→12, lg/xl→16,
  animated (spring `fast.spatial`); the old build morphed lg/xl UP to a pill,
  instant-class-swap for the rest.
- **Per-size typescale**: label-lg (xs/sm), title-md (md), headline-sm (lg),
  headline-lg (xl) — old: label-md/label-lg/title-lg/headline-md.
- **Icon sizes**: 20/20/24/32/40 — old: 18 or 24 everywhere.
- **Padding**: 12/16/24/48/64 leading+trailing — old: 16/24/32/48/64.
- **Outlined**: `outline-variant` border (1/1/1/2/3 dp per size) +
  `on-surface-variant` content — old: `outline` border + `primary` content.
- **Disabled**: container `on-surface` @0.10 (not 12%), content @0.38.
- **Elevated**: level 1 at rest, none disabled; **hover elevation not applied**
  (hub marks the L2-on-hover token "No longer part of the design spec").
- **minWidth 58** (androidx ButtonDefaults; not in the hub tables).

### Toggle (selected) rows — md.comp.button.*.toggle.* + per-size selected shapes

Added when the catalog's Buttons toggle examples were implemented (the
`Button` exposes a controlled `selected`, IconButton-contract):

- **Color rows** (hub specs.md color table): filled unselected
  `surface-container`/`on-surface-variant` — the ONLY variant whose toggle
  rest differs from its default button — selected `primary`/`on-primary`;
  elevated selected `primary`/`on-primary`; tonal selected
  `secondary`/`on-secondary`; outlined selected fills `inverse-surface`
  with `inverse-on-surface` content and **no outline rows** (the fill
  replaces the border — androidx `OutlinedToggleButtonDefaults.border`
  returns null when checked). Selected state layers take the selected
  content color. Text has **no toggle** ("There is no toggle text button").
- **Disabled**: shared disabled rows except the outlined toggle, whose
  selected disabled container is `on-surface`@0.1
  (`outlined.selected.disabled.container.color`).
- **Selected shapes** (per-size `selected.container.shape.round`):
  medium/medium/large/extra-large/extra-large (xs…xl); square config
  inverts to `corner.full` — resting-shape inversion per specs.md "When
  selected"; the pressed shape still wins while pressed.
- **androidx naming delta**: `Button*Tokens.SelectedContainerShapeRound =
  CornerFull` / `…Square = <per-size corner>` names the SHAPES, not the
  resting configurations (their round-suffix value = our square-config
  selected shape); the values agree with the hub table. ToggleButton.kt
  consumes them as checkedShape for the matching configuration.

### Recorded source conflicts (hub wins, androidx delta kept)

| Token | Hub | AndroidX v0_11_0 | Applied |
|---|---|---|---|
| text button label/icon | `primary` | `on-surface-variant` (all rows, no selected rows) | hub (`primary`) — flagged as a live divergence between the two sources |
| filled/tonal disabled content | `on-surface` @0.38 | `on-surface-variant` @0.38 | hub |
| elevated disabled container | `on-surface` @0.10 | agrees | — |

## Framework deviations (documented, not silent)

1. **Spring → CSS transition** (`springTransition`): nsh transitions are
   bezier/tween and AnimatedValue cannot bind `borderRadius`, so the
   `fast.spatial` press morph runs on an APPROXIMATION — duration = 2%-band
   settle time, overshoot folded into control point y₁ (easeOutBack-style).
   The true spring parameters stay in the data; the approximation is a
   documented deviation, not "the spring".
2. **State layer rendering**: opaque containers use a pre-composited flat
   `blend()` background via `hoverStyle`/`focusStyle` (equal to the spec
   sandwich for opaque containers under alpha compositing — runtime
   pixel-equality NOT yet verified); transparent variants (text/outlined)
   return the layer color at alpha, compositing over the parent — the
   spec's own rendering for those variants. Semi-transparent containers
   would need the overlay approach (none yet).
3. **Pressed state = ink ripple everywhere** (updated 2026-10-29): Android
   uses the native `android.ripple`; every other platform uses the PORTED
   ink ripple (`src/foundation/ripple.tsx`) — an expanding circle from the press
   point at the pressed alpha, clipped by the host's own rounded frame
   (`overflow:hidden`), fading on release; every press restarts it at its
   own origin (rapid-click safe: a finishing fade never collapses a newer
   press's ink). The origin resolves as touch position → hover position
   (`onHoverMove`, host-local) → center (keyboard). A real mouse on web
   fires no touch events, and `onMouseMove`'s documented `{x,y}` payload
   arrives EMPTY on web (upstream nsh bug, recorded in
   docs/nsh-upstream-proposals.md — nsh_event has no MouseMove arm), hence
   hover tracking. The former flat pressed blend on non-Android was
   REMOVED (Android/material-web parity). Timing is an approximation of
   material-web's ripple (no numeric spec in either snapshot).
   State-layer OVERLAY CHILDREN are banned for press/hover states: they
   lag LayoutAnimation on native (button-group bug, fixed 2026-10-29) —
   the element's own state styles always cover its animating frame.
4. **Leading space applied uniformly**: androidx shrinks the 40 dp baseline
   start to 16 dp only with a leading icon; equals that size's token anyway.
5. **Expression-level reactivity**: component bodies run once; reactive
   reads must sit in JSX expressions or `computed()` (see CONVENTIONS.md).

## IconButton (tokens/icon-button.json) — rebuilt 2026-10-30 (R1a)

All from the hub `md.comp.icon-button.*` ACTIVE sets — the pre-rebuild code
implemented the DEPRECATED sets (superseded, recorded not transcribed):

- **Corrected colors**: filled-unselected = `surface-container`/`on-surface-variant`
  (was surface-container-HIGHEST/on-surface-variant→primary icon); tonal SELECTED
  = `secondary`/`on-secondary` (was the secondary-container pair); outlined
  border = `outline-variant` (was `outline`); disabled container 0.10 (was 0.12).
- **Sizes transcribed but NOT exposed** (API kept pre-rebuild): xs–xl
  32/40/56/96/136, icons 20/24/24/32/40, narrow/default/wide widths, square
  shapes per size, pressed shapes 8/8/12/16/16, selected shape inversion —
  recorded in the JSON (`sizesNote`/`widthsNote`) awaiting a specced API
  extension (coordinator backlog: add `size`/`shape` props like Button).
- **a11y behavior change (spec-forced)**: toggles report `accessibilityState.
  checked` (was `selected`); androidx uses Role.Checkbox for the same semantics.
- **Rulings recorded as deltas**: standard disabled container — hub set has no
  row, hub states section caption ("10% state layer") applied, androidx renders
  transparent (androidxDelta); outlined disabled outline — hub full-alpha
  `outline-variant` applied, androidx dims to 38%.
- **Deviations**: selected-icon treatment (filled icon / semibold) impossible
  with the single procedural stroke set (`iconContractNote` gap). `checkedStyle`
  unused — selection-dependent hover/focus LAYER COLORS compute in JSX instead.
- **Evidence boundary**: probes verify the resolver (`iconButtonColors`), not
  component visuals (see docs/rebuild-waves.md rulings).

## FAB (tokens/fab.json) — rebuilt 2026-10-30 (R1b)

Hub Expressive re-mapping vs the legacy API, recorded in `apiMapping`:

- API `medium` = the hub's REGULAR 56dp FAB (corner large 16); `large` = 96
  (corner extra-large 28 — was 32); `small` = 40 hub-DEPRECATED (kept for
  compat); `extended` = extended-fab.small (title-medium label, 16/8/16 — was
  label-large + 20/12); labeled `large` = extended-fab.large (headline-small).
  The 80dp hub medium forms + new plain primary/secondary/tertiary color
  styles are transcribed in `notExposed` (no API slot — data ready).
- **Colorways**: API primary/secondary/tertiary keep mapping to the hub's
  DEFAULT *-container styles (the hub renamed, not redefined them); surface =
  baseline `md.comp.fab.surface` (hub: not recommended with expressive FABs).
- **Elevation**: every colorway rests L3, hover L4 (hub KEEPS FAB hover
elevation — unlike buttons; now wired via hoverStyle, the legacy build
  couldn't). Legacy surface-at-L1 was the LOWERED variant misapplied — fixed,
  delta recorded.
- **Disabled**: NO disabled rows in any hub FAB set + hub a11y "Don't disable
  the FAB" — treatment = md.sys defaults (12%/38%, shadow dropped per the
  Button elevated precedent), `disabledSource` records the deviation.
- Press squash 0.97 kept for parity (not a token); no corner morph (FAB sets
  define no pressed shape). Hover L3→L4 animates via springTransition
  approximation (fast.effects).

## SegmentedButton (tokens/segmented-button.json) — rebuilt 2026-10-30 (R2a)

- The hub ships ONE set (`md.comp.outlined-segmented-button`, 46 tokens) and
  marks the component not-recommended (→ connected button groups); ruling:
  the set is the active data, deprecation recorded (`deprecation.*`), visuals
  applied (no replacement set exists).
- Sizes: hub 40dp only; API md=56 is an apiMapping legacy size mirroring sm.
  Spacing 12dp (hub Measurements + androidx ContentPadding — legacy 16
  superseded). Colors: outline `outline` @1dp (this set did NOT move to
  outline-variant); selected secondary-container pair; unselected container
  transparent (androidx Color.Transparent) — the legacy group surface fill
  DROPPED (recorded).
- Disabled: content on-surface@0.38, outline on-surface@0.12 (both sources
  agree); containers hub-silent → androidx applied (selected keeps fill,
  unselected transparent), delta recorded. Outline dims only when EVERY
  segment disabled; per-segment divider dims with its segment (shared-border
  approximation of androidx per-segment borders).
- androidx additions applied: 58dp min width, vertical-only hitSlop (48dp
  target without stealing neighbors' touches), check motion kept as the
  legacy spring (androidx fadeIn/scaleIn delta recorded).

## SplitButton (tokens/split-button.json) — rebuilt 2026-10-30 (R2b)

- Hub has 5 size sets (32/40/56/96/136); API sm/md → small/medium; xs/lg/xl
  additive. Trailing toggle widths 48/48/56/96/136; menu-icon optical
  offsets (−1…−6) transcribed AND applied (translateX spring, 0 when open).
- Shape: outer corners full at all states; INNER corners morph rest
  4/4/4/8/12 → hovered/pressed 8/12/12/20/20; trailing inner corners → FULL
  when selected (androidx TrailingCheckedShape = CircleShape). Applied as
  per-corner radii — the nsh engine supports them (verified against types).
- Colors: hub reuses button unselected rows; disabled content hub
  on-surface@0.38 (androidx on-surface-variant — hub applied); outlined
  border outline-variant (rebuild corrects legacy md-outline); disabled
  outline full-alpha (androidx dims — recorded, not applied).
- Motion: hub split sets carry NO motion tokens → androidx DefaultEffects
  morph spring (family difference vs buttons' fast.spatial recorded);
  chevron rotation pinned to the standard scheme fastSpatial (sourceNote).
  Divider: no official token — legacy approximation transcribed (content@20%
  / md-outline / disabled on-surface@12%).
- Non-Android pressed blend REMOVED in favor of the ink (fixes interim
  double-feedback); per-segment ink / native ripple; a11y now reports
  {checked, expanded, disabled} (androidx toggle model) with checkedStyle
  driving the selected corner.

## ConnectedButtonGroup (tokens/button-group.json) — rebuilt 2026-10-30 (R2c)

- GEOMETRY per the hub connected sets (coordinator ruling applied after an
  initial transcribe-not-apply rejection): each segment is its own rounded
  rect — outer corners full (height/2), facing/inner corners small(8) rest →
  extra-small(4) pressed → full selected; between-space 2dp ALL sizes; the
  legacy joined pill + outline + dividers + surface groupFill REMOVED as
  pre-spec approximations (legacyDelta — a fill would paint the intentional
  gaps; unselected segments composite over the app surface).
- Metrics: md = title-medium/24dp icons/24dp sides (button-set deferral,
  applied); sm = label-large/20dp icons/16dp sides (button small set;
  androidx pins no per-size content metrics — evidence recorded). XS inner
  corner hub-internal conflict (table 8 vs annotation 4) — table wins.
- EXPANSION: expandOnPress now the spec behavior — pressed segment gains
  exactly 15% of its resting width (neighbors fund proportionally,
  segmentGrow weights; hub standard sets + androidx ExpandedRatio agree);
  legacy 1.5/0.75 ratios kept as legacyGrow notApplied. One LayoutAnimation
  config (0.9 ratio, 250ms) — LayoutAnimationConfig takes damping RATIO only
  (engine surface, recorded).
- Colors: hub defines none for groups ("use button color styles") —
  projected from the replaced segmented set + legacy (selected
  secondary-container pair, unselected on-surface, outline/divider outline);
  recorded as a projection. a11y: segments report selected (hub).

## FloatingToolbar (tokens/floating-toolbar.json) — rebuilt 2026-10-30 (R3b)

- GEOMETRY ruling applied: hub floating set pins 64dp cross-size +
  corner-full in BOTH states — the legacy 48↔80 height/shape morph REMOVED
  (legacyDelta); expansion grows the main axis only. Items are 48dp
  corner-full cells (androidx ContentPadding kdoc + hub a11y min-target).
- Elevation conflict: hub level3 vs androidx Level0-with-TODO → hub applied
  (androidxDelta). Container surface-container (was -high, legacyDelta).
  State layers on-variant (selected on-secondary-container) — token rows
  replace the legacy on-surface layering. Disabled = content-only fade
  0.38 (was whole-cell 38%).
- notExposed: vibrant colorway (33 tokens), FAB set (15), leading/trailing
  slots, scrollBehavior/exit directions (caller-controlled expanded),
  force-expand. Expanded labeled metrics = recorded house projections
  (hub-silent). labelMedium typescale = house continuity.

## FabMenu (tokens/fab-menu.json) — rebuilt 2026-10-30 (R3a, closed)

- Hub common set applied: close button 56/icon 20/L3/full; items 56 high
  (56 min-width androidx), title-medium, icon 24, L0 rest → hover L4,
  focus/pressed L3, 24/8/24 paddings, 4dp between; 6 color sets (close =
  PLAIN primary/secondary/tertiary per hub "contrasting"; items =
  *-container, primaryContainer default = androidx). Legacy 48pt neutral
  pills replaced per the geometry ruling (legacy block). Scrim: hub-silent,
  androidx draws none → NONE recorded; Escape kept (legacy addition).
  Anchor = ONE persistent host morphing FAB↔close-button (color/elevation/
  radius lerp on springTransition fastEffects — approximation); add→close
  glyph rotation preserved; icon 24↔20 discrete (Canvas size not
  animatable); stagger = per-item 40ms; width-spring rendered as 12pt rise
  (Animated can't bind width); exit instant (legacy).
- **R3a incident record (closed, 2026-10-30):** two item-text tests failed
  at handoff; root cause was FIXTURE GEOMETRY — the headless screen engine
  (nsh-testing screen.rs `shown()`) clips scroll content ABOVE the
  vertical scroll's content origin, and the demo's first Scroll rows open
  their upward menus (`bottom: 100%`, 184dp above the anchor) into that
  clipped region (matches real-platform clipping at scroll origin). Fixed
  by a ≥184dp top spacer in fab-menu.demo.tsx. The interim "alpha must
  ride Animated.timing because headless springs never resolve" deviation
  was an UNFOUNDED workaround and is REVERTED: the item alpha rides the
  official FastEffects spring again (springs DO resolve headless —
  headless/animation.rs runs the spring graph frame-by-frame; opacity
  never gates text-span registration). rootCause recorded in
  tokens/fab-menu.json motion.stagger. SCROLL-CLIP fixture ruling now
  ships in every fixture-bearing brief.

## Checkbox (tokens/checkbox.json) — rebuilt 2026-10-30 (R4a)

- Hub ships ONE size: 18dp box @2dp corner, 18dp icon, 40dp corner-full
  state layer (the press host), 48dp target via hitSlop 4. Per-state
  OUTLINE rows applied: unselected on-surface-variant at rest SWAPPING to
  on-surface in hover/focus/pressed (rides JS hover/focus/pressed signals
  on the host — a child view cannot carry the host's state styles).
- Selection-aware layers: unselected on-surface, selected primary, error
  error; the PRESSED rows are swapped data vs hover (unselected pressed =
  PRIMARY, selected pressed = ON-SURFACE — hub wins over androidx's
  box-color ripple, androidxDelta recorded). Error set on md-error with
  on-error marks. NEW additive prop `error?: boolean`.
- Mixed = the SELECTED rows + androidx drawCheck dash (9×2 square-ended,
  25%→75% of 18dp) — hub ships no indeterminate tokens. error+mixed →
  plain mixed; error+disabled → disabled wins (no rows; recorded).
- Disabled: on-surface @0.38 outline/box with a SURFACE mark on checked
  (hub+androidx agree) — legacy corrections: corner 2dp (was 4), icon 18
  (was 16), circular state layer (was 2dp-rounded square), disabled
  checked box @0.38+surface mark (was @0.12 box + on-surface@38% mark).
- Motion: resident check layer (scale+opacity SPRING_FAST_EFFECTS in,
  EXIT_OVERLAY 200ms emphasized-accelerate out); androidx morphs the path
  (approximated); Expressive press pop (0.85 squash keyframes →
  SPRING_FAST_SPATIAL return) kept; box color transition FastEffects BOTH
  directions (androidx out=FastEffects/in=DefaultEffects — CSS can't
  branch; delta recorded). notExposed: check stroke 1.5dp round
  (procedural icon limit) vs androidx 2dp square cap; focusIndicator rows
  (values absent — Button precedent).
- **Coordinator fix at landing:** the agent's build never wired `onPress`
  (the component was inert; the "passing" disabled test was a false
  pass) — wired `onPress={disabled ? undefined : toggle}`; test sites
  converted to field-wise toBe; resolver-sanity rewritten as pure JSON
  structure pins (raw direct-getter calls from test code were unthemed even with
  a fixture open — values ride probes only, R2 ruling extension).

## Radio (tokens/radio.json) — rebuilt 2026-10-30 (R4b)

- Hub 26-token set: 20dp glyph / 2dp stroke / dot 12dp nominal → 10dp
  rendered (androidx canvas math, derivation recorded); 40dp state layer,
  48dp target via hitSlop 4. Row metrics (48 height, 12 gap, 8 padding,
  body-large label) stay pre-rebuild API values — the hub tokenizes the
  glyph only (per-field source note).
- Selection-ASYMMETRIC pressed pair applied: selected pressed layer =
  on-surface, unselected pressed = primary (legacy used on-surface for
  both); the ripple color and ported ink are selection-aware.
- Unselected glyph darkens on-surface-variant → on-surface under
  hover/focus/press; disabled glyph on-surface @0.38, the adjacent label
  on-surface NEVER dims (no disabled label row — real-span asserted).
- Single-select no-deselect: a group's already-selected row press is a
  no-op (hub a11y + material-web behavior); bare Radio still reports
  every press (documented contract — the group enforces the rule).
  Additive `RadioGroupOption.disabled?` (segmented-button precedent).
- a11y upgraded: role=radiogroup/radio labeled by adjacent text (was
  role=button + selected); glyph hidden from the a11y tree inside rows.
- Ripple: bare Radio = androidx's exact UNBOUNDED ripple (borderless, r20);
  group rows = bounded per-row press host (segmented precedent; androidx
  per-control ripple recorded as a projection). Dot motion: scale+opacity
  SPRING_FAST_EFFECTS + EXIT_OVERLAY exit vs androidx radius-on-
  FastSpatial (delta recorded); ring color rides the defaultEffects
  springTransition approximation; androidx's disabled snap not reproduced
  by the CSS approximation (recorded). notExposed: focus indicator,
  density (hub warns against), roving-tabindex keyboard nav.

## Switch (tokens/switch.json) — rebuilt 2026-10-30 (R4c)

- ONE hub set (78 tokens; no alternative forms exist). Track 52×32
  corner-full, 2dp outline unselected only (androidx draws Transparent
  selected — recorded); handle 16 off / 24 on / 24 with-icon / 28 pressed;
  icons 16dp both states; per-state HANDLE colors (hover/focus/pressed →
  primary-container / on-surface-variant); disabled rows per-state
  (selected handle surface @1 — not the legacy 0.38 catch-all).
- Icon color: hub primary vs androidx on-primary-container — hub applied,
  delta recorded. Disabled unselected outline @0.12 = androidx composite
  (hub gives color only — delta recorded). `checked` widened to optional
  (default false; backward compatible).
- Handle geometry = androidx ThumbNode applied: rest inset (32−size)/2,
  checked offset 24, travel 16/20, pressed inset = outline width —
  rendered as margin + springing translateX + center-origin press scale
  (28/size) landing exactly on the androidx pressed geometry; press
  growth instant `set` (androidx SnapSpec), release SPRING_FAST_SPATIAL;
  toggle size change = width/height CSS transition over the spring
  (AnimatedValue can't bind width — Button corner-morph projection).
- State layer: the official 40dp UNBOUNDED circle renders host-clipped
  52×32 (view-bounded ripple/ink can't express either official shape —
  stateLayer.applied records it). Icon crossfade = legacy resident layer
  retimed SPRING_FAST_EFFECTS (hub+androidx silent; segmented precedent).
- Legacy corrections: 12px glyphs → 16dp; unselected icon on-surface-
  variant → surface-container-highest; overlay state layers → ripple
  strategy + hub layer colors; per-state disabled; travel 12 → 16/20.
  notExposed: deprecated prior-design rows (20dp handle, level1
  elevation, shadow color, 0.38 catch-all), focusIndicator, high-contrast
  overrides. Coordinator fix at landing: disabled-row data pins →
  field-wise; demo probe key union gained trackOutline.

## Actions showcase (R3c) — consolidated 2026-10-30

buttons.tsx demos the rebuilt surfaces: IconButton 4 variants × selected ×
disabled (named icons), Fab colorways + labeled extended/large, SegmentedButton
sm + multi, ConnectedButtonGroup multiple + resting-sm connected geometry,
SplitButton 4 variants + xs/sm/lg/xl sizes. Probe-critical testIDs and
first-match order preserved (grep-verified vs tools/probe-button-style.mjs).
Compile + App.test regression green in the final suite run; REAL component
visuals still pending the CDP wave (see rebuild-waves handoff).

## Slider (tokens/slider.json) — rebuilt 2026-10-30 (R5a), closed 2026-10-31

- Common set (96 tokens) + five Expressive size sets (xs/s/m/l/xl; API
  default xs = the legacy look). Segmented tracks with the 6dp+half-handle
  gap; outer corners 8/8/12/16/28, inner corners 0 (hub wins over
  androidx's private 2dp — delta). Handle narrows 4→2dp SNAPPED under any
  interaction. End-stop indicator 4dp on-secondary-container whenever its
  inactive segment exists (3:1 contrast rule). Value indicator
  token-verified inverse-surface/inverse-on-surface, label-large size with
  body-large weight/tracking verbatim mix (14/20/400/0.5), bottom-space
  12dp (was 4). Disabled rows @0.38/0.12. NO ripple (hub deprecates the
  state-layer rows b/323475024; the pressed cue is handle-shrink +
  value-appear) — documented deviation from the press-host strategy.
- Additive props: size, stops (per-step dots), insetIcon (m/l/xl).
  Hub-internal delta recorded (M handle 44 vs Measurements 52 — token set
  wins). Latent legacy reactivity bug fixed (body-level consts froze track
  fractions). `-translate-x-1/2` class carry-over on the value bubble
  (no numeric equivalent — commented). Corner-shrinking + vertical forms
  in notExposed.
- **Range-mode grab race — RESOLVED + VERIFIED (2026-10-31; slider
  11/11, check clean, full suite 244/244):** the failure was an
  async-measure GRAB RACE, not a semantics question. slider.tsx decided
  the grabbed end only inside the async track.measure().then at grant;
  the headless engine can dispatch a responder move between grant and
  that resolution (nsh-testing/headless/pointer.rs), which drove the
  STALE dragEnd (previous gesture's slot) to the finger — the late
  nearestEnd then grabbed that already-moved end (trace: slot 0 dragged
  100→47 at the finger, d0≈0.7px vs d1≈117px → slot 0 held → final
  0..80). Fix (fast e9430b43): synchronous grab+seek at grant from
  last-measured geometry; the async measure refreshes geometry only
  (first gesture keeps the measure-then-seek path). Test expectation
  verified correct per our API. **androidx ruling (pinned Slider.kt
  v2_3_5, recorded as slider.json apiMapping.rangeAndroidxDelta):**
  RangeSlider captures the thumb at POINTER DOWN (nearest; tie → thumb
  right of the press), re-picks by drag direction when both thumbs are
  within slop of the down, and CLAMPS thumbs against each other — NO
  crossing, sorted reports. Our claim-time nearest grab (tie→slot 0
  held), slot-order reports and crossing stay as a documented
  pre-rebuild byte-compat divergence (the prior "androidx models the
  same" claim was wrong). Theme-switch,
  data pins, step, disabled, platform branches all green.

## Card + Divider (tokens/card.json) — rebuilt 2026-10-30 (R5b)

- Containers filled surface-container-highest / elevated
  surface-container-low / outlined surface; corner medium 12; paddings 16;
  rest L0/L1/L0 with hover lifting ONE level; state layers on-surface
  constant; outlined 1dp outline-variant border swapping to on-surface on
  focus; press host ONLY when onPress ("non-actionable cards don't
  ripple"), single ripple otherwise.
- **surfaceVariant ruling (coordinator, 2026-10-30):** the hub's filled
  disabled row names md.sys.color.surface-variant, absent from the
  baseline theme — added to theme.json (light #e7e0ec / dark #49454f) +
  ROLE_TOKEN; the exact row (surfaceVariant@0.38) now applies like
  elevated's; the interim whole-card-opacity fallback retired. androidx
  composite quirks recorded as deltas, not merged.
- Divider: the 2-token set (1dp outline-variant) + measurements inset
  semantics (start 16/0, both 16/16, end mirror 0/16); inset modes drop
  the fixed width so margins carve the rule (the legacy w-full + margin
  overflowed).

## Chip + Badge (tokens/chip.json) — rebuilt 2026-10-30 (R5c)

- All four chip sets transcribed (assist/filter 51, input 107,
  suggestion 51 tokens). Flat outlines outline-variant@1dp (legacy used
  outline). Filter leading icon split applied (unselected leading =
  primary, 2024 update; deprecated with-icon rows recorded). Input
  SELECTED rows applied (secondary-container fill, width-0 outline,
  leading icon stays and recolors primary). Per-side padding 16 plain /
  8 with element; 48dp delete target (was 40). Filter's swapped pressed
  pair applied as data. Elevations: elevated L1→L2 hover, flat selected
  filter L1 hover lift, disabled elevated → L0. No pressed shape morph
  (hub defines none; androidx Expressive ladder recorded). Selected /
  elevated draw no border (width-0 rows). assist/suggestion `selected`
  borrows the filter rows (apiMapping). Check motion on the radio
  precedent; a11y role delta recorded (androidx Role.Checkbox vs kept
  role=button + selected state).
- Badge: dot 6×6 / pill 14–16 with 4dp padding from the measurements
  (placement top 0 / right 0, large −2/−4; androidx's leading-edge grow
  recorded as delta — nsh pins the trailing edge); fx-chip-delete
  contract preserved (components.test.tsx).
- Coordinator fixes at landing: IconName casts (slider/chip), chip test
  "transparent" → "#00000000" (resolver emits 8-digit hex).

## Material shape library + LoadingIndicator official set (tokens/material-shapes.json) — geo wave m1, 2026-10-31

- **L1 placement ruling:** shared foundation file (plan
  docs/expressive-geometry-plan.md §4.2/§6-1) — 35-shape library schema
  (construction kinds, `CornerRounding` incl. smoothing, transforms,
  `gridPhaseDeg` default 0); the 7-shape indicator set transcribed
  VERBATIM from androidx `MaterialShapes.kt` (SoftBurst / Cookie9Sided /
  Pentagon / Pill / Sunny / Cookie4Sided / Oval — all corner smoothing 0;
  constructions + sources in the JSON).
- **shape.ts:** `buildShape(def, vertexCount=72)` — doRepeat expansion →
  tangent-arc corners at smoothing 0 (throws for smoothing ≠ 0 pending
  `androidx.graphics.shapes` vendoring — backlog, plan §6-5), shared 5°
  grid, max-radius normalization; `LOADING_INDICATOR_SHAPES` reads the
  JSON; `sampleMorph`; legacy generators kept as deprecated aliases.
- **loading-indicator.json v2:** `applied = OFFICIAL` sequence; motion =
  ramp-Bézier (empirical fit to spring d0.6/s200, ~474 ms ramp) + hold
  plateaus (~176 ms) on ONE 0→7 value at 650 ms cadence; rotation
  accumulator +630°/cycle (7×90° — doesn't wrap 360°; 1 JS tick/4550 ms,
  zero per frame; plateaus hold exact quarter-turns); `cornerFraction`
  0.01 residual stroke (real corner arcs exist now).
- **Evidence (geo-m1):** check clean, full 313/313 (+1 geometry test);
  deterministic per-shape screenshots vs an independent reference —
  maxDev ≤ 0.0093 unit-radius, Cookie4Sided passes at 72 vertices (no
  90 fallback); 2-cycle screencast diff — plateaus/ramps/holds ≈
  650/474/176 ms matching the keyframe spec. Perf signal: headless
  demo-open wall-time delta +12 ms median-of-5 (2002→2014 ms, 72v vs
  24v) — a coarse outer signal ONLY; not a JS-call-budget, first-record
  or per-frame measurement, and per-indicator cost is NOT claimed.
  artifacts/geo-m1-*, logs /tmp/geom1-*.
- **Known approximations (documented in the JSON):** spring overshoot
  rides the single morph value as a ≤9.48% next-shape lean (~200 ms) vs
  androidx's radial extrapolation; rotation restart JS tick.
- **Pending:** m2 — CircularWavyProgress indeterminate → segment-gated
  rotating wavy arc (plan §3, ruling 6); androidx.graphics.shapes
  vendoring conditional (Option B only).

## geo m2 — CircularWavyProgress official rotating wavy arc (2026-10-31)

- **Landed (Option 2, ruling 6):** the indeterminate closed-loop
  approximation REPLACED by the official choreography as a static
  node graph — flat-ring 6 s values (1080° linear + four 90°/300 ms
  emphasized-decelerate steps; sweep 0.1→0.87→0.1 Standard), wave
  riding ARC LENGTH (androidx semantics) via existing sinNode chains,
  per-sample arc-coordinate clamp, 72 gated sub-paths, zero JS per
  frame. Residue documented in progress.json (fade granularity ≈12.5°;
  clamp folded into the fade).
- **Engine finding (recorded in JSON engineFinding):** the plan's
  zero-width-stroke gate is WEB-UNSAFE — web canvas ignores
  `lineWidth = 0` (spec: keeps previous value → hairline ring;
  fixture-proven). Shipped gate = globalAlpha (0 renders nothing
  everywhere; extents matched predictions exactly). BACKLOG CLOSED
  (linear-hairline, 2026-10-29): the LINEAR indeterminate's
  segmentWidth/collapseAfter width gates CONFIRMED leaking
  full-strength track strokes at gate-closed positions on the packaged
  web engine (engine probe + component-level fixed-phase A/B replay,
  artifacts/linear-hairline/ — 599 leak px, exact track color, zero
  diff at open positions); the six linear gates now ride animated
  globalAlpha like the arc (same-file fix; regression coverage = the
  re-runnable A/B probe, artifacts/linear-hairline/).
- **Evidence:** check clean, full 315/315 (+2 pins); cdp-smoke 6/6 ×2
  on the final package (the only probe referencing progress testIDs);
  per-frame angular profiles ~430 frames/scheme — extent 35°↔318°
  (spec 36°/313° + fade), rotation proven, radial std ≈ the 1.6 px
  wave, FFT ≈10 cyc/turn; screenshots artifacts/geo-m2-wavy-*;
  perf (labeled: targeted headless wall-time median-of-7 per open(),
  NOT per-frame/first-record) closed loop 2005 ms vs shipped 2004 ms
  → −1 ms; direct recording cost not separately measured.
  Logs /tmp/geom2-*; summary /tmp/geom2-summary.md.

## R8 — navigation family: TopAppBar / NavigationBar / NavigationRail (2026-10-31)

Implementation batch (3 fasts, no nsh) + sole verification owner;
full detail in tokens/*.json `source`/`androidxDelta`/`whyNotExposed`.

- **TopAppBar** (top-app-bar.json): hub ACTIVE sets applied (common 13
  + small 4 + medium-flexible 4 + large-flexible 4); 89 rows
  recorded-not-applied (search-app-bar rows belong to the
  SearchBar/SearchView surface; avatar; baseline medium/large; 72
  deprecated incl. the hub-bug'd on-scroll shadow-color). Rulings: API
  `large` → large-FLEXIBLE per hub not-recommended ruling — 152→120
  (152 only with subtitle; title display-small; spec-forced
  legacyDelta/apiMapping); centerAligned merged into all sizes
  (hub/androidx agree); additive `subtitle?`; NO press host (header
  landmark — slotted IconButtons carry the ripple); level0→level2
  elevation on scroll with surface→surface-container tint; collapse
  thresholds derived expandedHeight−64 (48/72 medium, 56/88 large);
  elevate threshold 8 = recorded engineering constant.
- **NavigationBar** (navigation-bar.json): hub FLEXIBLE md.comp.nav-bar
  (23) + item.vertical (5) applied; baseline (52)/horizontal/badge/
  focus rows recorded-not-applied. 64dp minHeight (a11y growth);
  56×32 corner-full pill @6dp item padding (6+32+4+16+6=64 validates);
  **active label = secondary** (flexible row; legacy baseline
  on-surface superseded — visual API change); state layers
  on-secondary-container @8/10/10 BOTH states; elevation level2
  (androidx Level0 delta); disabled = androidx inactive-colors @0.38
  with undimmed indicator (androidxDelta); indicator = hub
  center-expansion ONE-axis (scaleX fastSpatial + opacity fastEffects,
  per-item) replacing the legacy sliding pill (legacyDelta). Icon
  slots deliberately NOT widened to name|element —
  navigation-drawer.tsx (R9a) compiles against `Icon name`; one-line
  follow-up recorded. Additive: item disabled/alwaysShowLabel/badge;
  navigationBarItemColors().
- **NavigationRail** (navigation-rail.json): 53 applied rows
  (nav-rail 14 / collapsed 7 / expanded 11 / item 10 / vertical 6 /
  horizontal 5); baseline 71 condensed under baselineDeprecated.
  Active vertical label secondary; on-secondary-container layers both
  states; geometry top 44 / item 64 / space 6 / header gap 40 / widths
  80/96. androidxDeltas: item height, vertical space, header spacer,
  indicator-clipped ripple → full-width cell projection. ENGINE
  finding: native transitions have no width (style.rs) → indicator
  expansion = center-origin scaleX + nested bg fade (end states
  exact). Additive: variant collapsed/expanded(+modal), width
  narrow/wide, alignment top/center, alwaysShowLabel; local
  NavigationRailItem type decoupled from NavigationBarItem;
  sharedDrawerMenuItem block transcribed for R9a (inactive.pressed
  hub inconsistency flagged); MODAL set's modalColor row paints
  surface-container (defect fixed at verification: was ignored).
- **R8 verification** (2026-10-31): check clean; full 347/347 (315
  baseline + 32 new; single tee'd closing run /tmp/r8v-full.log —
  capture-once ruling). NEW tools/probe-navigation-style.mjs 53/53 ×2
  schemes: statics (64/112/120/152 heights, 22/28/36 titles), pill
  opacity/scaleX 56×32 r16, secondary/OSV labels, badge, hover
  blends, disabled @0.38 + undimmed pill, rail 80/96/220 geometry +
  24/56 scaler, modal surface triple, shared-signal cross-component
  presses, REAL CDP wheel scroll (tint + level-2 shadow + collapse
  at 48/56 + full restore). Regression board exact ×2 (36/55/74/6/46).
  Deviations: rail label-fade is rail-level (per-item fade bar-only);
  center-title ~12dp span-offset (probed 12±4).
- **Verifier engine findings (BIND R9+ probe/test briefs):** renderer
  applies paddings as INSETS (assert geometry, not computed padding);
  children are all-absolute with align-items "normal" (find nodes by
  size); alpha-0 reads back as `rgba(0,0,0,0)`; computed box-shadow is
  color-first; headless Chrome defaults to DARK scheme (pin
  explicitly); same-URL navigate no-ops (unique query per probe run);
  bare `id:` spanStyle unresolved — use the `id:X >> text:X`
  View-wrapped pattern.

## R9 — drawer / tabs / list family (2026-10-29)

Implementation batch (3 fasts, quota-interrupted + resumed) + sole
verification owner. Full detail in tokens/*.json fields.

- **NavigationDrawer** (navigation-drawer.json): hub baseline set +
  the rail's sharedDrawerMenuItem block ABSORBED verbatim (provenance
  kept); 4 deprecated sets transcribed-not-applied; 6 notExposed + 6
  androidxDeltas + 8 legacyDeltas. Rulings: inactive.pressed applied
  AS WRITTEN (on-secondary-container both states — family-consistent);
  hub corner.large.end beats androidx RectangleShape (standard sheet
  rounds end corners 16); modal level1. SPEC-FORCED API shift:
  always-open dock renamed `standard`; `dismissible` now open-gated
  (hub Visibility); `open` defaults true — only dismissible+open=false
  changes behavior. Icons widened name|element + optional; divider /
  sectionLabel entries; headline slot; item badge element; active
  label weight 700; width 300→360.
- **Tabs** (tabs.json): hub primary 48 + secondary 35 sets; focus-
  indicator rows notApplied (unpublished values). Secondary active =
  ON-SURFACE (legacy primary was wrong — legacyDelta); title-small BOTH
  variants; secondary icons now render; heights 48/64 by stacked icon;
  indicator primary 3dp inset-2 min-24 top-corner-3 / secondary 2dp
  full-width; ONE sliding indicator via per-tab onLayout origins
  (translateX spring DEFAULT_SPATIAL; width snaps — engine limit
  recorded; inline fallback for unmeasured/headless); divider ADDED
  (outline-variant via the hub annotation redirect); pressed layer =
  primary both primary states (swapped pair); disabled = md.sys 0.38
  projection. Additive: iconPosition, badge, per-item disabled;
  tabColors/tabRowHeight/primaryIndicatorLength exports.
- **List/ListItem** (list.json): PUBLIC API byte-compatible (R7
  search-view fixtures unchanged) + additive overline/trailingText /
  variant segmented; List paints surface + corner-large. Expressive
  shape ladder rest xs→hover md→focus/pressed lg→selected lg on
  fastSpatial; selected = secondary-container container + on-
  secondary-container content (legacy headline-only tint superseded);
  disabled per-content on-surface@0.38; heights 56/72/88 via androidx
  ListItemType derivation; lean render (module statics, 1 computed +
  1 ripple per row). ~57 rows applied; avatar/image/video/dragged/
  expand/focus-indicator/divider notApplied with reasons.
- **R9 verification** (2026-10-29): check green; full **384/384**
  (347 + 37 new: drawer 10 / tabs 15 / list 12; zero deletions —
  pan-drag never flaked). Integration fixes: drawer out-of-scope
  closure TS2304 ×2; demo Scroll wraps (viewport clipped below fold);
  6→8-digit hex pins; spec-true test corrections (unselected headline
  on-surface per hub). search-view R7 budget watch: targeted 14/14 +
  green in full (lean-mount not needed). NEW tools/probe-r9-style.mjs
  **44/44 ×2**: real scrim press + Escape, pill rows 700/500, 336dp
  corner-full pill, indicator spring MOTION mid-flight + settle,
  secondary 2dp square + on-surface label, badge, disabled no-op
  @0.38, 72/88 rows, selection-fill move, 2dp segments. Regression
  board exact ×2 (smoke 6 / button 36 / actions 55 / selection 74 /
  inputs 46 / navigation 53). Showcase: standard-dock MUST-FIX +
  lists.tsx dead-radius drop + new sections; dismissible-dock +
  tabs-states previews added for probe reach. Open: drawer scrim
  press needs an 800-wide viewport (360dp sheet covers 390 preview —
  recorded).
- **Verifier probe-engine findings (BIND R10+ probe briefs):**
  font sizes normalize to unit-suffixed strings; match leaf SPANs not
  wrappers; move mouseAway before exact pins; unselected list rows
  PAINT surface (not transparent); presses may need retry-on-outcome.

## R10 — dialog / bottom-sheet / snackbar family (2026-10-29)

Implementation batch (3 fasts) + sole verification owner.

- **Dialog** (dialog.json): hub md.comp.dialog 45 rows applied
  (surface-container-high @L3 @28; icon 24 secondary; headline-small;
  body-medium on-surface-variant; label-large primary text actions;
  280–560 width); scrim = androidx 32% (drawer ruling — set has no
  scrim rows); full-screen set (56 rows) transcribed-NOT-applied incl.
  hub bug annotations; no hero variants exist (recorded). NO ripple
  on dialog surfaces (androidx-faithful — action ink rides their text
  Buttons); Escape when:"always". API byte-compatible superset +
  divider / DialogAction.disabled / icon-name slots / dialogColors();
  headline centers under icon; 280→280–560. Retired one tokens.ts
  importer.
- **BottomSheet** (bottom-sheet.json): hub sheet.bottom 13 rows (7
  applied + 3 measurement; deprecated + focus + minimized notApplied).
  Both variants rest level1; handle at FULL alpha (0.4 row deprecated
  b/278783477 — VISUAL CHANGE vs legacy /40); handle wrapper = 48dp
  a11y strip; detents honestly recorded (one content-driven height +
  drag dismiss/settle + handle close; no window-height signal /
  nested-scroll hand-off / multi-anchor; 80% house cap). Additive:
  variant modal/standard, dragHandle, accessibilityLabel, onHandlePress
  (legacy inert handle FIXED), bottomSheetColors(). Retired one
  tokens.ts importer.
- **Snackbar + SnackbarHost** (snackbar.json): hub 40 rows → 29
  applied / 11 recorded-not-applied; androidx agrees on every applied
  row; duration table Short 4000 / Long 10000 / Indefinite + default
  rule adopted. Action layers inverse-PRIMARY @8/10/10 (legacy
  inverse-on-surface overlay child — banned mechanism + wrong color,
  fixed); vertical padding 12→14; SPEC-FORCED default: actioned →
  indefinite (androidx + hub a11y), else short; Escape dismisses;
  withDismissAction additive (hub close-affordance rows); host queue/
  timer/swipe machinery byte-preserved; live-region/announce =
  framework gap recorded notExposed (role alert kept); motion =
  motion.ts transient pairing (no snackbar motion tokens in either
  snapshot — recorded engineering). tokens.ts loses 2 importers.
- **R10 verification** (2026-10-29): check clean; full **418/418**
  (384 + 34: dialog 10 / sheet 9 / snackbar 15; zero deletions; one
  tee'd run). Integration fixes: predicted TS7 JSON-widening casts;
  joined-row test matching; timed-pill poll fix; overlays.tsx
  compile fixes. NEW tools/probe-r10-style.mjs **34/34 ×2**: dialog
  scrim/Escape/ink/divider/headline-centering (Δ0.4px)/width clamp;
  sheet top-28/L1/scrim/32×4 handle in 32×48 strip/handle-tap/REAL
  drag-down dismiss + drag-up settle-back (stable — drop never
  used)/standard dock; snackbar inverse pill r4/Escape/pinned-4000
  real duration/queue oldest-first maxVisible 2/actioned
  indefinite/Undo auto-complete/close affordance. Regression ×2:
  smoke 6 · button 36 · actions 55 · selection 74 · inputs 46 ·
  navigation 53 · r9 44 — all green. Showcase: MUST captions fixed
  (standalone pinned 4000; host actionless 4s / actioned indefinite +
  withDismissAction) + standard-dock + dialog divider. Engine nuance
  recorded: ink paints opaque content color with alpha on element
  opacity.
- **Backlog (verifier finding, outside R10):** app overlay HOST layer
  is not window-wide at 900px web (scrim 754w @x113; components center
  exactly within it; phone pixel-exact) — shared R7-era machinery,
  cosmetic; revisit at the R13 sweep.

## R11 — menu / tooltip family (2026-10-29)

Implementation batch (2 fasts) + sole verification owner.

- **Menu** (menu.json): hub BASELINE md.comp.menu ~26 rows applied
  (surface-container @L2 @xs(4), 112–280, 48dp items, 12dp padding,
  24dp icons, divider 1dp outline-variant ×8/12 inset — hub+
  androidx MenuTokens v0_210 agree); Expressive vertical-menu family
  (common 59 + standard 84 + vibrant 70) transcribed applied:false
  (capture-once). Spec-forced visual deltas (legacyDelta): minWidth
  180→112, shape sm→xs, selected = secondary-container fill +
  on-secondary-container (was primary tint), disabled per-content
  @0.38; overlay-child state layers → element layers + ink; anchoring
  preserved (top:"100%" verified 8.0 exact at probe); engine limits
  (no window-wide catcher, no auto-reposition) recorded notExposed.
  API superset + MenuDivider/trailingIcon/trailingText/menuColors();
  2 tokens.ts importers retired. split-button.tsx inherits the
  rebuild (stale header comment — R13 follow-up).
- **Tooltip + RichTooltip** (tooltip.json): plain 9/9, rich 33/35
  applied (surface-tint deprecated, shadow-color not-applied). Rich
  palette CHANGE inverse→surface-container family + body-md + action
  primary @8/10/10 (spec-forced, both sources agree); transient
  1500ms (androidx TooltipDuration + hub; legacy 2000/3000 retired;
  explicit autoHideMs unaffected); NEW hover reveal per hub
  (persistent actionable rich hover-EXCLUDED; hover-out 1.5s linger
  — hub wins over androidx immediate); caret not exposed (no hub
  rows, androidx null); motion = fade pairing (springs recorded
  notApplied); a11y gaps recorded (no tooltip role/live-region —
  androidx same gap b/496338253). 1 tokens.ts importer retired.
- **R11 verification** (2026-10-29): check clean (real exit code via
  PIPESTATUS[0]=0 + empty log); full **444/444** (418 + 26; zero
  deletions); probe-r11-style.mjs **28/28 ×2**. REAL defects fixed
  at verify: rich action onPress unwired (false-pass catch), plain
  pill 14px→body-sm 12px size classes, rich trigger IconButton
  swallowed long-press (press-host chain; now non-pressable 48×48
  View+Icon). Long-press evidentiary bar satisfied route (a): real
  CDP mouse press held 800ms + during-hold sampling + primitive
  grounds (pressIn 500ms longTimer). Removed resolver-shape asserts
  were never-executing test-scope assumptions (R2 ruling);
  replacement = exhaustive per-field themed probes — no lost
  contract. Regression ×2 all green (smoke 6/button 36/actions 55/
  selection 74/inputs 46/navigation 53/r9 44/r10 34). Showcase:
  MenuDivider+trailingText row, selection-fill caption, h-96 fix,
  hover captions, trigger composition fix.
- **Verifier engine findings (BIND R12+ briefs):** pressable children
  SWALLOW wrapper gestures (press-host chain = nearest-pressable
  first); `onPress={undefined}` registers nothing; multi-line text
  renders per-line leaf spans; headless app.hover fires onHoverIn
  (proven); catcher press-by-id works at negative coords.

## R12 — picker family: date-picker / date-range-picker / time-picker (2026-10-29)

Implementation batch (3 fasts, no nsh, calendar.ts + time.ts ended up
untouched) + sole verification owner (rotated once at the parent-ordered
loop boundary; the successor closed every board).

- **DatePicker + DatePickerDialog** (date-picker.json): docked (96 rows)
  + modal (111) applied row-level with per-field sources; modal-input
  (22) transcribed-not-applied; docked month/year-menu + year-selection
  rows captured as counted groups; deprecated surface-tint quoted.
  Spec-forced (legacyDelta): docked 280px bare grid → 360×456
  container-high card corner-large L3; dialog 328→360 fixed 524 high;
  day cells 48dp docked (modal 40 + hitSlop→48); day/weekday labels
  body-large; today = primary label + 1dp primary outline; unselected
  layers on-surface-variant; outside-month dimmed inert labels (docked
  only — modal set has no such rows); dialog on the R10 Dialog pattern
  (scrim 32%, motion, Escape always). Rulings: modal height 524 (hub)
  vs 568 (androidx) — hub applied, delta recorded; docked 40-in-48
  state-layer row pinned-not-applied (overlay-children ban — element
  styles cover the 48dp cell; day.stateLayerRenderingNote). Additive:
  datePickerDayColors({selected,today,disabled}) + datePickerColors();
  testIDs preserved + -supporting/-divider. tokens.ts loses ELEVATION +
  rippleColor importers.
- **DateRangePicker** (date-range-picker.json): the modal set's
  range-selection rows applied (the only official range spec); modal
  surface chrome / docked set / year rows transcribed-not-applied —
  the embedded grid is not the 360-wide modal form factor (a full
  DateRangePickerDialog is a recorded coordinator non-goal). Hub wins:
  container 524 vs androidx 568 (delta). Androidx applied where hub
  silent: disabled-date projection 0.38 incl. committed-endpoint
  dimming. Spec-forced: band primary-container→secondary-container
  with on-secondary-container labels; day/weekday body-large; month
  subhead title-small on-surface-variant; layers 8/10/10; today ring
  extends to band/disabled cells; ", today" label suffix; 48dp
  vertical-only hitSlop (segmented-button ruling). Additive:
  dateRangePickerColors(); testIDs unchanged. tokens.ts loses
  rippleColor importer.
- **TimeInput + TimePickerDialog** (time-picker.json): time-input 75
  rows applied (hub + androidx agree on every shared row); the 99-row
  dial set transcribed-not-applied (coordinator-accepted
  non-implementation); container rows realized by the dialog card
  (apiMapping — the hub input picker is always modal); no disabled rows
  in either source → 0.38/0.12 projection (FAB precedent). Spec-forced:
  fields 64×56 outlined → 96×72 filled surface-container-highest,
  display-medium digits, 24dp display-large separator; native vertical
  52×72 AM/PM selector (tertiary-container pair, 1dp outline, divider,
  title-medium, role="radio" halves, per-half ink) replaces the
  SegmentedButton host; per-field garbage rings dropped (invalid shows
  via error hint only; caller `error` prop keeps outlines); card
  fixed-328 → minWidth-328 content-driven; dialog motion adopted.
  Editing machinery byte-identical to legacy (buffers, blur
  normalization, validity flips, confirm gating, Escape, quick picks);
  draft/draftValid moved into the per-open overlay (re-seed-on-open =
  mount guarantee). Steppers wrap under the fields inside the dialog
  (96+96+24+52 > 280 content width) — recorded. Additive:
  timeInputColors() + -headline/-separator testIDs. tokens.ts loses its
  ELEVATION importer — **all picker tokens.ts importers now retired**.
- **R12 verification** (2026-10-29): `nsh check` exit=0 (PIPESTATUS);
  targeted 7/7 + 8/8 + 8/8 + root components 35/35; full **426/426**
  exit=0 (/tmp/r12v-full.log = closing evidence; no production file
  changed after it). probe-r12 light 74 PASS frozen + the rotated 7
  re-verified **8/8** (one stale light pass corrected: the old #51 had
  pinned a swallowed-typing artifact; it now pins the true
  last-valid-commit `10:09 · 10:09 AM`); **dark full board 81/81**;
  inputs board **46/46 ×2** (only changed board — other 8 reuse
  frozen-tree evidence). All 7 rotated FAILs confirmed harness-layer by
  direct DOM reads BEFORE any predicate was written: word-box caption
  collapse (two-line caption drops the boundary space), border on the
  .nsh-border overlay child (host reads 0px), Cmd+A select-all dead →
  triple-click selects 0..2. Zero product defects; integration fixes
  landed pre-suite in the green tree (date-picker theme imports,
  RangeData.label hoist, test selector fixes, inputs.tsx h-480→560,
  new root picker-r12.demo.tsx).
- **Verifier engine findings (BIND R13 briefs):** multi-line captions
  render as word-boxes that DROP boundary spaces — compare
  squash-whitespace with ordered tokens; the a11y note: aria-label
  mirrors the collapsed text (nsh a11y gap, recorded). Cmd+A is dead in
  the packaged web input (selection stays collapsed at 1,1; maxLength
  blocks append) — triple-click selects 0..2. Text testIDs DO register
  div data-testid hooks on the packaged build — read the actual DOM
  before declaring a hook missing.

## R13 — final wave: tokens.ts retirement, shape.ts final pass, sweep (2026-10-29)

- **tokens.ts DELETED** — repo-wide importer sweep across all
  .ts/.tsx (src/ + root demos/tests/App, every path form) returned
  ZERO (the 77 "tokens" import hits are the L1 `./tokens/<name>.json`
  DIRECTORY — a different module; symbol sweep clean; index.ts never
  re-exported it; no test data-pinned its contents). The MD3E_PLAN
  token-stack migration is COMPLETE: every component reads L1 JSON →
  theme.ts → ripple/press machinery → thin renderer.
- **shape.ts KEPT** (production importer: loading-indicator's
  LOADING_INDICATOR_SHAPES / VERTEX_COUNT / morphKeyframes / Shape).
  Audit-era deprecated built-ins (star, squircle, CIRCLE, SOFT_STAR_4,
  SQUIRCLE, SOFT_STAR_6) retired per geometry-plan §4.1 and shape.ts's
  own final-pass note: four had zero importers; CIRCLE/SQUIRCLE
  survived only as two hand-written-constant fixture pins (deleted;
  retained coverage = the official-set normalization + star-convexity
  loop over all 7 shapes, buildShape byte-determinism pin, Sunny
  golden pin). morphPolygonPoints kept for one-off callers.
- **CONVENTIONS.md** — two factual fixes ("is being rebuilt" → R1–R12
  closed; stale "no barrel file" line). **index.ts** — barrel verified
  complete: all 37 public component modules exported;
  ripple/theme/calendar/time/typography correctly internal.
- **Showcase sweep** — no stale captions, dead demos, or wrong R12
  geometry. Overlay HOST layer (900px web) scope DOCUMENTED: scrim is
  parent-relative absolute (dialog.tsx:283); nsh has no portal
  primitive; real fix = app-root window-anchored host + hoisted state
  for unanchored overlays (trigger-anchored menus/tooltips would need
  coordinate translation) — deferred as architecture work (backlog
  item 2, decision owner successor/user).
- **R13 verification** (2026-10-29): `nsh check` exit 0 · targeted
  loading-indicator 11/11 · full **426/426 zero-delta** vs the R12
  baseline (6m30s; /tmp/r13v-{check,targeted-li,full}.log +
  artifacts/r13-final/). No probe board re-runs: removed exports had
  zero consumers and the active shape tables are byte-identical
  (re-proven in-suite by the deterministic-rebuild pin).

## Verification status

- **B phase (2026-10-31, mirror-free consumers):** `nsh check` clean;
  `tools/test-par.sh` green with 66/66 files, 885/885 tests (the baseline
  count — deletions removed layers, not coverage). G1+G2 commit `b703fef`
  (17 files, +97/−323) plus the G3 partial-cleanup commit. Probes were migrated
  to read the real bound token nodes; the historical slot table above was
  reconciled with the contracts for Checkbox, DatePicker, DateRangePicker,
  Dialog, Radio, Switch and TextField. No pixel/performance benchmark was run,
  so this is type/test evidence, not a claim that every visual frame or speed
  was re-verified.
- **R5 (2026-10-30, containers+selection cluster):** `nsh check` clean
  (after coordinator TS fixes: unsupported `key` prop on View, IconName
  casts, toBeUndefined); **243/244** — slider 10/11 (the range-mode
  slot-grab test OPEN, diagnosis in rebuild-waves.md handoff), card 11/11
  (incl. the surfaceVariant exact-row ruling), chip+badge 16/16. Agents'
  self-reports claimed clean validation they could not run (no nsh) —
  several test-helper/TS defects surfaced at coordinator verification;
  the enabled-reports-first + field-wise + probe rulings held.
- **R4 (2026-10-30, selection cluster):** `nsh check` clean; **206/206
  tests** (R3's 172 + checkbox 12 + radio 11 + switch 11). Coordinator
  integration fixes at landing (checkbox onPress wiring — the inert-
  component False-Pass catch: a disabled-gating test can false-pass on
  a non-pressable view; always assert an ENABLED control reports
  first); all evidence rulings respected.
- **R3 (2026-10-30, CLOSED):** `nsh check` clean; **172 tests: 172
  passed** — fab-menu 15/15 after the fixture scroll-clip fix + FastEffects
  alpha spring restoration (see the FabMenu incident record), floating-
  toolbar 12/12, showcase consolidation green in the same run.
- **R2 (2026-10-30)**: `nsh check` clean; **145/145 tests** (R1's 107 + 11
  segmented + 11 split + 12 button-group + 1 pure-resolver). Three fixup
  rounds, all test/fixture-level: dead span-backgroundColor reads →
  color-encoded probes; byte-equality on annotated JSON rows → field-wise;
  pure-data tests scoped to short-circuit null rows (token() is undefined
  unthemed — disabled/selected resolver branches need the themed app).
- **R1 (2026-10-30)**: `nsh check` clean after coordinator integration fix
  (fab label-type narrowing via computed). **107 tests ran, 102 green** at
  that checkpoint — 8/8 fab; the 5 icon-button probe-fixture failures were
  fixed the same day (targeted re-run 20/20); the R2 full suite supersedes
  this count.
- Button baseline: `nsh check` clean; **91/91 headless tests** (80 legacy + 11 in
  `src/button.test.tsx`: variant colors via spanStyle, appearance
  switching (`app.setColorScheme`), per-size typescale, disabled/loading
  gating, icon contract, withAlpha/blend math, hitSlop/corner/spring
  helpers, keyboard tab+return activation (macos platform), android/web
  platform branches).
- **Runtime verification — `tools/probe-button-style.mjs` (CDP, packaged web
  build, mobile emulation OFF — real mouse events, light scheme pinned):
  30/30 PASS**, sampled from live computed styles:
  rest radius per size 16/20/28/48/68 (= half height, pill); square
  configuration 16 (md) / 28 (lg); outlined border 1px `outline-variant`
  on the web renderer's `.nsh-border` overlay child (borders draw on an
  overlay — encode.rs — not the host element); filled = no border;
  elevated dual-shadow vs filled `none`; **hover bg = exact flat blend
  rgb(115,94,171)** (= blend(primary, on-primary, 8%)); **press morph
  28→12 (md round) and 28→16 (lg square) through visible intermediates**;
  **the ported ink appears exactly at the OFF-CENTER press point (real
  mouse: press@{24,28} → ink@{24,28}) at α 0.10 in the content color and
  fades on release; a RAPID second press mid-fade re-triggers it at the
  new origin (x=73 = 0.75×width, α rising)**; while held the root carries
  only the hover layer; release restores;
  disabled container `rgba(29,27,32,0.1)` + content `0.38`;
  **regression (split-button)**: trailing capsule rest = primary fill,
  hover = opaque blend (was see-through — class tints replaced the fill);
  **regression (button-group)**: held edge segment tint = the element's
  own background, zero painted overlay children (the former overlay
  child lagged the LayoutAnimation spring on native).
  Runbook: package web build, serve :8799, Chrome CDP :9222, then
  `node tools/probe-button-style.mjs` (same setup as cdp-smoke.mjs).
- NOT yet verified: Android ripple appearance on a real device/emulator
  (the strategy is engine-documented and code-gated, and the android
  headless branch renders + presses); emphasized typescale in use (no
  consumer yet); native (non-web) rendering of the style-based button —
  the showcase `nsh dev` pass is the remaining visual check (bug-2's
  overlay-lag was reported on native and is fixed BY CONSTRUCTION — the
  state layer is the element's own background — but a native visual pass
  has not been made).
