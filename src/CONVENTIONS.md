# MD3E — Material Design 3 Expressive component library for nsh

Coordinator plan + shared contract for all worker agents. Read this file fully before doing anything.

> **2026-10 rebuild architecture (supersedes the class-first rules below where
> they conflict).** The library has been rebuilt on a token-data stack (R1–R12
> closed); `Button` (button.tsx) is the reference implementation:
>
> 1. **L1 — design data**: `src/foundation/tokens/*.json` (sys foundations)
>    + per-family `src/components/<family>/tokens.json` (component
>    comp sets), values transcribed with sources; color VALUES stay
>    in `theme.json` (light+dark cssVars, consumed reactively by `token()`).
>    JSON so the data migrates to Rust without TS semantics.
> 2. **L2 — resolution**: `src/foundation/theme.ts` turns data into structured
>    ViewStyle/TextStyle fragments (`withAlpha`, `blend`,
>    `typeStyle`, `elevationStyle`, `springTransition`, …). Components never
>    read hex values or token names directly.
> 3. **L3 — behavior**: nsh's native press machinery (`role="button"`,
>    `disabled`, StateStyleProps) owns interaction semantics. Pressed
>    feedback is the Material INK RIPPLE on every platform — Android's
>    native `android.ripple`, the ported `./ripple` ink elsewhere; never
>    both. Hover/focus are state layers on the element itself
>    (`hoverStyle`/`focusStyle` + flat blends). **State-layer OVERLAY
>    CHILDREN are banned for interaction states** — they lag
>    LayoutAnimation on native; the element's own state styles always
>    cover its animating frame.
> 4. **L4 — components**: thin renderers over L1–L3. Structured `style`
>    only inside components (no Tailwind classes); callers override via the
>    `style` prop (`class` is layout-only passthrough — `style` beats
>    classes, so visual overrides through classes cannot work).
>
> **Critical nsh reactivity rule**: JSX expressions re-evaluate, component
> bodies run once per mount — every reactive read (`md.sys.*`, signals) must
> live inside a JSX expression or a `computed()` it calls. A token read
> assigned to a top-level const freezes for the component's lifetime.
>
> Provenance and source conflicts: each `tokens.ts` header and the matching
> `tokens.json` `source` blocks.
> Icon slots accept icon NAMES (sized + colored by the component) or
> elements (escape hatch, own color). See button.tsx's header.
>
> **Engine rulings (verified on the packaged build, 2026-10-31):**
>
> 1. **Taffy basis floor**: the layout engine (taffy 0.15 in nsh-core,
>   all targets) floors every flex item's basis at its padding+border
>   sum (`flexbox.rs:1107`), so `flexBasis: 0` weights on a PADDED node
>   are silently defanged — weights only redistribute the leftover
>   pool. Any weight-carrying flex node must be a **padding-free shell**
>   (shell carries `flexBasis: 0` + grow weights; the visual child
>   fills it at `width/height: "100%"` and keeps the padding). Proven
>   by the button-group press-expansion fix: padded weights → ≈3.7%
>   gain; shell weights → 14.8% measured (token +15%), both schemes.
> 2. **A standalone engine harness is a hypothesis, not verification**:
>   the same style tree solved exactly in a bare taffy harness
>   disagreed with the real packaged app until a second call-site bug
>   (pressedIndex) was found — runtime/visual contracts close only on
>   the packaged-build CDP probe (light AND dark), never on harness
>   green alone.
> 3. **Headless layout is unreadable**: `nsh/test` exposes no bounds
>   reads — geometry asserts are resolver/data pins headlessly and
>   CDP-computed-styles probes for real layout. The web platform
>   encodes only View testIDs as `data-testid` (`op_vp`) — probe-read
>   captions must sit on Views.
> 4. **Style keys are whitelisted**: only keys present in nsh-core's
>   `style.rs` whitelist reach the DOM — invented keys (e.g. a
>   `topLeft` corner family) log "unsupported style property" at
>   runtime and are silently dropped (computed 0px on the packaged
>   build). Per-corner radii use `borderTopLeftRadius`/
>   `borderTopRightRadius`/`borderBottomLeftRadius`/
>   `borderBottomRightRadius` (style.rs:1570, applied :2570;
>   split-button.tsx + text-field.tsx precedents). Sweep new style
>   keys against the vendored whitelist before landing.
> 5. **No test-environment-specific behavior in production components**
>   (parent ruling, 2026-10-31): suppressing/diverting animation or
>   layout in a headless-only branch to green tests is FORBIDDEN as a
>   routine fix. If a component fails only under the headless harness,
>   the fast owner supplies minimal engine repro + mount-event
>   evidence; a GENERAL fix (e.g. deferring an enter animation one
>   commit after mount) may be evaluated and first-frame-verified on
>   the real platform; with insufficient evidence the failure STAYS
>   OPEN and is handed off — never patched around.

