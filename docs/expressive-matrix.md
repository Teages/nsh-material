# M3 Expressive support matrix — `src` vs official Material 3

Authoritative gap analysis of our component library against the official M3 / M3 Expressive
spec. Generated during the Expressive completeness phase; last re-audited line-by-line
against the current `src` tree after the fast-follow shipments (TS state at last full
typecheck: `tsc -p tsconfig.json --noEmit` clean).

**Current inventory (recomputed from the tree):** 37 component files in `src/*.tsx`,
plus 4 helper modules (`index.ts`, `motion.ts`, `calendar.ts`, `time.ts`); 38 `export *`
barrel lines in `index.ts`; 7,927 lines total (7,419 `.tsx` + 508 `.ts`).

## Sources & method

Specs were **not** written from memory. Consulted, in order:

1. **Local** — `.agents/skills/material-3/references/component-catalog.md` (836 lines; §Button
   Group at line 91, §Progress Indicator at 234, §Toolbar at 788, I/O 2026 notes on
   lists/menus/search). Confirmed it has **no** SplitButton or LoadingIndicator sections —
   those were taken from the official API reference instead.
2. **Official Compose Material 3 API reference** (authoritative for implementation status;
   `m3.material.io/components` was attempted but is a JS-rendered shell — 62 KB of markup,
   zero extractable component links — so it is noted as a fallback source only):
   - Package summary: <https://developer.android.com/reference/kotlin/androidx/compose/material3/package-summary>
     (fetched live; component presence verified by extracting every
     `href="/reference/kotlin/androidx/compose/material3/…"` anchor).
   - Individual pages fetched and signatures extracted verbatim:
     - <https://developer.android.com/reference/kotlin/androidx/compose/material3/SplitButtonLayout.composable>
     - <https://developer.android.com/reference/kotlin/androidx/compose/material3/LoadingIndicator.composable>
     - <https://developer.android.com/reference/kotlin/androidx/compose/material3/ContainedLoadingIndicator.composable>
     - <https://developer.android.com/reference/kotlin/androidx/compose/material3/ButtonGroup.composable>
     - <https://developer.android.com/reference/kotlin/androidx/compose/material3/HorizontalFloatingToolbar.composable>
     - androidx source (fetched live from android.googlesource.com/platform/frameworks/support/+/androidx-main/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/, `?format=TEXT`): `Tooltip.kt` (RichTooltip signature + slot fonts/colors, 4 dp anchor spacing, 320 dp max width, 36 dp action-label minimum, `rememberTooltipState(isPersistent)` doc comment) and `FloatingActionButtonMenu.kt` (menu/item/toggle-FAB signatures, `Alignment.End` default, stagger implemented as visible-item-count SlowEffects spring + per-item FastSpatial width/FastEffects alpha springs, "Icon that switches from an Add to a Close sign at 50% checked progress").
3. **Our inventory** — `ls src`, file headers, prop types (`docs/records/MD3E_PLAN.md` file map, historical, cross-checked).

**Presence findings worth calling out** (grep of the live package summary):

- ✅ Exists: `SplitButtonLayout`, `LoadingIndicator`, `ContainedLoadingIndicator`,
  `ButtonGroup` (+`ButtonGroupScope/Defaults/MenuState`), `HorizontalFloatingToolbar`,
  `VerticalFloatingToolbar` (+`FloatingToolbar*` classes), `FloatingActionButtonMenu`,
  `FloatingActionButtonMenuItem`, `ToggleFloatingActionButton`, `LinearWavyProgressIndicator`,
  `CircularWavyProgressIndicator`, `MaterialExpressiveTheme`, `MotionScheme`,
  `MediumFlexibleTopAppBar`, `LargeFlexibleTopAppBar`, `FlexibleBottomAppBar`,
  `ShortNavigationBar(Item)`, `WideNavigationRail`, `ModalWideNavigationRail`,
  `SegmentedListItem`, `DropdownMenuGroup`, `CheckableDropdownMenuItem`,
  `SelectableDropdownMenuItem`, `AppBarWithSearch`, `VibrantTimePickerDialog`,
  `@ExperimentalMaterial3ExpressiveApi`.