## What we are building

1. **`src/`** — an M3 Expressive component library in TSX for the nsh framework (native, no React, no npm; imports resolve through the nsh toolchain: `import { View, Text, signal } from "nsh"`).
2. **Playground app** — `playground/App.tsx` (entry; the root `App.tsx` is a stub) with `playground/shell.tsx` + `playground/entries/` renders every component, adaptive (navigation rail on wide windows / bottom navigation bar on phones), follows system light/dark.
3. **Tests** — `App.test.tsx` + component tests driven headlessly via `nsh/test`; they live under `tests/` (mirroring `src/`), never beside the source.

Validation commands: `nsh check` (type check), `nsh test` / `tools/test-par.sh` (headless tests), `pnpm test` (the same suite under Vitest's pool; both test paths run `tools/check-structure.mjs` first). **Only the coordinator and explicitly authorized workers run nsh CLI commands** (parallel `nsh` runs corrupt the `.nsh/` build dir).

## Authoritative references (read before writing code)

- nsh docs (vendored): `.agents/skills/nsh-development/source-code/website/docs/` — read `jsx-and-components.md`, `styling.md`, `tailwind.md` (§Theme tokens), `reactivity.md`, and the doc matching your task (`animation.md`, `canvas.md`, `touch-and-gestures.md`, `forms-and-keyboard.md`, `lists.md`, `testing-and-trace.md`).
- Exact TypeScript surface of nsh exports: `.nsh/types/nsh/*.d.ts` (index.d.ts, base.d.ts, types.d.ts).
- MD3 specs: `.agents/skills/material-3/SKILL.md` + `references/md3-reference-hub/docs/` (components, styles, foundations) and `references/androidx-material3/` for implementation evidence. These are written for Compose/web — map tokens to the nsh classes defined below.

## Theme contract (implemented in `theme.json`, wired in `nsh.json`)

`nsh.json` gets `"theme": "theme.json"` plus a `"tailwind"` object extending the Tailwind theme. Theme file format is shadcn cssVars: `{ "cssVars": { "light": {...}, "dark": {...} } }`. Light values are the baseline M3 scheme (purple seed); dark values are its dark counterpart.

**Color tokens** (used as `bg-md-primary`, `text-md-on-primary/70`, `border-md-outline`, …; they switch light/dark automatically — never write `dark:` for them):

`md-primary, md-on-primary, md-primary-container, md-on-primary-container, md-secondary, md-on-secondary, md-secondary-container, md-on-secondary-container, md-tertiary, md-on-tertiary, md-tertiary-container, md-on-tertiary-container, md-error, md-on-error, md-error-container, md-on-error-container, md-surface, md-on-surface, md-on-surface-variant, md-surface-variant, md-surface-container-lowest, md-surface-container-low, md-surface-container, md-surface-container-high, md-surface-container-highest, md-surface-dim, md-surface-bright, md-surface-tint, md-inverse-surface, md-inverse-on-surface, md-inverse-primary, md-outline, md-outline-variant, md-scrim`

**Shape tokens** (`nsh.json` → `"tailwind": { "radius": { ... } }` → class `rounded-md-*`):
`md-xs` 4, `md-sm` 8, `md-md` 12, `md-lg` 16, `md-lg-inc` 20, `md-xl` 28, `md-xl-inc` 32, `md-xxl` 48, `md-full` 9999.

**Typescale** (`nsh.json` → `"tailwind": { "fontSize": { ... } }` → class `text-md-*`, values `[size, multiple]`; MD3 spec px sizes/line-heights listed below):
`md-display-lg` [57,64], `md-display-md` [45,52], `md-display-sm` [36,44], `md-headline-lg` [32,40], `md-headline-md` [28,36], `md-headline-sm` [24,32], `md-title-lg` [22,28], `md-title-md` [16,24], `md-title-sm` [14,20], `md-body-lg` [16,24], `md-body-md` [14,20], `md-body-sm` [12,16], `md-label-lg` [14,20], `md-label-md` [12,16], `md-label-sm` [11,16]. Weight/tracking are NOT Tailwind classes — apply the role's row from `src/foundation/typography.ts` (`TYPESCALE`, transcribed in `src/foundation/tokens/sys.json`) through `typeStyle` next to the class: `style={typeStyle(TYPESCALE.labelLg)}` (spec keys weight/tracking ≠ engine keys fontWeight/letterSpacing — never spread a raw row). Rows equal to the engine defaults (weight 400 / tracking 0: display-md/sm, headline-*, title-lg) map to `undefined` — no style.

Entries use the `[size, multiple]` form (multiplier = lineHeight ÷ size, 4 decimals) — the `[size, px]` tuple form triggers a web-backend layout bug (rendered height = size × lineHeight); keep this form when adding styles.

Default shadcn tokens (`primary`, `surface`, `radius`, …) stay untouched — `nsh/base` components use them.

## Code conventions (mandatory for every component)

- One folder per component family under `src/components/<family>/` (`index.tsx` is the family entry; it re-exports `./tokens` and any split-out modules). Named exports: component + its props type (`Button`, `ButtonProps`).
- Components are plain functions taking a single `props` object. **Never destructure props in the parameter list** (breaks reactivity — see jsx-and-components.md). Read `props.x` where used; defaults as `props.variant ?? "filled"` evaluated in JSX.
- Standard prop names: `variant`, `size`, `disabled`, `selected`, `checked`, `value`, `onPress`, `onChange`, `icon?: JSX.Element` (any element; typically `<Icon name="…"/>`), `testID?: string`, plus `class?: string` and `style?: any` passthrough that the component merges AFTER its own classes (`class={\`own classes ${props.class ?? ""}\`}`) so callers can override.
- Interactive roots: `role="button"` on the pressable `View`; `disabled` gates `onPress` and applies `disabled:` variant classes; pressed feedback via `active:` classes (state-layer approximation: tint the same token, e.g. `active:bg-md-primary/90`, or `active:opacity-90` on containers) — follow each component's states in `references/md3-reference-hub/docs/components/`.
- All color/shape/text classes come from the md3 tokens above. Never hardcode hex except inside `theme.json` and Icon geometry. Text only inside `<Text>`; MD3 text styles via `text-md-*` classes.
- Springs/motion via `createMotion` / `Animated` from `nsh`; shared presets live in `src/foundation/motion.ts` — import from there, never redefine spring constants.
- Icons: only via `src/foundation/icon.tsx` (`<Icon name="…" size={24}/>`), which draws procedural stroke icons on `Canvas` (see its header docs). Never bundle fonts, never fetch network assets.
- Tests use `import { expect, open, test } from "nsh/test"` and drive UI with `app.press("text:…")` / `app.texts()` / `app.waitFor(...)` (see testing-and-trace.md).
- TypeScript strict; no `any` except the `style` passthrough type; no console noise.

## Repo layout

```
src/
  index.ts            the ONE public entry (barrel) — one `export *` per family
  foundation/         L2/L3: theme resolution, theming, motion, shape, icon
  components/<family>/  one folder per component family (43)
    index.tsx         the family entry (impl, or `export *` of its modules)
    tokens.ts         the family's md.comp.* tree (when it has one)
    data.ts|geometry.ts|…  split-out modules (flat, never `index`)
  foundation/tokens/  L1 foundations (sys, motion, spacing, material-shapes)
  color/              the vendored material-color-utilities port

tests/                mirrors src/; no test file lives under src/
  components/<family>/<family>.test.tsx  the family suite
  foundation/<module>.test.tsx           foundation suites
  library.test.tsx                       cross-family integration suite
```

- `src/foundation/` — the layer beneath the components (L1–L3): `theme.ts`
  (L2 resolution), `theme-resolve.ts`, `theme-scope.ts`, `token-node.ts`,
  `component-tokens.ts`, `material-theme.tsx`, `define-theme.tsx`,
  `color-scheme.tsx`, `motion.ts`,
  `transition.tsx`, `shape.ts`, `typography.ts`, `spacing.ts`, `calendar.ts`,
  `time.ts`, `icon.tsx`, `ripple.tsx`, plus their own colocated suites.
  `calendar`, `ripple`, `theme-scope`, `time` and `typography` are
  **internal** (mechanism, not API) and deliberately not in the barrel —
  `tools/check-structure.mjs` holds that list.
- `LOADING_INDICATOR_SHAPES` is the reverse case: the 7-shape cycle is
  *component* data, so it lives in `components/loading-indicator/shapes.ts` and
  the barrel exports it from that family. Foundation never imports a component.
- `src/components/<family>/` — a family is a folder, not a file: its
  `index.tsx` is the public entry and re-exports `./tokens` when it has one,
  so the barrel needs one line per family. Big families split their pure
  parts out flat beside `index.tsx` (`time-picker/geometry.ts`,
  `carousel/keyline.ts`, `progress/animated.ts`, `date-picker/data.ts`) — the
  data views are private, only the previously-public helpers are re-exported.
- `src/foundation/tokens/*.json` + `src/components/<family>/tokens.json` — L1
  design data (sys foundations; each family's own comp set). Each block carries
  its own `source`, so a block can move without losing its citation. Cross-family reads are one-way (`fab-menu` →
  `fab/tokens.json`, `search-view` → `search-bar/tokens.json`, `time-picker` →
  `dialog/tokens.json`, `rich-tooltip` → `tooltip/tokens.json`), never copies.
  `src/color/` — the vendored material-color-utilities port, imported by the
  theme layer only.
- `src/foundation/theme-scope.ts` — the theme scope chain: scopes assign tokens by their
  **final long path** (`sys.color.primary`, `ref.palette.primary40`,
  `comp.button.filled.container`); resolution takes the nearest assignment and
  otherwise keeps walking, so a leaf override never disturbs its siblings.
- `src/foundation/token-node.ts` — the node machinery every `md.*` layer shares
  (internal; its public names are re-exported by `material-theme.tsx`): property
  access extends a path, calling reads it, objects are both groups and values,
  and the path metadata lives under a symbol (`tokenPath(node)`, not `.path`).
  A native `AnimatedNode` is a LEAF, not a group: it is returned by identity,
  never evaluated, aggregated, or exposed as overridable sub-fields (recognised
  by `instanceof AnimatedNode`, the class nsh exports).
- `src/foundation/material-theme.tsx` — the token facade: `md.ref` + `md.sys`,
  every token a node (`md.sys.color.primary()` reads, `md.sys.color.primary` is
  the reference); a scope's color scheme is a bulk assignment at that scope.
- `src/foundation/component-tokens.ts` — `useCompTokens<Contract>(name,
  defaults)` / `derive`: the ONE component-token API — the plain defaults
  object IS the definition (no wrapper, no registration step). The name is
  REQUIRED and FIRST: it is the `comp.<name>` override address, and there is no
  anonymous form, synthetic namespace or old argument order. A default is a
  literal, a type-locked reference (`(md) => md.sys.color.primary` — returning
  a value where a `TokenNode` is expected is a compile error), or a
  `derive(...)`; the contract type parameter publishes platform value types
  instead of the narrowed literals. The app registers the same defaults under
  the same key (`defineMaterialTheme({ comp: { card: CARD_DEFAULTS } })` —
  registration key = name) to expose and override `md.comp.card.*`. Trees are
  cached per (scope, name, defaults); different defaults under the same name
  share the override address but stay separate definitions. A color contract names
  its consuming nsh slot: `AnimatedColor` (`ViewStyle["backgroundColor"]`) where
  every consumer takes an `AnimatedNode`, `StaticColor` (`borderStartColor`,
  `withAlpha`/`blend`, a ripple, an Icon paint) where it does not — never a
  blanket widening or a cast.
- `src/foundation/define-theme.tsx` — `defineMaterialTheme({ comp })`: the app's
  typed theme, where `md.comp.<name>` exists only for the components it
  registers (the registration key must match the name the component passes to
  `useCompTokens`). Registration is a type/override concern: a component always
  renders, registered or not.
- `src/components/button/tokens.ts` — Button's `md.comp.button.*` definitions, transcribed
  from `tokens/button.json` (which stays the cited design-data source).
- `tests/library.test.tsx` — the cross-family integration suite (picker
  boundaries, snackbar queue timing, overlay stacking, slider gestures);
  per-family suites mirror their components under `tests/components/`.
- `playground/` — the catalog app (`App.tsx` → `shell.tsx`, `registry/`,
  `entries/`, `ui/`) plus the headless test fixtures in `fixtures/*.tsx`
  (including the library-wide `library.tsx`); see `playground/README.md`
  for the catalog contract.

The barrel file (`src/index.ts`) re-exports every public module — components,
their token trees, and the L2 resolution helpers (`blend`, `typeStyle`, …). Color values are read through `useMaterialTheme().sys.color` / `.sys.type` / `.sys.shape` nodes.
**Everything outside `src/` imports from the barrel only** (the playground catalog
and its fixtures were decoupled in the 2026-10 layout pass) — except the suites
under `tests/`, which pin internals by relative path. Inside `src/`, modules
still import each other by relative path — that is what makes the internal
layout movable.

`node tools/check-structure.mjs` (run by `tools/test-par.sh` and by `pnpm test`'s globalSetup before any test)
guards the layout: family folders have an `index.tsx`, family-named suites live
in the `tests/` mirror (one or several is the family's call) and read only their
own `tokens.json`, `src/` holds no test file,
`tokens.ts` is re-exported, the barrel
exports every family and every public foundation module exactly once, no
exported name is claimed by two families, nothing outside `src/` deep-imports
the library, `foundation/` never imports a component or the barrel, the
vendored `color/` stays leaf-level, and component families may depend on each
other one way only (no cycles).

## Component API sketches

- **Button** `variant: "filled"|"tonal"|"outlined"|"text"|"elevated"`, `size: "xs"|"sm"|"md"|"lg"|"xl"` (heights/shapes per catalog §Button Sizes Expressive: xs 32, sm 40, md 56, lg 96, xl 136; lg/xl use `rounded-md-lg`, md/xs/sm `rounded-md-full`), `label?: string`, `children?`, `icon?`, `disabled?`, `onPress?`.
- **FAB** `variant: "primary"|"secondary"|"tertiary"|"surface"`, `size: "small"|"medium"|"large"|"extended"` (extended shows label+icon, rounded-md-lg; others rounded per size), `icon`, `label?`.
- **IconButton** `variant: "standard"|"filled"|"tonal"|"outlined"`, `selected?: boolean`, `icon`, toggleable.
- **SegmentedButton** `options: { id: string; label?: string; icon? }[]`, `value: string[]` (selected ids), `multiple?: boolean`, `onChange?(next: string[])`, `size?: "sm"|"md"`; connected look: 1px `md-outline` border, joined segments with dividers, selected segment `md-secondary-container`.
- **Checkbox** `checked: boolean`, `onChange?(next: boolean)`, `disabled?`; 18×18 box `rounded-md-xs` 2px `md-outline` border; checked = `md-primary` fill + white check icon + springy pop; touch target 40×40.
- **Radio** `checked: boolean`, `onChange?()`, `disabled?`; 20×20 circle, inner dot when checked. **RadioGroup** `options: {id,label}[]`, `value`, `onChange?`.
- **Switch** `checked`, `onChange?`, `disabled?`; track 52×32 (`md-surface-container-highest`/`md-outline` off, `md-primary` on), thumb 16 (off) → 24 (on) → 28 pressed, spring-animated translateX (motion.ts presets), on-state thumb `md-on-primary`, optional check icon in on-thumb.
- **Slider** `value: number`, `min?=0`, `max?=100`, `step?=1`, `onChange?`, `disabled?`; expressive thick track (height 16, `rounded-md-full`, `md-primary` active / `md-secondary-container` inactive) + vertical handle bar (4×44 `md-primary`, `rounded-md-full`) dragged via PanResponder.
- **Card** `variant: "elevated"|"filled"|"outlined"` (catalog: elevated = `md-surface-container-low` + shadow, filled = `md-surface-container-highest`, outlined = `md-surface` + `md-outline` border), `rounded-md-md`, `padding 16`, `onPress?` optional, `children`.
- **Chip** `variant: "assist"|"filter"|"input"|"suggestion"`, `label`, `selected?` (filter: `md-secondary-container` + check), `icon?`, `onDelete?` (input: trailing ✕), `disabled?`, `onPress?`; height 32, `rounded-md-sm` (8), border `md-outline` unless selected.
- **LinearProgress** `value?: number` (undefined = indeterminate loop), height 4 `rounded-md-full`, `md-primary` on `md-surface-container-highest`. **CircularProgress** `value?`, `size?=48`, stroke 4, Canvas arc; indeterminate = rotating arc loop.
- **Badge** `count?: number` (dot when undefined), `showZero?`; 6px dot / 16px pill `md-error` bg `md-on-error` text `md-label-sm`, wrapped around optional child.
- **Divider** `inset?: boolean` — 1px `md-outline-variant`.
- **TextField** `variant: "filled"|"outlined"`, `label?`, `value: string`, `onChange?(next: string)`, `placeholder?`, `leadingIcon?`, `trailingIcon?`, `error?: boolean`, `disabled?`, `supportingText?`; 56px min height; outlined = 4px `md-outline` border → 2px `md-primary` when focused (use `focus-within:` variant); floating label: small label sits on the top border when focused or when value non-empty (track focus with `onFocus`/`onBlur` from nsh/base `Input` — check base.d.ts for exact event names); filled = `md-surface-container-highest` with top-rounded corners.
- **SearchBar** `value`, `onChange?`, `placeholder?`, trailing clear icon when non-empty; height 56, `rounded-md-full`, `md-surface-container-high`.
- **TopAppBar** `title`, `leading?: JSX`, `actions?: JSX[]`, `size?: "small"|"medium"|"large"` (medium/large 2-line expressive headers, `text-md-headline-*`), `md-surface` bg.
- **NavigationBar** (bottom) `items: { id: string; label: string; icon: string }[]`, `value: string`, `onChange?(id)`; item: 64×32 pill indicator `md-secondary-container` when active + `md-on-surface-variant` icon/label → active `md-on-secondary-container`/`md-on-surface`; `md-surface-container` bg.
- **NavigationRail** same items vertically, 80 wide, `md-surface` bg, for `md:` windows.
- **Tabs** `items: { id: string; label: string; icon? }[]`, `value`, `onChange?`; primary tabs, 64 high, active `md-primary` + 3px rounded indicator, inactive `md-on-surface-variant`.
- **ListItem** `headline`, `supporting?`, `leading?: JSX`, `trailing?: JSX`, `onPress?`, 72px (56 with no supporting); **List** groups them.
- **Dialog** `open: boolean`, `onDismiss?()`, `icon?`, `headline`, `children` (body), `confirm?: { label; onPress }`, `dismiss?: { label; onPress }`; scrim `md-scrim/50` absolute inset-0, card `md-surface-container-high` `rounded-md-xl` max-w 360 centered, 24 padding.
- **BottomSheet** `open`, `onDismiss?`, children; scrim + bottom sheet `md-surface-container-low` top corners `rounded-md-xl`, drag-handle bar 32×4.
- **Snackbar** `message`, `actionLabel?`, `onAction?`, `open`, `onDismiss?` (auto after 4s); `md-inverse-surface` bg, `md-inverse-on-surface` text, `rounded-md-xs`, bottom-anchored.
- **Menu** `open`, `onDismiss?`, `children` (MenuItems), `align?: "top"|"bottom"`; parent wraps trigger in `View` with `class="relative"`; menu absolutely positioned `md-surface-container` `rounded-md-xs` shadow, MenuItems: 48px rows `md-on-surface` with optional leading icon.
- **Tooltip** `label`, children; long-press reveals `md-inverse-surface` `rounded-md-xs` `md-inverse-on-surface` `md-body-sm` pill above the child.

## Report format for every worker

When done, report: files created/changed, public exports with prop summaries, any deviations from this plan, and anything blocked/uncertain (do NOT silently guess against the docs).