- ❌ **Not** in the official reference: `ListItemGroup` (0 matches), a plain/docked `Toolbar`
  (the MD3 spec's "Toolbar" surfaces in Compose only as the FloatingToolbar pair),
  `ConnectedButtonGroup` (0 matches).

## Status legend

| Official status | Meaning |
|---|---|
| Stable | In the stable `androidx.compose.material3` API |
| Expressive | Part of the M3 Expressive set (in Compose behind `@ExperimentalMaterial3ExpressiveApi`); presence verified in the live reference |
| Stable + Expressive variants | Stable base with an additional Expressive variant |

| Our status | Meaning |
|---|---|
| **COMPLETE** | All official variants/states implemented per spec (minor cosmetic notes only) |
| **APPROXIMATE** | Implemented; named deltas listed |
| **MISSING** | No file in `src/` |

## Matrix

### Actions

| Component | Official status | Our status | Notes |
|---|---|---|---|
| Button (5 variants) | Stable | **APPROXIMATE** | `button.tsx` — filled/tonal/elevated/outlined/text, disabled state layer, `class`/`style` passthrough. Press feedback (token-stack rebuild): the Material ink ripple — native `android.ripple` on Android, the ported ink elsewhere; hover/focus stay flat state layers, and the pressed corner morph is carried by `activeStyle`. Approximation: that morph runs as a CSS transition approximating the `fast.spatial` spring (`AnimatedValue` cannot bind radius); no hover elevation (hub marks the token obsolete). |
| Button sizes (xs–xl) | Expressive | **COMPLETE** | 5 sizes per catalog §Button Sizes (Expressive): xs 32 / sm 40 / md 56 / lg 96 / xl 136; every size rests a full pill, `shape="square"` opts into the per-size corner tokens (xs/sm medium, md large, lg/xl extra-large); label typescale steps up. |
| Loading button | Expressive | **APPROXIMATE** | `loading` prop: press-gated, 18pt indeterminate spinner in the variant's state-layer (= content) color — `on-*` for filled/tonal/outlined, `primary` for elevated/text — hidden-icon overlay swap (no width change; without an icon the spinner is the slot), `accessibilityState.busy`. The spinner is the plain `CircularProgress` arc — not the morphing `LoadingIndicator` (now shipped, `loading-indicator.tsx`) the Expressive pattern pairs with buttons. |
| Button press shape morph | Expressive | **APPROXIMATE** | All five sizes: each rests a pill and MORPHS DOWN to its per-size pressed corner while pressed (xs/sm → small, md → medium, lg/xl → large; the pre-rebuild lg/xl-up-to-pill direction was reversed), animated via `springTransition` — a CSS approximation of `fast.spatial` since `AnimatedValue` cannot bind radius — not an instant class swap. |
| ButtonGroup | Expressive | **APPROXIMATE** | `button-group.tsx` — `ConnectedButtonGroup`, the connected ACTIONS group (deliberately distinct from SegmentedButton's selection semantics): separate rounded segments on the connected token sets (2dp between-space, per-corner silhouette radii — inner corners small → extra-small pressed → full selected; the pre-rebuild 1px `md-outline` joined pill is retired with the token data), sm/md sizes, disabled segments at 38%. Custom item: `ButtonGroupOption.content` renders a caller element as a segment's whole content (androidx `ButtonGroupScope.customItem` adapted to the data-driven API; the hub's mixed common layouts) with the connected geometry — press host, silhouette, selection fill, expand weight — kept managed. Vertical group: `orientation: "vertical"` stacks the segments on the same tokens (androidx kdoc `VerticalButtonGroupSample` + the hub's stacked-groups guidance; silhouette/hitSlop/expand axes transposed — expand shares a caller-provided definite height, resting shares = height/count). `expandOnPress` grows the pressed segment by the spec's 15% width multiplier (androidx `ExpandedRatio` 0.15), funded proportionally by the neighbors, over one native layout spring (`LayoutAnimation`, 0.9 damping / 250 ms — the `SPRING_FAST_SPATIAL` projection read from the token data; the legacy 1.5/0.75 ratios are retired, recorded `legacyGrow, notApplied`). Deltas: flex-weight redistribution instead of measured-width `ButtonGroupScope.animateWidth`; the `overflowIndicator` menu slot is not implemented (SplitButton covers the action+menu need); the vertical sample body is outside the pinned androidx snapshot, so its exact composition is approximated by the axis transpose. |
| SplitButton | Expressive | **APPROXIMATE** | `split-button.tsx` — leading action + trailing menu toggle (fixed `accessibilityLabel` "More options" + `accessibilityState.expanded`) whose chevron rotates 180° (`SPRING_FAST_SPATIAL`); filled/tonal/outlined, sm/md. The attached `Menu`/`MenuItem` is built in (Compose leaves popup wiring to the caller); selecting closes and reports `onChange(id)`. Delta: one JOINED pill with a hairline divider instead of Compose's two buttons spaced by `SplitButtonDefaults.Spacing`. Icon-only leading action: optional `label` + `actionAccessibilityLabel` (hub anatomy "Icon"; androidx centered content at `LeadingButtonMinWidth` 48dp, closed 2026-10-30). |
| FAB (primary/secondary/tertiary/surface) | Stable | **COMPLETE** | `fab.tsx` — all 4 color variants. |
| FAB sizes (small/medium/large) + Extended FAB | Stable | **COMPLETE** | `size: "small"\|"medium"\|"large"\|"extended"`; extended = the size's labeled form (56dp — 96dp for large). The extended icon is OPTIONAL (hub guidelines: "Unlike standard FABs, extended FABs don't require an icon" — a text-only form hugs the 16/16 paddings, no icon-label gap). `expanded` (androidx's controlled boolean) animates icon-only ↔ labeled: width/padding ride ONE LayoutAnimation spring (the fastSpatial projection 0.9 damping / 250ms — the floating-toolbar mapping; AnimatedValue cannot bind width) and the label fades via the create/delete opacity phases (androidx private ExtendedFloatingActionButton: width FastSpatial + label alpha FastEffects); collapsed = the tier's icon-only row, `extended` → the 56dp regular row (androidx's baseline pair collapses to `FabBaselineTokens.ContainerWidth`; the expressive per-size minimums are in FabTokens files NOT vendored). |
| FAB Animated (Expressive shape morph) | Expressive | **APPROXIMATE** | `AnimatedFab` (`fab.tsx`) — the hub FABs page's "Animated" example (guidelines §Behaviors/Expanding: "the FAB can expand and adapt to any shape"): the container draws as a Canvas path on the shared 72-vertex grid (`shape.ts` machinery) and springs circle ↔ Cookie9Sided (official constructions, `tokens/material-shapes.json` cookie9Sided) on the default spatial spring per the controlled `shape` prop. Deltas: no elevation shadow and no hover/focus/pressed state layers on the morphing silhouette (nsh Canvas shadows have no offset — CanvasProperties lacks shadowOffset; the View state layers and the ported ink need a rounded frame to blend/clip against), so pressed feedback is the morph + the shared 0.97 squash and Android draws no native ripple; footprint/icon from the medium-tier tokens (the demo's tier). |
| IconButton (5 variants) | Stable | **COMPLETE** | standard/filled/tonal/outlined + component-owned `tinted` (primary-container tint, selected promotes to primary — no hub/androidx token set exists; derived from androidx IconButton.kt's TintedIconButtonSample per `tokens/icon-button.json` variant.tinted.sourceNote). |
| IconButton toggle | Stable | **COMPLETE** | `selected` toggle per catalog (`toggle`/`selected` in md-web). |
| IconButton sizes (xs–xl) + widths (narrow/default/wide) | Expressive | **COMPLETE** | `size` (xs/sm/md/lg/xl — Button's scale names over the hub's token-set keys) and `width` props; per-size heights 32/40/56/96/136, icons 20/24/24/32/40, width = icon + the config's per-side spaces (e.g. small narrow/default/wide = 32/40/52dp); per-size outline widths (1/1/1/2/3), pressed shapes (small/small/medium/large/large) and selected shape inversion (medium/medium/large/extra-large/extra-large); the sub-48dp narrow targets of the two small sizes are lifted by hit-slop on both axes (hub Target sizes rule). |
| SegmentedButton (single + multi) | Stable | **COMPLETE** | `multiple?: boolean`, connected 1px `md-outline` border, selected = `md-secondary-container`. |
| ToggleButton (generic checkable) | Stable | **MISSING** | Compose `ToggleButton` (checked semantics outside icon buttons / segmented). Low priority; IconButton toggle covers most uses. |
| FloatingActionButtonMenu + ToggleFloatingActionButton | Expressive | **APPROXIMATE** | `fab-menu.tsx` — controlled `FabMenu(open, onChange, onAction, items, label?, fabVariant?, disabled?, itemDisabled?)`: the anchor is our `Fab` whose "add" icon rotates 135° into a close affordance (`SPRING_FAST_SPATIAL`); pill rows hang above it, right-aligned (the official `horizontalAlignment = Alignment.End`), entering staggered 40 ms per item (fade `short4` + rise spring). Official (source fetched, see Sources): `FloatingActionButtonMenu(expanded, button, horizontalAlignment = Alignment.End, content)` staggers via a SlowEffects visible-item-count spring + per-item FastSpatial width / FastEffects alpha springs, and `ToggleFloatingActionButton`'s content "switches from an Add to a Close sign at 50% checked progress" — our per-item delay + rotation is a documented approximation. Deltas: caller-owned `open` + data-driven items instead of the scope/content-slot API; pills in `md-surface-container` (official default `containerColor = primaryContainer`); no scrim (official has none) and no outside-tap dismissal — item presses, a FAB press or Escape close. |

### Communication

| Component | Official status | Our status | Notes |
|---|---|---|---|
| Badge | Stable | **COMPLETE** | dot + count pill, `md-error`/`md-on-error`, show-zero option. |
| LinearProgressIndicator | Stable | **COMPLETE** | determinate + indeterminate, `md-primary` on `md-surface-container-highest`. |
| CircularProgressIndicator | Stable | **COMPLETE** | Canvas arc, determinate + indeterminate, stroke/size props, `color`. |
| **LoadingIndicator** | Expressive | **COMPLETE** | `loading-indicator.tsx` — official 7-shape morph set (SoftBurst → Cookie9Sided → Pentagon → Pill → Sunny → Cookie4Sided → Oval, circular; `tokens/material-shapes.json` = verbatim androidx constructions) on the 72-vertex shared grid (`shape.ts` `buildShape`), official pacing (650 ms cadence = ~474 ms ramp + ~176 ms hold, one 0→7 keyframe value) with snapped 90°/morph rotation; `size`/`color` props, `role="progressbar"` + purpose label (hub accessibility page; androidx `progressSemantics`). Optional `progress` prop = the androidx determinate overload: Circle (`RoundedPolygon.Companion.circle` — the graphics.shapes circle factory's CIRCULAR silhouette per the official KDoc; the audit-era decagon reading retired, correction landed across `material-shapes.json` oval + `shape.ts` + this component; +18° no-op) → SoftBurst ONE-morph identity at progress, STATIC geometry (no timeline), −180°·progress counterclockwise, no global spin, `accessibilityValue` 0..100 — on both variants. Residual documented approximations (JSON): spring overshoot rides the morph value as a ≤9.48% next-shape lean (~200 ms); rotation accumulator +630°/cycle via 1 JS tick/4550 ms (plateaus hold exact quarter-turns). geo-m1 evidence: artifacts/geo-m1-* (deterministic per-shape shots vs an independent reference, maxDev ≤ 0.0093 unit-radius). |
| **ContainedLoadingIndicator** | Expressive | **COMPLETE** | Same official morph inside a fixed circle container (3 pt `md-surface-container-highest` track ring, indicator at half the container size); `size`/`color`/`containerColor`/`trackColor` props (defaults `md-primary-container`/`md-surface-container-highest`). Delta: the official `containerShape` parameter is not exposed — circle only. |
| LinearWavyProgressIndicator | Expressive | **APPROXIMATE** | `WavyLinearProgress` (`progress.tsx`): indeterminate-only traveling wave, amplitude breathes via eased envelope. Presence verified in fetched Compose sources; API/defaults modeled on announcement-level material. |
| CircularWavyProgressIndicator | Expressive | **APPROXIMATE** | `CircularWavyProgress` (`progress.tsx`): a sine wave travels around the ring while the amplitude breathes with the eased envelope (same seamless 2.4 s cycle as `WavyLinearProgress`). Presence verified in the fetched Compose sources only — the name appears in the package summary, with no signature or defaults; geometry, pacing and the optional determinate arc (`indeterminate={false}`, frozen wave) are modeled, not fetched. |
| Snackbar (+SnackbarHost) | Stable | **COMPLETE** | `Snackbar` (`snackbar.tsx`) + `SnackbarHost` queue (`snackbar-host.tsx`): controlled queue, one visible (or `maxVisible` stacked, newest at bottom), per-entry auto-dismiss timer, action press → `onAction(id)` then `onDismiss(id)`. Approximations: controlled array + callbacks instead of Compose's `SnackbarHostState`/`showSnackbar` suspend API; no swipe-to-dismiss; a timer is not restarted when an entry's payload changes under its id. Custom content: `children` replaces the default body inside the spec surface (androidx SnackbarHost's `snackbar` slot, closed 2026-10-30). |
| PlainTooltip | Stable | **COMPLETE** | `tooltip.tsx` (token-stack rebuild, md.comp.plain-tooltip): long-press + desktop-hover reveal, 1500ms transient/linger, `md-inverse-surface` extra-small pill (4dp anchor gap), controlled `trigger="controlled"` + `open` (the rich tooltip's mirror; no `onDismiss` — the plain tooltip has no internal hide events to report), opt-in `caret` (16×8 androidx caret, four placements — the hub set has no caret rows; `caretOnLayout` observation channel). |
| RichTooltip | Stable | **COMPLETE** | `rich-tooltip.tsx` (token-stack rebuild, md.comp.rich-tooltip): optional headline (title-sm) + required body (body-medium) + pressable label-large primary action on an `md-surface-container` level2 medium pill (fixed 280pt width, 4dp anchor gap) — the pill takes touches, so the action is PRESSABLE while shown. Persistence (fetched `rememberTooltipState(isPersistent)`): action + no `autoHideMs` = PERSISTENT (action press/Escape dismiss; wrapper taps deliberately ignored); explicit `autoHideMs` honored; no action = the 1500ms transient; the policy is reactive mid-show. Reveal: long-press, transient-only hover, or controlled `open`; Escape hides via a `when:"always"` keymap. Opt-in `caret` (the plain tooltip's 16×8 androidx mechanic; the leading-aligned pill centers the caret on the ANCHOR via the wrapper's onLayout mid). Approximations (JSON): fixed 280pt pill width stands in for intrinsic-up-to-320dp; no flip/clamp (no window-bounds channel); no `TooltipBox`/`TooltipState`/mutator-mutex plumbing; the caret is the rotated-square construction (the union is visual only — the elevation shadow keeps the rectangular outline); vertical slot rhythm approximated with margins. |

### Containment

| Component | Official status | Our status | Notes |
|---|---|---|---|
| Card (elevated/filled/outlined) | Stable | **COMPLETE** | 3 variants per catalog token mapping. |
| Dialog (basic + full-screen) | Stable | **COMPLETE** | Basic: scrim, icon/headline/body/actions ordering, icon name slot, optional divider, form slot, disabled confirming actions (`dialog.tsx`). Full-screen `FullScreenDialog` closed (2026-10-30, `md.comp.full-screen-dialog` applied): full-bleed surface @level0 corner-none (no scrim, no radius), 56dp header — 24dp on-surface close (X) icon (start), optional start-aligned title-large headline, label-large primary text action (end) — optional outline-variant divider, content fills below with the measurements' 24dp top/left/right padding; the close icon and Escape (`when:"always"`) dismiss, no scrim tap. Approximations: androidx ships NO full-screen composable (hub guidance is the authority; platform note in the header); the container-transform entry is approximated with a fade; the header's on-scroll surface/elevation rows, the bug-annotated action-bar rows, the 560dp width cap and the adaptive full-screen↔basic swap are recorded-not-exposed; discard-confirmation on unsaved close is caller composition. |
| ModalBottomSheet | Stable | **PARTIAL→CONFORMANT** | Modal-only, scrim + drag handle + spatial spring; drag-to-dismiss gesture shipped (pan + velocity/distance thresholds, motion.ts `SWIPE_DISMISS_*`); no standard (persistent) sheet. |
| SideSheet (standard/modal) | Spec'd; no dedicated Compose API (drawer pattern covers it) | **COMPLETE** | `side-sheet.tsx`: standard inline dock and modal right-docked sheet (32% scrim, 16dp leading corners, slide-in, scrim/Escape/close dismissal), token-stack width 256 capped at 400, headline/title-large, optional leading icon, real bottom text-button actions with disabled semantics, reactive 24/16dp header start padding. Evidence: `src/side-sheet.test.tsx` 5/5 (incl. same-instance undefined→icon→undefined with measured header x 24→16→24) + `playground/navsheet-catalog.test.tsx`. Deltas: LTR only (nsh has no direction signal); the hub publishes no numeric focus-indicator rows; modal entrance slide is fixed at the mounted width. |
| Divider | Stable | **COMPLETE** | `inset` + `orientation` (vertical = androidx `VerticalDivider` mapping: same two tokens, fixed width, stretch — hub overview "Ability to have vertical dividers", closed 2026-10-30); official also has inset-start/end (single-sided) — cosmetic gap only. |
| **Carousel** (multi-browse / uncontained / hero / multi-aspect / full-screen) | Stable | **APPROXIMATE** | `carousel.tsx`: the AndroidX keyline providers + arrangement search ported branch-for-branch (multi-browse, uncontained, hero left/center, multi-aspect, full-screen), official widths/paddings (16dp leading/trailing, 8dp between items, 28dp corner), snap offsets, pressable items and a Show all page; `fading` is a labelled library extension (the hub has six layouts and none fades) reusing multi-browse keylines + scroll-linked alpha. Deltas: AndroidX lays pages at focal size and masks every frame while nsh cannot animate width or clip per item, so growth happens on the snap between official rest arrangements; the headless engine does not apply `snapToOffsets` (the glide is visual-only); parallax/fade are real native bindings but only their math is headlessly pinned. Evidence: `src/carousel.test.tsx` 34/34 + `playground/carousel-catalog.test.tsx` 6/6. |

### Input

| Component | Official status | Our status | Notes |
|---|---|---|---|
| Checkbox | Stable | **COMPLETE** | tri-state: `checked` accepts `boolean \| "mixed"` — mixed renders a 10×2 dash, announces indeterminate (`accessibilityState.checked = "mixed"`), pressing selects all. Matches Compose `TriStateCheckbox` (was a fast-follow). Expressive rounded strokes closed (2026-10-30): `roundedStrokes` draws the androidx `drawCheck` path (styling-fix fractions) at `CheckboxDefaults.StrokeWidth` 2dp with round cap/join on a component-owned Canvas; the mixed dash follows the stroke as the gravitated round-ended path (the default dash keeps its square JSON row). `outlineStroke` intentionally not exposed — androidx ignores StrokeJoin on the closed round-rect outline, so the token border already is the rounded outline. |
| Chips (assist/filter/input/suggestion) | Stable | **COMPLETE** | all 4 variants, filter check, input trailing delete, plus the general trailing-icon slot (2026-10-30): the hub's `with-trailing-icon` rows render a static 18dp name/element icon riding each set's selected/unselected trailing color row — the filter-with-trailing-icon example is closed; the slot stays non-interactive (the guidelines' compact-window ruling keeps the secondary action on the whole-chip press) and `onDelete` keeps precedence in the one-slot anatomy. Elevated chip sub-variants not differentiated (cosmetic). Corner morphing closed (2026-10-31): the hub is SILENT on morphing (its shape rows are one static 8dp corner, specs.md:115/231/465-547, guidelines.md:153) while androidx 37.2.1 `ChipsTokens` publishes UnselectedShape CornerMedium (12dp) / SelectedShape CornerFull (height/2 = 16dp on the 32dp chip) / PressedShape CornerSmall (8dp) applied through the FilterChip/ElevatedFilterChip/InputChip-only `shapes: ChipShapes` overload and animated by `rememberAnimatedShape` on FastSpatial (Chip.kt:730-734/1005-1009/1298-1302/3312/4208-4282, ChipsTokens.kt:57-102). This port exposes the same opt-in `shapes` prop (`CHIP_SHAPES` = the androidx ladder) with pressed > selected > rest precedence, `pressedShape` defaulting to `selectedShape`, and a pure `chipShape`/`chipCornerRadius` resolver; the hub keeps winning the DEFAULT, so a chip without `shapes` stays 8dp at every state and every earlier demo is unchanged. Deltas: nsh has one transition timing per view, so the morph path carries colors/shadow AND shape on the FastSpatial spring (default path stays fastEffects) with `reduceMotion()` zeroing the duration; the SHAPE transition group also animates the selected outline width (androidx animates the shape only); `"full"` is resolved from the 32dp token height, so a caller overriding height through `style` keeps 16dp; only corner shapes are expressible (arbitrary/cut shapes are out of scope, as they snap in androidx too). Evidence: `src/chip.test.tsx` resolver/default/variant/motion/data pins + real press tests on the fixture and the catalog demo; the in-flight interpolated radius and the held-press 8dp frame are NOT headless-observable (nsh/test reads text spans, no press-down hold) — visual only. |
| Menu (DropdownMenu/Item) | Stable | **APPROXIMATE** | `src/components/menu/index.tsx` — baseline anchored panel + items (leading icon, selected check, divider) plus the Wave-5 forms: `MenuItem.submenu` cascading side panels (24dp chevron indicator from the deprecated cascading-menu-indicator rows; nested chains stay mounted with one open path; press/hover/focus opens, Escape/outside closes the chain; side-positioned with an onLayout-verified left:100% non-overlap), `Menu.scrollable` (entries in a native `Scroll`, height capped by the androidx window budget `windowSize().height − 2×MenuVerticalMargin(48dp)` — the hub publishes no max-height row; no gaps while scrolling per guidelines), and the field forms `ExposedDropdown` (a genuinely read-only native `Input` trigger — `readonly`, so typing/paste are rejected while focus/selection stay live — plus expand-more; press/focus opens), `AutocompleteField` (typing narrows the list by case-insensitive substring; select reports/closes) and `MultiAutocompleteField` (selected values as removable input chips, menu toggles and stays open). Deltas: no Expressive grouped/vertical-menu family (`DropdownMenuGroup`, 44dp rows, gaps, vibrant/standard colorways, corner morph — transcribed not applied), submenu opens right only (no RTL/edge clamping), TextField forwards no arrow/Enter keys so option-list keyboard traversal stays framework focus machinery, and the engine scroll indicator is the platform's (desktop shows it on pointer movement) rather than an always-painted bar. |
| Radio / RadioGroup | Stable | **COMPLETE** | |
| Slider | Stable | **COMPLETE** | continuous + discrete (stops) + range + value indicator + end stops + five sizes (slider.tsx). Expressive gaps closed 2026-10-30: the androidx render slots — `thumb`/`track`, each a function of the live SliderState (androidx SliderState's public surface mapped to data), the default bar exported as `SliderThumb` (SliderDefaults.Thumb) so slots can compose it (the track-icon-at-thumb example); `centered` (androidx CenteredTrack: the fill grows from the center axis, thumb gap on the handle side + 6dp gap-token seam opposite, square active edges, end stops on BOTH ends, single-mode only, inset-icon-free per the guidelines don't); `orientation="vertical"` + `topToBottom` (track-thick full-height column, VerticalThumbSize 44×4 narrowing its height, the hub's zero-at-bottom default — androidx's topToBottom=true default recorded as a delta; vertical+range renders horizontal per the guidelines "avoid range vertically"; the value indicator stays horizontal-only — no vertical placement row). Approximations: a custom thumb keeps the standard 4dp-bar gap geometry (androidx measures thumbWidth for the gap — recorded UNMEASURED); the centered/vertical track topologies are headless-verified behavior-only (View-drawn, per the evidence boundary) with inspection for the visuals; corner shrinking remains not-applied (pre-existing record).  Track icons: the pinned spec's only icon configuration is the first-class `insetIcon` prop (sliders/guidelines.md ~192-218: one icon inset in the active track at sizes m/l/xl; ignored on xs/s, range and centered sliders), while icons at BOTH track ends or on the thumb are CALLER COMPOSITION through the `track`/`thumb` render slots (playground/entries/components/sliders.tsx:151-212 places them outside the Slider) — there is no androidx `trackIcons` API, so the baseline "track icons" gap is closed by the two paths together, not by a multi-icon library feature. |
| Switch | Stable | **COMPLETE** | thumb 16→24→28 with spring, optional on-icon. |
| TextField (filled/outlined) | Stable | **COMPLETE** | floating label, focus/error borders, leading/trailing icons, supporting text. SecureTextField + connected fields closed (2026-10-30): `SecureTextField` rides the Input primitive's engine-side `masked` channel with a single-line contract and a trailing visibility toggle whose a11y label flips "Show password"/"Hide password" (the hub a11y rule); `ConnectedTextFields` joins outlined fields under one shared Canvas outline (per-position corner radii, overlapping seam strokes as the divider, group-coordinated focus/error border state) — the pinned snapshot carries no connected-fields token rows, so it re-resolves the standard outlined rows and records that delta. Deltas: no password IME keyboard type and no per-field cut/copy gating (androidx SecureTextField extras); connected helper text stays outside the group. |
| DatePicker / DatePickerDialog / DatePickerInputDialog / DateRangePicker | Stable | **COMPLETE** | Docked `DatePicker` + modal draft `DatePickerDialog` (`date-picker.tsx`), `DatePickerInputDialog` closed (2026-10-30, `md.comp.date-input.modal` applied): 328×512 card over the 32% scrim with the modal header slots (headline prop as supporting text, live draft as headline-large), androidx DateInputContent's outlined MM/DD/YYYY field (digits-only buffer, display delimiters, strict ./calendar parse, pattern/range/not-allowed error states evaluated at full length, partial buffers keep confirm gated — the androidx partial-OK-commits-a-clear deviation recorded), `DateRangePicker` (`date-range-picker.tsx`, range state machine on the same 6-week grid). Approximations: en-US conventions only; no calendar↔input mode toggle (the input mode is its own one-way component); controlled props instead of `rememberDatePickerState`'s state object; the visible input buffer is authoritative — rejected keystrokes (letters, typed delimiters, a 9th digit) are canonicalized out of the real engine buffer one render after landing (raw-echo + follow-up value resync per the engine's `Prop::Value` rule, androidx revertAllChanges semantics) and confirm re-checks the live buffer's canonicality at press time, so the displayed string and the committable date never disagree (2026-10-30 supervisor re-review closed the earlier sanitizer-boundary delta); range endpoints honor `min`/`max`/`disabledDates` but a completed range may span disabled days; no default start/end header chrome. |
| TimePicker / TimeInput / TimePickerDialog / SwitchableTimePicker / TimeScroll | Stable / Expressive (vibrant, scroll) | **COMPLETE** | The whole family (`time-picker.tsx` + strict local wall-clock math in `time.ts`, mirroring `calendar.ts`), wave 7 closing the dial: **`TimePicker`** — md.comp.time-picker applied: the 256dp `Canvas` clock face (surface-container-highest, faint 60-mark minute rim) carrying the 48dp primary selector handle on its 101dp outer / 69dp inner ring, the 2dp track and the 8dp centre dot, the 12 numbers per ring as real 48×48 pressable views (hub Targets rule; ids `dial-hour-7`, `dial-minute-45`, `dial-hour-19-inner`), hour + minute phases, TAP-to-select quantized to the hour / 5-minute marks and DRAG-to-select to the nearest hour / minute, androidx's automatic hour→minute advance, the 24h inner ring (12–23; the outer ring is hours 0–11 with midnight on the outer 12) split at androidx's 74dp MaxDistance, and the display row's hour/minute time selectors + the 12h vertical 52×80 AM/PM column BESIDE them (androidx `VerticalClockDisplay` — the face itself carries no period marks, and the hub's dial anatomy lists the period selector as a member of the picker, not of the face); **`TimeInput`** — the official text-input mode (hub md.comp.time-input: 96×72 filled fields, display-medium digits, the 24dp display-large separator, the 52×72 tertiary-container period column, digits-only buffers with blur normalization, the legacy ±`minuteStep` steppers); **`SwitchableTimePicker`** — the official keyboard⇄clock IconButton swapping the two modes with the VALUE and the dial PHASE preserved; **`TimeScroll`** — the androidx Expressive `ScrollField` pair (100dp wide, 120dp tall — 136dp uncontained —, 52dp rows — 60dp uncontained, display-large items); **`TimePickerDialog`** — `mode="input"` (default, backward compatible) or `mode="dial"` hosting the clock; **`vibrant`** (androidx Expressive colors + metrics: surface-container card, surface-container-lowest face, primary-label display fields, 100/132×120 fields, 16dp separator, 56×120 period column, corner-large/full) and **`contained={false}`** (the uncontained form: the container rows are DROPPED, not recolored) on every form. The angle mapping is pure exported geometry (`dialBearing`, `dialValueFromPoint`, `dialPoint`, `dialHourFromSector`, `dialLabelSelected`, `timePickerMetrics`) pinned independently of any render, and both gestures ride `panActivation`, so a scroll view around the picker cannot take the drag. Approximations (all in `tokens/time-picker.json` with androidx line citations — the hub is silent on every one of them): the hub's newer 24h PROSE ("even numbers appear in an inner ring, and odd numbers in an outer ring") is NOT androidx's 12+12 layout — this port follows androidx and records the divergence; the 60-mark minute rim is a renderer decision (neither source publishes tick rows); the selected display field opens no inline text field (androidx swaps in a BasicTextField — typing is the input mode here); hour 0 highlights the outer "12" where androidx's own label comparison loses it; no horizontal/landscape layout (the 216×38 period selector and the adaptive breakpoints), no second granularity, no display-mode/layout-type/selection-mode enums, en-US AM/PM only; TimeScroll snaps on release with no native fling inertia, and `VibrantTimePickerDialog` is not a dialog variant (the vibrant styles are per-component; the dialog card keeps tokens/dialog.json). Evidence: `src/time-picker.test.tsx` — 28 tests (pure geometry pins incl. the four bearings and the quadrant round-trips, the applied dial/vibrant/uncontained/scroll data rows, number presses + the hour→minute advance, four real drags, the 12h period column, the mode swap, the scroll wheel, the dial-mode dialog, light + dark span colors, the vibrant resolver rows); visual: `artifacts/catalog/1200-{light,dark}-time-pickers-*.png` (8 CDP captures — dial hour, dial minute after pressing hour 7, switchable dial/input, vibrant, vibrant scroll, uncontained, dark). |

### Navigation

| Component | Official status | Our status | Notes |
|---|---|---|---|
| TopAppBar small/large | Stable | **COMPLETE** | `src/components/top-app-bar/index.tsx` on the token stack (md.comp.app-bar common + small/medium-flexible/large-flexible): small 64 title-large, center-aligned title (hub merged the centered variant into the small configuration; androidx applies it on every size), caller-driven on-scroll surface→surface-container fill + level-2 elevation (8dp threshold) and the `scrollValue` collapse cycle. Wave 6Q closures (2026-10-31): `adaptiveActions` + `actionLabels`/`onActionPress`/`maxVisibleActions` — the androidx AppBarRow overflow on a measured width (trailing actions collapse into the Menu at narrow sizes and return when widened; hub guidelines Resizing); `scrollBehavior: "pinned" \| "enterAlways"` + `scrollOffset` — nsh's scroll channel is `Scroll.onScroll`/`scrollValue`, so the bar takes the caller's scalar offset and derives direction from its deltas (pinned keeps the frame; enterAlways collapses by the scroll delta and re-enters immediately on scroll-up, floored at 0 for small bars / at the 64dp chrome row for flexible bars, per androidx heightOffset + TwoRowsTopAppBar's limit); `secondRow`/`secondRowHeight` — the custom two-row composition (measured row under the 64dp chrome row, the hub's "another bar of controls, like a row of chips"). Deltas: no snap/fling settle (no scroll-velocity channel); centered titles center within the leading↔actions span (androidx centers across the bar width); overflow indicator width and unmeasured action widths are the recorded 48dp projections; AppBarColumn's vertical item overflow stays with the caller (JSON customRows.columnNotExposed). |
| MediumFlexibleTopAppBar / LargeFlexibleTopAppBar | Expressive | **COMPLETE** | Same renderer: `size="medium"` = 112dp (136dp with a subtitle) headline-medium + label-large, `size="large"` = 120dp (152dp with a subtitle) display-small + title-medium — the official flexible heights and with-subtitle rows (hub specs + androidx AppBarMediumFlexibleTokens/AppBarLargeFlexibleTokens v14), exercised by the medium/large-flexible catalog demos with wrapping headlines. Collapse behavior: expanded title row (fit-clamped androidx titleBottomPadding) above the 64dp chrome row; `collapseOnScroll` flips to the small phase past expandedHeight − 64 and re-expands at the top (hub: "remain small until the page is scrolled back to the top"); `scrollBehavior="enterAlways"` yields only the expanded section, the chrome row never leaves. Deltas: the continuous androidx `heightOffset` morph is a phase flip on the legacy AnimatedValue path (the enterAlways offset path is continuous), no fling/snap settle. |
| BottomAppBar / FlexibleBottomAppBar | Stable / Expressive | **MISSING** | No bottom app bar at all (our pages use NavigationBar instead). |
| NavigationBar | Stable | **COMPLETE** | pill indicator, 3–5 destinations. |
| ShortNavigationBar | Expressive | **APPROXIMATE** | `src/components/navigation-bar/index.tsx` — the flexible 64dp bar IS the short bar (hub specs: the flexible nav bar "is shorter and supports horizontal navigation items"; androidx `ShortNavigationBar` passes the same `NavigationBarTokens.ContainerHeight` = 64dp; labels always visible = the `alwaysShowLabel` default, the androidx ShortNavigationBarItem contract). Short-bar axes added 2026-10-30, named after androidx: bar-level `arrangement: "equalWeight"\|"centered"` (ShortNavigationBarArrangement; centered = the item group at 10·(count+3)% of the bar width — 60/70/80/90% at 3/4/5/6 items — rendered as flex spacers, exact ratios) and per-item `iconPosition: "top"\|"start"` (NavigationItemIconPosition; start = the horizontal item set: content-wrapping 40dp pill, 16dp leading/trailing, 4dp icon-label gap, selected label in the active-icon color per androidx `selectedTextColorStartIconPosition`). Deltas: equal item shares inside the centered group (androidx lets one content-wider item exceed the share up to width/count and re-centers); the pill-bounded ripple remains a cell-frame bound (NavigationBar row); the same scaleX/opacity spring pair animates both pill shapes. |
| NavigationRail | Stable | **COMPLETE** | vertical counterpart, 80 wide. |
| WideNavigationRail / ModalWideNavigationRail | Expressive | **COMPLETE** | `src/components/navigation-rail/index.tsx` — `variant="expanded"` (220–360dp; md.comp.nav-rail.item.horizontal rows: 56dp indicator, 16dp leading/trailing, 8dp icon-label gap, label-large) plus `modal` container styling; a dismissible modal overlay (scrim @32%, scrim tap/Escape → `onDismiss` after `Keyboard.dismiss()`, presses inside never dismiss) opened from a menu icon; `responsive` presentation from the M3 window size classes (`windowSize()` read reactively: compact <600 hidden behind the caller’s menu trigger → modal overlay, medium 600–839 collapsed rail, expanded ≥840 expanded rail); `alignment` top/center/bottom (bottom = androidx `Arrangement.Vertical`; the header stays top-aligned per the hub); explicit `orientation` API — horizontal means side-by-side ITEMS in the always-vertical rail (the hub’s “don’t make it horizontal” reconciled with the md.comp.nav-rail.item.horizontal set); `onLayout` measurement hook. Deltas: no slide/expand motion on the modal (the hub nav-rail token sets define no motion rows), no Android predictive-back preview, and compact renders no navigation bar (the hub prefers one; the caller owns the menu trigger). |
| NavigationDrawer (modal/dismissible) | Stable | **APPROXIMATE** | `navigation-drawer.tsx` — `variant: "modal"` (default: 50% `md-scrim` + left-docked `md-surface-container-low` panel, default-spatial spring entrance, scrim-tap/Escape dismiss via a `when:"always"` keymap, `Keyboard.dismiss()` first) and `variant: "dismissible"` (the static always-open half of the official swipe-toggle); `header`/`footer` slots, 56-high pill rows with the navigation-bar/rail selection colors. Deltas: prop-driven `open` — no edge-swipe gesture, no exit animation; `width` 300 (prop) approximates the official 360 dp; item metrics follow Compose defaults, not a fetched page. |
| SearchBar (bar) | Stable | **APPROXIMATE** | persistent 56-high pill bar with clear; the expanded full-screen state ships separately as SearchView (next row). |
| SearchView (expanded docked/full-screen) + TopSearchBar + AppBarWithSearch | Stable / Expressive (I/O 2026) | **APPROXIMATE** | `search-view.tsx`: controlled `open` swaps in a full-width surface — bar row (back-arrow IconButton closes, transparent input with clear / caller `trailing`, `onSubmit` via the input) above a caller-rendered results `Scroll`; Escape closes via a `keymap` binding held only while open (web.md escape semantics). The expanded state is caller-controlled (nothing animates by default) and results are caller-rendered — matching the official pattern where the app supplies results (`ExpandedFullScreenSearchBar`'s trailing `content: ColumnScope.() -> Unit`, fetched page). Approximations: one full-width surface instead of full-screen vs `ExpandedDockedSearchBar`; no collapsed↔expanded morph or `SearchBarState`/scroll-behavior machinery; leading icon fixed to the back arrow (official `InputField` has a `leadingIcon` slot); `TopSearchBar`/`AppBarWithSearch` not covered. |
| Tabs (primary + secondary) | Stable | **APPROXIMATE** | Both shipped as one `variant` in `tabs.tsx`: primary (64-high, icon+label, 3px `md-primary` indicator) and secondary (`variant="secondary"`: 48-high, text-only labels, 2px indicator), shared value/onChange machinery and arrow-key tablist. Custom indicator closed (2026-10-30): `indicator` maps androidx's `indicator` param/`TabIndicatorScope` — a caller element in an absolute row-filling layer, positioned from measured tab positions (`TabPosition` left/width); the default sliding bar and inline fallback stand down while set. Delta within the slot: `tabPositions` is empty until the first layout (headless never lays out), so the caller owns the pre-layout state — androidx always has positions. Remaining deltas: the metrics and keyboard model are this library's M3E mapping (the catalog specifies none); no `ScrollableTabRow` overflow variant. |
| Toolbar → FloatingToolbar / DockedToolbar (H/V) | Expressive | **APPROXIMATE** | `floating-toolbar.tsx` + `docked-toolbar.tsx`, both driven by `src/components/floating-toolbar/tokens.json`. Floating: controlled `expanded`, `direction: "horizontal"\|"vertical"`, selected pill/disabled rows, 64dp corner-full surface-container pill (hub specifications/toolbars/specs.md md.comp.toolbar.floating + standard color set; androidx FloatingToolbar.kt agrees on ContentPadding/ContainerSize, hub wins the level3 vs androidx Level0 elevation TODO). `overflow: "menu"` is the hub default: onLayout measures the main-axis run (`maxSize` in narrow hosts), trailing actions move into a Menu trigger, all actions stay reachable (guidelines.md:173 “If more actions are needed, use an overflow menu”, :326 “put them in an overflow menu in the trailing slot”, :364 reveal again as the window grows). `overflow: "scroll"` is the opt-in androidx toolbar-content technique (FloatingToolbar.kt horizontalScroll :1591 / verticalScroll :1815) used when content exceeds the measured run; the two modes are mutually exclusive, so the hub’s overflow rule wins by default. Docked family (new): 64dp full-width corner-none surface-container bar, 16/16 leading-trailing, 32dp default / 4dp min spacing (specs.md md.comp.toolbar.docked), start/center/end arrangements from real item frames, optional attached FAB whose measured width+8dp slot is reserved by the live overflow capacity (56dp only pre-measurement fallback), trailing overflow menu, exit-always scroll behavior (hides on scroll down, re-enters on scroll up — guidelines.md §Behavior/Scrolling), and the vibrant primary-container/surface-container selected color set (md.comp.toolbar.vibrant). Platform note: Compose ships **no docked/plain Toolbar** — the docked family exists only in the MD3 site spec (Android Views), so those rows are hub-sourced with the FAB 8dp gap and 200ms exit motion recorded as house projections in the JSON; floating scrollBehavior/exit animations remain caller-driven (`expanded`) or the docked `scrollOffset` bridge, not internal nested-scroll detection. |

### Data display

| Component | Official status | Our status | Notes |
|---|---|---|---|
| ListItem (1/2/3-line) | Stable | **APPROXIMATE** | `list.tsx` — 56/72/88 heights (androidx ListItemType derivation), overline slot, leading/trailing icon-name-or-element slots, trailing text, expressive per-state shape ladder (extra-small→medium→large on the fast-spatial projection), secondary-container selected treatment, per-content disabled rows, segmented variant (2dp gaps). Expand group (md.comp.list.expand: corner-large frame, corner-full trailing chip, LayoutAnimation reveal), the long-press pass (`onLongPress`; the selection-mode semantics are the caller's per hub interaction/selection.md) and swipe-to-dismiss (androidx SwipeToDismissBox: 56dp threshold, projection settle, direction gate, engine-reset disabled contract) shipped 2026-10-30. Deltas: supporting stays one-line (multiline path not exposed), avatar/media compose through caller slots (no primitives), focus-indicator sys values unpublished, baseline `dragged` rows not applied. |
| SegmentedListItem (I/O 2026 lists) | Expressive | **APPROXIMATE** | The segmented emphasis ships (`variant: "segmented"`, md.comp.list.segmented.gap 2dp) with the expressive shape ladder, the expand interaction and the expressive selection treatment. Deltas: no avatar/video/image primitives (the refreshed slots compose through caller elements); multiline supporting not exposed. `ListItemGroup` does **not** exist in the reference despite appearing in some announcement material. |

### Theming / motion system

| Component | Official status | Our status | Notes |
|---|---|---|---|
| MaterialExpressiveTheme + MotionScheme | Expressive | **APPROXIMATE** | `motion.ts` ships the expressive spring presets (fast/default/slow × spatial/effects) and emphasized easings as importable constants, documented as approximations of the Compose expressive MotionScheme. Motion transitions closed (2026-10-31): `transition.tsx` adds the shared controllers the Compose scheme exposes — `createPageTransition` (fade-through / shared-axis forward+backward+lateral, cancellation-safe `go()`/`stop()`), `createPresence` (enter/exit with the §338 pairings), `ContainerTransform` (measured-frame source→target morph on the emphasized spatial/effects specs) and the `Skeleton` loader placeholders — with `motion.json` pinning the durations/easings; `shape.ts` already ships `morphPolygonPoints`/`morphKeyframes` for polygon morphs. What's still missing: a theme-level scheme switch (standard vs expressive) — the presets are imported per call site. |
| Shape library | Expressive | **IMPLEMENTED (35/35 renderable; sampling approximate)** | All **35** androidx `MaterialShapes` public constructions are vendored VERBATIM in `tokens/material-shapes.json` (public vals `MaterialShapes.kt:192-329`, internal constructions `:331-713`): `shapes` keeps the 7 LoadingIndicator constructions unchanged (pinned by `loading-indicator.test.tsx`) and `libraryShapes` carries the other 28 in declaration order. `shape.ts` exports `MATERIAL_SHAPES` (all 35 now `status: "verified"`, `MATERIAL_SHAPE_BLOCKERS` empty), `MATERIAL_SHAPE_NAMES`, `buildShape`, `buildShapeCubics`/`buildShapeOutline` (testable geometry), `sampleMorph` and `morphKeyframes`. 28 smoothing-0 constructions keep the byte-pinned tangent-arc expansion (`shape.test.tsx` FNV `399de60b…`); the 7 with `CornerRounding(radius, smoothing != 0)` — Slanted (.811/.057), Fan (.417), Arrow (1.000), Diamond (.524), Gem (.778), Ghostish (.106), SoftBoom (1.000) — now expand with the OFFICIAL androidx.graphics.shapes corner-cubic parametrization (`RoundedCorner.expectedRoundCut`/`expectedCut`, side cut sharing, `computeFlankingCurve`, `Cubic.circularArc`), transcribed from `RoundedPolygon.kt` vendored at `.agents/skills/material-3/references/androidx-graphics-shapes/` (https://raw.githubusercontent.com/androidx/androidx/androidx-main/graphics/graphics-shapes/src/commonMain/kotlin/androidx/graphics/shapes/RoundedPolygon.kt, retrieved 2026-10-30, sha256 `15be176fde87c926d259be8eb22aa80209430fa373fabc510fef33185203f48f`; per-entry `smoothingSource` citations in the JSON). Catalog demo `playground/entries/styles/shape-library.tsx` renders all 35 (7 indicator first, stable `demo-shape-library-<index>` ids 0-27 unchanged; formerly blocked shapes appended as 28-34) and reports “35 of the 35”. Remaining documented approximations: (1) the radius-table representation reads each silhouette as a radial function on the shared 72-ray grid, so concave/high-frequency constructions (Boom's 15 spikes at a 12° period, PixelCircle/PixelTriangle block corners) are sampled as their radial silhouette and can alias — `buildShape(def, vertexCount)` accepts a finer grid per consumer; (2) max-radius-1 normalization about the construction center instead of androidx's bounds-based `.normalized()` (plan §2.4 divergence). Consumers: loading-indicator (geo-m1), catalog shape library; next: wavy progress (geo-m2), button-group press morphs (backlog). |

## Gap ranking — top 5 (HISTORICAL — all five have since shipped)

Scored by **user value × verifiability × nsh feasibility** (View/Text/Canvas/Animated,
no DOM, headless-testable via `nsh/test`). Kept as the record of why each was built;
see the matrix above for each item's current (honest) status.

### 1. ButtonGroup + SplitButton (one implementation cluster) — ✅ shipped (`button-group.tsx`, `split-button.tsx`)

- **Spec (from source):** catalog §Button Group — "Grouping related actions together with
  connected visual treatment". Official composable (fetched page,
  `ButtonGroup.composable`): horizontal sequence; "When a child uses `ButtonGroupScope.animateWidth`
  … this button group can listen to the interactions and **expand the width of the pressed child**
  as well as **compress the neighboring child elements**"; `expandedRatio` caps compression;
  an `overflowIndicator` composable receives a `ButtonGroupMenuState` and hosts the overflow
  menu. `SplitButtonLayout.composable` (fetched): two buttons — leading (primary action) +
  trailing (secondary, e.g. arrow that rotates open), `spacing = SplitButtonDefaults.Spacing`.
- **Why top-ranked:** completes the Actions family we already have 90% of (Button,
  IconButton, Menu all exist and get reused); the press-expand/compress interaction is pure
  `Animated` width work; highly verifiable headlessly (press → widths/selection change).
- **API sketch:**
  ```tsx
  <ButtonGroup overflow={(state) => <MenuItem …/>}>           // optional overflow menu
    <ButtonGroupItem onPress={…} label="Day" />               // uses animateWidth equivalent
    <ButtonGroupItem onPress={…} label="Week" compressable />  // weight(1) equivalent
  </ButtonGroup>
  <SplitButton checked={open()} onCheckedChange={open.set}    // trailing rotates via spring
    label="Play" onPress={play} />
  ```
- **APPROXIMATE boundary in nsh:** width compression needs measured widths (`onLayout`) +
  `Animated` springs instead of Compose's SubcomposeLayout tricks; overflow menu reuses our
  `Menu`; the overflow-indicator-with-FAB morph is simplified (no shared-container morph).

### 2. LoadingIndicator / ContainedLoadingIndicator — ✅ shipped (`loading-indicator.tsx`)

- **Spec (from source):** `LoadingIndicator.composable` (fetched): signature
  `(modifier, color, polygons = LoadingIndicatorDefaults.IndeterminateIndicatorPolygons)`;
  doc text: "This version of the loading indicator **animates and morphs between various
  shapes** as long as the loading indicator is visible." `ContainedLoadingIndicator` adds
  `containerColor`, `indicatorColor`, `containerShape` and contains the morph inside it.
- **Why ranked here:** the single most recognizable Expressive element (the shape-morphing
  spinner); zero interaction complexity — pure Canvas + `Animated`; immediately reusable
  (we already faked it with `CircularProgress` inside the loading button); verifiable
  visually in the showcase motion page.
- **API sketch:**
  ```tsx
  LoadingIndicator({ size?: number, color?: string })            // morphing polygon loop
  LoadingIndicator({ contained?: true })                          // ContainedLoadingIndicator
  ```
  Implementation: precomputed vertex lists for ~5 rounded shapes (circle, 4-gon, …),
  `Animated` timeline cycling shape pairs with `EASING_EMPHASIZED`, drawn on `Canvas`.
- **APPROXIMATE boundary:** the exact default `RoundedPolygon` set and per-shape easing are
  inside `LoadingIndicatorDefaults` and not reproduced in the fetched docs — our polygon set
  and pacing are documented approximations (same policy as `motion.ts` springs).

### 3. NavigationDrawer (modal + standard) — ✅ shipped (`navigation-drawer.tsx`, modal + dismissible variants)

- **Spec (from source):** catalog §Navigation Drawer — modal (scrim) vs standard (persistent)
  types, `opened` state, headline + active list items. Official composables verified in the
  package summary: `ModalNavigationDrawer`, `ModalDrawerSheet`,
  `DismissibleNavigationDrawer`, `DismissibleDrawerSheet`.
- **Why ranked here:** highest user value of the missing pieces — unlocks the third
  adaptive navigation mode (we have NavigationBar + NavigationRail; the drawer completes the
  phone/tablet story and the showcase shell); implementation risk is low because
  scrim + panel + spatial spring are already proven in `bottom-sheet.tsx`/`dialog.tsx`.
- **API sketch:**
  ```tsx
  NavigationDrawer({ open, onDismiss?, mode?: "modal"|"standard",
                     header?: JSX, items: {id,label,icon,active?}[], onChange? })
  ```
  Modal: scrim + slide-in panel + `SPRING_DEFAULT_SPATIAL`. Standard: no scrim, static dock.
- **APPROXIMATE boundary:** no edge-swipe gesture in v1 (prop-driven open/close; scrim tap +
  item press dismiss); gesture support can follow via the touch docs' pan gestures.

### 4. FloatingToolbar (horizontal first, vertical later) — ✅ shipped (`floating-toolbar.tsx`)

- **Spec (from source):** catalog §Toolbar — "Displays frequently used actions relevant to
  current page context. Typically placed below top app bar or in contextual positions."
  Official (fetched page, `HorizontalFloatingToolbar.composable`):
  `HorizontalFloatingToolbar(expanded, modifier, colors, contentPadding, scrollBehavior,
  shape, leadingContent, trailingContent, expandedShadowElevation, collapsedShadowElevation,
  content)` — a pill of actions that **collapses/expands** (shadow levels differ per state),
  can hide on scroll (`FloatingToolbarScrollBehavior`, `FloatingToolbarExitDirection`), and
  can host an attached FAB (`FloatingToolbarHorizontalFabPosition`). Compose has **no**
  docked/plain `Toolbar` — the FloatingToolbar pair is the implementation.
- **Why ranked here:** signature Expressive contextual-action surface; high showcase value;
  the collapsed↔expanded pill is a bounded width/height spring on a `View` row; reuses
  IconButton.
- **API sketch:**
  ```tsx
  FloatingToolbar({ orientation?: "horizontal"|"vertical", expanded: boolean,
                    items: (icon | label)[], fab?: boolean, position?: "bottom-center",
                    autoHideOnScroll?: AnimatedValue /* scroll offset signal */ })
  ```
- **APPROXIMATE boundary:** `scrollBehavior` becomes an opt-in "pass a scroll-offset signal"
  (nsh `Scroll` exposes offset; compose's nested-scroll wiring doesn't map 1:1); FAB↔toolbar
  shared-boundary morph simplified to sequential scale/width springs; exit-direction variants
  limited to fade+slide.

### 5. DatePicker / DatePickerDialog (+ DateRangePicker later) — ✅ shipped, range picker included (`date-picker.tsx`, `date-range-picker.tsx`)

- **Spec (from source):** catalog §Date Picker — docked / modal / range configurations.
  Official: `DatePicker(state)`, `DatePickerDialog`, `rememberDatePickerState`,
  `DateRangePicker` + `DatePickerColors/Defaults/Formatter/State` (all verified in the
  package summary).
- **Why ranked here:** the biggest raw user value in the list (forms, booking flows);
  feasibility is good — a month grid is `View`/`Text` with no gesture primitives, and
  month/year transitions map to our emphasized easings; verifiable headlessly (press a day →
  `onChange`).
- **API sketch:**
  ```tsx
  DatePicker({ value?: string /* ISO */, onChange?(iso: string),
               mode?: "docked"|"modal", range?: boolean,
               headline?: boolean, showModeToggle?: boolean })
  DatePickerDialog({ open, onDismiss, …same props })   // wraps Dialog surface
  ```
- **APPROXIMATE boundary:** v1 ships en-US weekday/first-day conventions (locale packs
  later); no keyboard date-input mode; range selection shipped as the fast-follow `date-range-picker.tsx` (same grid + a documented range state machine).

### Fast-follows (ranked 6–12, condensed)

6. **LinearWavyProgressIndicator** — ✅ done (approximate): `WavyLinearProgress` shipped in
   `progress.tsx` (indeterminate-only traveling wave with eased amplitude envelope).
   **CircularWavyProgressIndicator** — ✅ done (ALIGNED, geo-m2 2026-10-31): `CircularWavyProgress`'
   indeterminate is now the official rotating wavy arc — the flat ring's exact 6 s choreography
   (1080° linear + 4×90°/300 ms emphasized-decelerate steps, sweep 0.1→0.87→0.1), wave riding
   arc length, 72 gated sub-paths on a static node graph (zero JS per frame), globalAlpha
   visibility gate (engine finding: web canvas ignores `lineWidth = 0` — see tokens.md geo
   section); the former closed-loop approximation is retired in place in `tokens/progress.json`.
   Deterministic evidence: artifacts/geo-m2-wavy-* + per-frame angular profiles
   (extent 35°↔318°, rotation proven, FFT ≈10 cyc/turn). OPEN (backlog): verify the LINEAR
   indeterminate's `segmentWidth` trick for the same web hairline exposure (pre-existing).
   Both are presence-only citations otherwise (name in the Compose package summary), see
   the Communication matrix.
7. **TriStateCheckbox (`indeterminate`)** — ✅ done: tri-state shipped in `checkbox.tsx` (`checked: boolean \| "mixed"`, dash mark, select-all on press).
8. **SecondaryTabRow** — ✅ done: `variant="secondary"` in `tabs.tsx` (48-high text-only row, 2px indicator, shared value/onChange machinery).
9. **RichTooltip** — ✅ done: `rich-tooltip.tsx` (headline + pressable action slot; long-press or
   controlled reveal, Escape-to-hide) — plus the 2026-10-30 token-stack rebuild (surface-container
   palette, 1500ms transient, hover reveal/linger) and the opt-in 16×8 androidx caret on BOTH
   tooltips (four placements; the hub set has no caret rows).
10. **FloatingActionButtonMenu + ToggleFloatingActionButton** — ✅ done (approximate):
    `fab-menu.tsx` (staggered pill rows above a reused `Fab`; per-item entrance delay instead of
    the official item-count/width/alpha spring trio; no scrim, per the official).
11. **SnackbarHost** — ✅ done: `snackbar-host.tsx` (controlled queue, per-entry timers; controlled callbacks instead of a `SnackbarHostState` suspend API).
12. **Carousel** (multi-browse first) — ✅ done (approximate): `carousel.tsx` ships the five
    official layouts + full-screen and the Show all page. The continuous scroll-linked item
    size morph is recorded as an approximation (official keyline widths rotate around the
    focal item on the snap; nsh cannot animate width or clip per item).

## Recommended implementation order (first 3 — HISTORICAL; all shipped)

1. **ButtonGroup + SplitButton** — best value-to-effort in the whole matrix: it only needs
   layout + width springs on top of components we already ship (Button, IconButton, Menu),
   it closes the Actions group (the most-used family in real apps), and it is trivially
   headless-testable.
2. **LoadingIndicator** — self-contained Canvas piece, no interaction surface, instant
   showcase impact; it is *the* visual shorthand for "Expressive" and replaces the
   CircularProgress approximation inside the loading button.
3. **NavigationDrawer** — the highest-value structural gap; reuses proven
   scrim/panel/spring patterns (BottomSheet/Dialog), completes the adaptive shell
   (bar ↔ rail ↔ drawer) and unblocks real app layouts in the showcase.

Items deliberately **not** first: DatePicker (✅ shipped since — `date-picker.tsx` +
`date-range-picker.tsx`), SearchView (✅ shipped since — `search-view.tsx`), Carousel
(✅ shipped since — `carousel.tsx`, approximate as recorded above).
