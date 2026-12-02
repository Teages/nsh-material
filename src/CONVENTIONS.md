# MD3E — Material Design 3 Expressive component library for nsh

Coordinator plan + shared contract for all worker agents. Read this file fully before doing anything.

> **Architecture: a token stack.** `Card` (card.tsx) is the reference
> implementation:
>
> 1. **L1 — values**: `src/foundation/theme/tokens/*.ts` (the baseline
>    theme's system design data), `src/foundation/shape-data.ts` (the 35 shape
>    constructions; the motion patterns live in `src/foundation/motion.ts`) and
>    each family's `tokens.ts` (its `md.comp.*` values). A value is written
>    where it is read — a token leaf in `tokens.ts`, a renderer-only length
>    as a named constant in the file that uses it. The source of truth is the
>    pinned Material references (the m3.material.io pages in
>    `.agents/skills/material-design/references/` and the AndroidX source in
>    `.agents/skills/material-implementation/source/androidx-material3/`):
>    each file header lists the paths it follows, and a value is checked
>    against them on demand. Color VALUES live in
>    `src/foundation/theme/tokens/color.ts` (the light+dark baseline scheme,
>    laid out as `lightSys.color` / `darkSys.color` by
>    `src/foundation/theme/baseline.ts`).
> 2. **L2 — resolution**: `src/foundation/token/` is the token core — the
>    provider, the `md.*` read chain and the readers that turn a provided
>    theme's nodes into nsh values (`typeStyleFrom`, `cornerRadiusFrom`,
>    `springConfigFrom`, …); `src/foundation/style.ts` is the style math over
>    those values (`withAlpha`, `blend`, `springTransition`, …). Components
>    never read hex values, token names or the baseline data directly.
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
> Component conventions (where values live, how files cite their references,
> which source wins) are the "Token contract" and "Authoritative references"
> sections below; each component file opens with its reference paths.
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
>   (pressedIndex) was found — an engine ruling closes on the real app
>   (light AND dark), never on harness green alone.
> 3. **The test API reads what the app set, not what a host paints**:
>   `nsh/test` exposes `app.layout` (bounds), `app.accessibility` (role,
>   name and state) and `app.viewStyle` (the last style the app set — an
>   animation reads as its end value), and a real host
>   (`nsh test --target macos|linux|windows|ios|android|web`) adds
>   `app.screenshot()`. So a geometry/state question is an assertion in a
>   suite, and a composited frame or a painted pixel is evidence a human
>   reads in `screenshots/` — never a checked-in probe script.
> 4. **Style keys are whitelisted**: only keys present in nsh-core's
>   `style.rs` whitelist reach the DOM — invented keys (e.g. a
>   `topLeft` corner family) log "unsupported style property" at
>   runtime and are silently dropped (computed 0px on the packaged
>   build). Per-corner radii use `borderTopLeftRadius`/
>   `borderTopRightRadius`/`borderBottomLeftRadius`/
>   `borderBottomRightRadius` (style.rs:1570, applied :2570;
>   split-button.tsx + text-field.tsx precedents). Sweep new style
>   keys against the vendored whitelist before landing.
> 4b. **A style VALUE can fail the same way**: `transitionProperty` holds
>   CSS property names the engine maps to its transition groups (colour,
>   opacity, transform, shadow, shape, clip-path). A layout property is
>   not one of them, and the parser rejects the WHOLE value — the
>   colour/shape half it was bundled with goes dead too (the text-field
>   underline shipped `backgroundColor, height` and the standard
>   button-group `…, width`, so neither animated at all, on any host).
>   A layout size still snaps in a style transition: the text-field
>   underline's `TODO(nsh)` sits there. The button-group's press leaves the
>   list instead and animates its frames through a scoped layout animation
>   (`ViewRef.animateLayout`). Guarded by
>   `no-restricted-syntax` in `eslint.config.mjs`.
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

The paths in this document are relative to the repository root, which is the
module's own root; the playgrounds are `playgrounds/`, the docs site that
embeds them `docs/`, the example app `examples/todo/`.

1. **`src/`** — the library itself: an M3 Expressive component library in TSX for the nsh framework (native, no React, no npm; imports resolve through the nsh toolchain: `import { View, Text, signal } from "nsh"`). The repository root's `nsh.json` exports it as the `nsh-material` nshm: TSX source, no build step.
2. **Playgrounds** — the `playgrounds/` nsh app (no `package.json`; ONE manifest for the whole directory, `playgrounds/nsh.json` with its `nsh.lock` beside it, whose `"entry": "App.tsx"` lists every playground): one directory per catalog entry, `<entry id>/` holding `entry.ts` (the registry entry — metadata, the knob view's knobs, its examples — pure data the docs import), `playground.tsx` (`definePlayground(entry, { knobs, render })`: the component behind its knobs), `App.tsx` (the module that mounts it) and `<entry id>.test.tsx`, plus an optional `page.md` (the entry's docs-page prose). `kit/` is the framework every playground renders through (the bar and its knob panel, the stage, the event strip) and `registry/` only orders the entries (section → group → entry). It consumes the module as a path dependency (`playgrounds/nsh.json` → `playgrounds/nsh.lock`), so it is a consumer of exactly what an app that installs a tag gets; `pnpm play:build` bundles each playground for the docs site to embed.
3. **Example app** — `examples/todo/`: one `App.tsx` beside its `nsh.json` and `nsh.lock`, the smallest complete consumer (a to-do screen). It consumes the module by path, like the playgrounds.
4. **Tests** — the suites driven headlessly via `nsh/test`; they live under `tests/` (mirroring `src/`), never beside the source, the one exception being a playground's own test beside its playground. `tests/` is also the app `nsh test tests` / `nsh check tests` run against: `tests/nsh.json` plus the harness entry `tests/App.tsx` (no test opens it).

Validation commands: `pnpm typecheck` (type check), `pnpm test` (headless tests). **Only the coordinator and explicitly authorized workers run nsh CLI commands** (parallel `nsh` runs corrupt the `.nsh/` build dir).

## Authoritative references (read before writing code)

- nsh docs (vendored): `.agents/skills/nsh-development/source-code/website/docs/` — read `jsx-and-components.md`, `styling.md`, `tailwind.md`, `reactivity.md`, and the doc matching your task (`animation.md`, `canvas.md`, `touch-and-gestures.md`, `forms-and-keyboard.md`, `lists.md`, `testing-and-trace.md`).
- Exact TypeScript surface of nsh exports: `.nsh/types/nsh/*.d.ts` (index.d.ts, base.d.ts, types.d.ts).
- MD3 specs and implementation evidence: two CLI-installed skills from
  `Teages/material-docs` — `.agents/skills/material-design/` (the hub pages:
  components, styles, foundations, `develop/`, and the token tables under
  `tokens/` — `tokens/data/<id>.json` is a page's table as JSON, `tokens/index.json`
  maps ids to pages, and its `SKILL.md` says which page answers what) and
  `.agents/skills/material-implementation/` (`SKILL.md`, `INDEX.md`'s design-page →
  source map, `snapshot.json`'s pinned upstream commit + per-file sha256, and the
  AndroidX source under `source/androidx-material3/` and
  `source/androidx-graphics-shapes/`). These are written for Compose/web — map
  tokens to the nsh classes defined below.

**The hub wins; androidx fills the gaps.** The goal is m3.material.io
behaviour. Where the hub and the vendored androidx source disagree (a role,
an opacity, an elevation row, a toggle rule), follow the hub. Where the hub
publishes nothing at all (a minimum width, a numeric stroke step, a rest row
for a host's action set), take androidx's value and mark it as an exception
where it is used — never invent a number and never average the two.

## Token contract (implemented in `src/foundation/token/`)

**The library owns every token.** A design value exists in exactly one place —
the data under `src/foundation/theme/tokens/` (plus `shape-data.ts`) or a family's `tokens.ts` —
and reaches a component only through the `md.*` token tree or a `spacing()`
number, both of which land in a `style`. Nothing in the visual layer is a
class name, a CSS variable or a hex literal, so a value cannot exist in two
spellings or drift between an app, its fixtures and the library.

- **Appearance is the app's choice**: the library never reads `colorScheme()`.
  A theme is always provided (`MaterialThemeProvider reference system
  components`, which throws when absent) and the app passes `lightSys` or
  `darkSys`, a `*MediumContrastSys` / `*HighContrastSys` layer, or its own
  system layer for the appearance and contrast it wants.
- **`nsh.json` carries identity only** (`name`, `id`, `version`, `build`):
  a manifest describes an app, not its tokens. The manifests are
  `playgrounds/nsh.json`, `examples/todo/nsh.json`, `tests/nsh.json`,
  `tests/fixtures/nsh.json` and the screenshot suite's `screenshots/nsh.json`;
  beyond identity a manifest holds only what locates the app (`entry`,
  `capabilities`, a path dependency on `nsh-material`).
- **`nsh/base`** is used for exactly TWO things:
  1. the host `Input` element (`text-field`, `search-bar`, `search-view`,
     `menu`, `time-picker`). It is a chromeless native control (unbezeled,
     `drawsBackground(false)`, no focus ring) — every color, type row and
     radius it shows is passed in its `style`, so it introduces no visual
     decision of its own;
  2. the native modal layer, `<Dialog>`, wrapped once by
     `foundation/modal-surface.tsx` (web `aria-modal` + `inert` siblings,
     Android dialog window, desktop focus scope, iOS presented view
     controller). The wrapper owns no look: families keep their scrim, card,
     role/name, token values and motion, and pass only placement/`testID`;
     see `.zcode/nsh-capability-matrix.md` for the verified platform behaviour
     (including the iOS `accessibilityViewIsModal` gap).

**Foundation data files** (typed TS modules that carry values and nothing else:
`as const satisfies` tables, no logic, no prose — the values stay declarative
and portable, and the rationale lives in the module header and here):

**Component values** (`src/components/<family>/tokens.ts`): the family's public
`md.comp.*` contract and its defaults, with the token leaves written directly
in the definitions. TypeScript checks the table against the contract, so a
wrong shape fails `nsh check` at the definition, not at a distant consumer.
Renderer-only lengths live as named constants in the renderer or its helper
modules. A file header names the reference paths the values follow; per-value
provenance prose is not repeated in code.

**Comments: the header says what, only an anomaly earns a why.** The file
header is two things — one line saying what the module is, and its
`References:` paths. A component's doc comment says what it renders. A prop's
comment describes the field and its values (default, unit, what `null`
means). If the code already says what it does, it gets no comment; the code is
the specification. The one exception is an anomaly: a point where this
library deliberately does not do what a normal reading of the references would
suggest. An anomaly comment states the original problem — the symptom that
forced the deviation — and, when the cause is upstream (an nsh engine
behaviour, a missing API), the condition under which both the workaround and
the comment go away. Mark upstream debt `TODO(<owner>): <symptom> — remove
when <condition>.` and a house-owned divergence `NOTE: <symptom>.` A "missing"
thing (a row the hub never publishes, a platform behaviour that changes the
shape of the code) is an anomaly too, and lives at the missing location or in
the file header. Decisions that apply to every family — hub vs androidx,
reactivity rules, reduced motion, focus rings — live in this document, never
repeated in a file.

| File | Holds |
|---|---|
| `theme/tokens/color.ts` | the 35 system color roles, light + dark (the baseline M3 scheme, purple seed `#6750a4`) — the ONLY source of color values |
| `theme/tokens/sys.ts` | role inventory, non-color role data, shape corners, elevation, typescale, state opacities, a11y, motion |
| `theme/tokens/spacing.ts` | the 14-row `md.sys.measurement.space*` scale |
| `src/foundation/motion.ts`, `src/foundation/shape-data.ts` | transition patterns, shape geometry |

**Design data is TS, values only.** The token data modules
(`theme/tokens/color.ts`, `spacing.ts`, `sys.ts`, and `shape-data.ts`) hold
numbers and strings the code reads, and nothing else: no prose fields, no
per-row citations, no `$comment`. Their header carries the upstream reference
**paths** (`.agents/skills/material-design/references/…`, or
`.agents/skills/material-implementation/source/…` for the AndroidX source) and
nothing more — when a
value has to be re-aligned, re-read the upstream file and redraw the
conclusion instead of trusting a transcription. A "why" that the references
leave open (an approximation, a divergence, a null that must stay null) is a
comment at the value or at the code that reads it. Two hard rules for those
modules: they `import type` only (no runtime import — the catalog tooling loads
them directly under Node's type stripping), and every table is declared with
`as const satisfies` against its vocabulary from `foundation/token/keys`, so a
missing or extra row is a compile error at the declaration.

**Color roles** (`md.sys.color.<role>`, camelCase — `ROLE_NAMES` in
`token/keys.ts` is the vocabulary the data is checked against): `primary, onPrimary, primaryContainer, onPrimaryContainer,
secondary, onSecondary, secondaryContainer, onSecondaryContainer, tertiary,
onTertiary, tertiaryContainer, onTertiaryContainer, error, onError,
errorContainer, onErrorContainer, surface, onSurface, onSurfaceVariant,
surfaceVariant, surfaceContainerLowest, surfaceContainerLow, surfaceContainer,
surfaceContainerHigh, surfaceContainerHighest, surfaceDim, surfaceBright,
surfaceTint, inverseSurface, inverseOnSurface, inversePrimary, outline,
outlineVariant, scrim`.

**Shape corners** (`md.sys.shape.corner.*`): `none` 0, `extraSmall` 4, `small`
8, `medium` 12, `large` 16, `largeIncreased` 20, `extraLarge` 28,
`extraLargeIncreased` 32, `extraExtraLarge` 48; the pill is
`cornerRadius("full", minSide)` or the stock `rounded-full` class.

**Typescale** (`md.sys.typescale.<role>.<column>`, the canonical node; and
`typeStyleFrom(md, role)` for the aggregate): the five columns are `font`,
`size`, `lineHeight`, `tracking`, `weight`, from `tokens/sys.ts` with its
sources. `displayLarge/Medium/Small` 57/45/36,
`headlineLarge/Medium/Small` 32/28/24, `titleLarge/Medium/Small` 22/16/14,
`bodyLarge/Medium/Small` 16/14/12, `labelLarge/Medium/Small` 14/12/11.
`typeStyleFrom(md, role)` is the nsh-native `TextStyle` aggregate over those
columns (one source, no second copy); `typeStyle(role, set)` is the STATIC
design-data read for code outside a scope. Spread the scoped aggregate:
`style={{ ...typeStyleFrom(md, "labelLarge"), color: md.sys.color.onSurface() }}`.

**Spacing** (`spacing("space200")` / `spacingFrom(md, "space200")`): the 14
official rows, 0..72pt on an 8dp base, named as the hub prints them
(`space100` = `md.sys.measurement.space100`). The scale's values live once in
`tokens/spacing.ts`; `md.sys.measurement.<name>()` is the addressable node
over those rows, so `overrides.sys.measurement.space400 = 20` is a real theme
override. `spacing()` is the static baseline (safe outside a scope);
`spacingFrom(md, name)` reads the node in the component's scope. A length is a
number in a `style`, never a class. These are the SYSTEM tokens: a component
token's own measured geometry (a 40dp button height, a 24dp icon box) keeps
its spec row, and the hub defines no one-to-one map from component geometry to
`space*` — the scale is a read for callers, not a sweep of every fixed size.

**Elevation / state / motion** are addressable nodes over `tokens/sys.ts`
and overridable through `MaterialThemeProvider`'s `overrides.sys.*`:
`md.sys.elevation.level1()` (`{ dp, boxShadow }`),
`md.sys.state.hover.stateLayerOpacity()` (0.08),
`md.sys.motion.spring.fast.spatial()` (the token's damping
FRACTION, 0.6 — `springConfig()` converts it to nsh's damping coefficient),
`md.sys.motion.easing.standard.decelerate()` (the hub's direction rows; the
hub base curve lives in the LOCAL `easing.<set>.base` channel because a node
cannot be both a callable curve and a group — `bezier`/`easingFrom` read it),
`md.sys.motion.duration.short1()`.

**Easing sets are groups of three typed curves.** The hub's base path
(`md.sys.motion.easing.standard`) and its `.decelerate`/`.accelerate` siblings
cannot be one callable-array node without breaking sibling inheritance, so the
set is published as `easing.<set>.{base,decelerate,accelerate}`; `base` is the
LOCAL value channel for the hub's base curve (an adaptation, not a hub token
path). The override type is the same group, so `overrides.sys.motion.easing.
standard.decelerate = […​]` type-checks and leaves the other rows inheriting.
`bezier(md, "<set>")`/`easingFrom(md, "<set>")` read the base channel;
`bezierFrom` is the CSS-string projection, `easingFrom` the native array for
`Animated.timing`/`keyframes`. The hub's emphasized base is not one CSS bezier
(two-segment path): its `base` row is the STANDARD curve as the documented
fallback, not a claim of an exact emphasized bezier.

**Motion has ONE source and one scope path.** `tokens/sys.ts`
§`motion.spring` carries the pinned androidx tables (ExpressiveMotionTokens.kt
is the GM3 default; StandardMotionTokens.kt is the `.standard` branch), and
`foundation/motion.ts` DERIVES its `SPRING_*` presets from it. Components do
not spread those static presets: they bind `const md = useMaterialTheme()` in
the body and call `springPresetFrom(md, "fastSpatial")` (or
`springConfigFrom` / `springFrom`) at the animation setup / event handler, so
an override of `sys.motion.spring.<speed>.<kind>` reaches the actual spring.
`createSpringFade(token, md)` takes the same scope and resolves the spring
inside `fadeIn`/`fadeOut` (not in the component body), so an overlay that
mounted before the override still fades on the new row; its settle time on the
manual clock is the test. A JSX style that spreads
`springTransition(springFrom(md, …), bezierFrom(md, "standard"))` is likewise re-evaluated by the JSX
expression — never hoist it to a body const. The static `SPRING_*` presets
are the baseline for code outside the tree; components never import them.

**Reduced motion is a policy, not a per-component choice.** Animation sites
use `springTo` / `timingTo` (they land at the target at once when
`reduceMotion()` is on), guard `LayoutAnimation` with
`layoutAnimationAllowed()`, and spread `noTransitionWhenReduced()` after any
SPATIAL/shape style transition (border radius, width/height, transform).
Opacity/color fades keep playing (the spec's reduced-motion substitute), and
essential indicators (indeterminate progress, loading loops) keep running.
`createMotion` already lands itself through nsh. See the header of
`foundation/motion.ts` for the full policy.

**Components read the provided theme, never the baseline data.**
`theme/static.ts` (`cornerRadius`, `typeStyle`, `elevationStyle`,
`STATE_LAYER_OPACITY`, `bezier`, `duration`, `spring`, `springConfig`,
`spacing`) and motion's static presets (`SPRING_*`, `EASING_*`, `DURATION`,
`ENTER_OVERLAY`, `EXIT_OVERLAY`, `ENTER_TRANSIENT`) answer the SHIPPED
baseline whatever the app provides: they are for data built outside the tree,
docs and tests. A component binds `const md = useMaterialTheme()` in its body
and reads at the point of use through `token/read` (`cornerRadiusFrom`,
`typeStyleFrom`, `springFrom`, `springConfigFrom`, `bezierFrom`, `easingFrom`,
`durationFrom`, `stateLayerOpacityFrom`, `spacingFrom`) and motion's twins
(`springPresetFrom`, `enterOverlayFrom`, `exitOverlayFrom`,
`enterTransientFrom`, `createSpringFade(token, md)`). `springTransition(s,
settle)` takes the theme's settle curve (`bezierFrom(md, 'standard')`) for
critically damped springs. A component never imports the baseline data or a
static motion preset — that is what keeps it following the provided theme.

**Typescale rows are the canonical typography contract.**
`md.sys.typescale.<role>.<field>` (camelCased role, fields `font`, `size`,
`lineHeight`, `tracking`, `weight`) is the spec-shaped node; component-token
defaults reference these columns, so a typography override targets the spec
path. `font` defaults through the reference chain: each row names a ref slot
(`theme/tokens/sys` `SYS_TYPESCALE.<set>.<role>.fontRole`) and reads
`md.ref.typeface.<fontRole>` (see below), so a typeface override reaches every
`typeStyleFrom(md, role)` style a Text spreads; a direct
`sys.typescale.<role>.font` assignment stays more specific and wins.
`typeStyleFrom` is the ONE `TextStyle` aggregate over those columns — there is
no separate `md.sys.type` namespace (removed with the unreleased-package
migration): the columns are the source, the aggregate reads them.

**Reference typeface chain.** `md.ref.typeface.{brand,plain}` are addressable
font-family slots, both `null` by default: neither pinned snapshot publishes a
family name, and androidx `TypefaceTokens.kt` maps both slots to the system
sans-serif (the host's default face). The rows do NOT share one slot:
androidx `TypeScaleTokens` resolves the `Display*`, `Headline*` and
`TitleLarge` rows through `TypefaceTokens.Brand`, and every other role
(`TitleMedium`, `TitleSmall`, `Body*`, `Label*`) through
`TypefaceTokens.Plain`; the emphasized set agrees row by row. The data records
that per-row `fontRole`, so a `brand` override changes only the brand rows
while `plain` changes only the plain rows. Weights stay per-row (`sys.typescale.*.weight`,
androidx's `TypefaceTokens.Weight*`) instead of a second ref weight layer.
This repo's headless `spanStyle` exposes no font family, so the resolving
style (`typeStyleFrom(md, role).fontFamily`) is pinned by the headless suite;
what a host renders is `screenshots/`'s to show — a native AppKit capture
carries the face, its fallback chain and the glyph metrics, for a human to
compare. Native font painting is evidence, not an assertion.

**The focus-indicator rows carry the hub's keyboard focus ring.**
`md.sys.state.focusIndicator.{thickness,outerOffset,innerOffset}` hold the
values every hub set that names them prints — 3dp thick, 2dp outside the
bounds, 3dp inset (a set's `focus.indicator.outline.offset` resolves
`outer-offset` or `inner-offset`). Every ring reads those rows, through a
family's own `focus.indicator.*` rows where it publishes them; no component
keeps a thickness or offset of its own. A `null` row draws no ring — a theme
assigns one to switch the ring off — and the focus state layer stays the cue.
Where the ring paints is the next paragraph's rule.

**The ring is the KEYBOARD cue: `focusVisibleStyle`, never `focusStyle`.**
The hub names it the keyboard focus indicator and starts focus states from Tab
(`foundations/interaction/states/applying-states.md` §Focused › Keyboard focus
indicator), and the engine already reports `focus-visible` for a focus the
keyboard moved — a focus the app moves after a press or a tap
(`ref.focus()` in an open pass, per `focus_shows` in the core) shows `focus:`
alone. So: the focus **state layer** goes on `focusStyle`, the **ring** on
`focusVisibleStyle` (or the `focus-visible:` class), and the resting `style`
paints no ring at all. A ring on `focusStyle` or on the resting style rings
after a mouse click — the menu row, the drawer destination and the FAB's
open-pass focus were exactly that. The rule is guarded by
`no-restricted-syntax` in `eslint.config.mjs`; whether the engine reports
`focus-visible` for a given focus is nsh's contract (`focus_shows` in the
core), not re-probed here.

The one exception is a frame that is not itself a stop (a state-layer
overlay, the web face of a chip or checkbox, a segmented shell): it cannot
carry `focusVisibleStyle`, so it paints from the control's `focused` signal
and says so in a comment. A press never focuses such a control, so the cue
stays the keyboard's.

**Component size rows** follow the hub's LENGTH / SHAPE / TYPOGRAPHY columns:
`md.comp.button.<size>.container.height`, `.container.shape.round`,
`leadingSpace`, `labelText`, `outlined.outline.width`, … . Values are
nsh-native (a length is a pt number, `labelText` is a whole `TextStyle`,
shape rows are resolved `borderRadius` numbers); multi-word segments are
camelCased (`labelText` for the hub's `label-text`, `stateLayer` for
`state-layer`). The mapping rule is mechanical and segment-wise:
`md.comp.<set>.<element>` kebab segment → camelCase segment (`label-text` →
`labelText`, `state-layer` → `stateLayer`, `nav-bar` → `navBar`); set names
keep their hub variant prefix in the namespace key (`filled-card` →
`comp.filledCard`), with nested variant paths where the hub groups them
(`sheet.side`, `sheet.bottom`). This is a TypeScript-interface convention, NOT
a character-level spec id: interop with the official DSP / Theme Builder still
needs a kebab↔camel mapping layer. Card is the second migrated family: the hub prefixes its
variant (`md.comp.filled-card`), so it owns three namespaces
(`comp.filledCard` / `comp.elevatedCard` / `comp.outlinedCard`, see
`CARD_TOKEN_NAMES`), and its container shape / elevation / state-layer and
disabled opacities are the tokens the renderer reads.
`tests/foundation/token-naming.test.tsx` is the progressive guard: a family is
added to its MIGRATED table once its paths and dimension rows are spec-shaped,
and the guard fails if it drifts back (the remaining families are listed there
as the backlog).

**Type roles are read as a whole row.** `typeStyleFrom(md, "<role>")` (the
scope-aware aggregate over `md.sys.typescale.<role>`) or the static
`typeStyle("<role>")` (the design data, outside a scope) gives size, line
height, weight and tracking together; there is no separate
weight/tracking-only table.

**Rule of thumb:** a value that is published as a token goes into the family's
`tokens.ts` (the foundation token module for system data) and reaches callers through the
`md.*` tree; a renderer-only length is a named constant beside its use. Never
duplicated, never in a second spelling, never a hex literal in a renderer.

## Code conventions (mandatory for every component)

- One folder per component family under `src/components/<family>/` (`index.tsx` is the family entry; it re-exports `./tokens` and any split-out modules). Named exports: component + its props type (`Button`, `ButtonProps`).
- Components are plain functions taking a single `props` object. **Never destructure props in the parameter list** (breaks reactivity — see jsx-and-components.md). Read `props.x` where used; defaults as `props.variant ?? "filled"` evaluated in JSX.
- Standard prop names: `variant`, `size`, `disabled`, `selected`, `checked`, `value`, `onPress`, `onChange`, `icon?: JSX.Element` (any element; typically `<Icon name="…"/>`), `testID?: string`, plus `class?: string` and `style?: any` passthrough that the component merges AFTER its own classes (`class={\`own classes ${props.class ?? ""}\`}`) so callers can override.
- Interactive roots: `role="button"` on the pressable `View`; `disabled` gates `onPress`; pressed/hover/focus feedback is the ink ripple or an element-level state style (`hoverStyle`/`focusStyle` + `stateLayerBackground`), never a separate overlay child — follow each component's states in `.agents/skills/material-design/references/components/`.
- Visual values come from `md.*` tokens, the `token/read.ts` readers and the `style.ts` math only. Never hardcode hex outside `src/foundation/theme/tokens/color.ts` and Icon geometry. Text only inside `<Text>`; text styles via `typeStyleFrom(md, role)` (or the static `typeStyle(role)` outside a scope).
- Springs/motion via `createMotion` / `Animated` from `nsh`; shared presets live in `src/foundation/motion.ts` — import from there, never redefine spring constants.
- Icons: only via `src/foundation/icon.tsx` (`<Icon name="…" size={24}/>`), which draws procedural stroke icons on `Canvas` (see its header docs). Never bundle fonts, never fetch network assets.
- Tests use `import { expect, open, test } from "nsh/test"` and drive UI with `app.press("text:…")` / `app.texts()` / `app.waitFor(...)` (see testing-and-trace.md).
- TypeScript strict; no `any` except the `style` passthrough type; no console noise.

## Repo layout

```
src/
  index.ts            the ONE public entry (barrel) — one `export *` per family
  foundation/
    token/            the token core: provider, md.* read chain, vocabulary, readers
    theme/            building themes: the shipped baseline (+ its typed token data), extend, schemes
    *.ts(x)           style math, motion, shape, icon, transitions, ripple, calendar/time
  components/<family>/  one folder per component family (43)
    index.tsx         the family entry (impl, or `export *` of its modules)
    tokens.ts         the family's md.comp.* tree and its values
    data.ts|geometry.ts|…  split-out modules (flat, never `index`)
  foundation/shape-data.ts  the 35 vendored shape constructions (non-theme data)
  color/              the vendored material-color-utilities port

tests/                mirrors src/; no test file lives under src/
  components/<family>/<family>*.test.tsx the family suites
  foundation/<module>.test.tsx           foundation suites
  library-*.test.tsx                     cross-family integration suites
```

- `src/foundation/` — the layer beneath the components, in two independent
  systems plus shared modules:
  - `token/` — the Material token core and the ONLY thing a theme needs to be
    read: `material-theme.tsx` (provider, facade), `token-node.ts`,
    `token-definition.ts`, `component-tokens.ts`, `component-refs.ts`,
    `define-theme.tsx`, `keys.ts` (the vocabulary: role, corner, typescale,
    spacing, motion names) and `read.ts` (readers over a provided theme). It
    imports nothing outside itself — no design data, no `color/`, no other
    foundation module.
  - `theme/` — tools that build themes: `baseline.ts` (`materialRef`,
    `lightSys`, `darkSys` and their medium/high contrast twins, laid out from `theme/tokens/*.ts` and checked
    against `token/keys`), `extend.ts`, `color-scheme.tsx` (the scheme
    generator over `src/color/`) and `static.ts` (the baseline data read
    without a theme — for data built outside the tree, docs and tests).
  - shared: `style.ts` (style math over values), `motion.ts`, `transition.tsx`,
    `shape.ts`, `icon.tsx`, `ripple.tsx`, `calendar.ts`, `time.ts`,
    `modal-transition.ts` (the centred modal card's enter/exit and the scrim's
    spring, with the exit bookkeeping the dialog and the three pickers share) and
    `focus-sentinel.tsx` (the boxless Tab stop a modal's focus trap wraps on —
    initial focus, focus order and close conditions stay with each family).
  `calendar`, `ripple`, `time`, `modal-transition`, `focus-sentinel`,
  `token/token-definition`, `token/token-node`
  and `token/component-refs` are **internal** (mechanism, not API) and
  deliberately not in the barrel.
  `token/component-refs.ts` is the shared reference layer UNDER the component
  token tables (`colorRef`, `elevationRef`, `typescaleRowFrom`,
  `typescaleColumns`): one definition of "a reference to a sys color role /
  elevation row / typescale row", so the families' five typescale COLUMNS and
  the `type` aggregate derived from them cannot drift. A family that pins its
  own narrower role or elevation set keeps that restriction in a one-line local
  wrapper.
- `LOADING_INDICATOR_SHAPES` is the reverse case: the 7-shape cycle is
  *component* data, so it lives in `components/loading-indicator/shapes.ts` and
  the barrel exports it from that family. Foundation never imports a component.
- `src/components/<family>/` — a family is a folder, not a file: its
  `index.tsx` is the public entry and re-exports `./tokens` when it has one,
  so the barrel needs one line per family. Big families split their pure
  parts out flat beside `index.tsx` (`time-picker/geometry.ts`,
  `carousel/keyline.ts`, `progress/animated.ts`, `date-picker/data.ts`) — the
  data views are private, only the previously-public helpers are re-exported.

  **Past ~300 lines in one file, split by LAYER, never by length** —
  `slider/` is the reference (1543 lines in `index.tsx` → 18 files, `index.tsx`
  198 and every module under 300 but the untouched 440-line `tokens.ts`): `types.ts` (props + slot state), `tokens.ts` (values),
  `data.ts` (resolvers over the token tree), `geometry.ts` (pure value math) and
  `layout.ts` (pure placement math), `model.ts` (`createXModel(props, tokens)` —
  the signals and every read over props/tokens, each member a closure, **no
  placement**), `gesture.ts`/`keys.ts` (pointer and keyboard input), and one
  file per rendered layer (`track.tsx`, `segment.tsx`, `stops.tsx`, `handle.tsx`,
  `thumb.tsx`, `thumb-anchor.tsx`, `inset-icon.tsx`, `value-indicator.tsx`,
  `a11y.tsx`). Four rules keep the split safe: one exported component per file;
  `index.tsx` preserves the public surface by re-exporting the moved names (no
  test or barrel edit); the context hooks (`useCompTokens`, `useMaterialTheme`)
  stay in a component body and are passed INTO a factory, never called from one;
  and orientation or any other reactive branch stays inside style expressions, so
  no layer is dispatched by a body-level `if` (components run once, styles
  re-evaluate).

  The split has two failure modes, both caught in review of the first attempt:
  **duplicated math** (a pure function in `geometry`/`layout` plus a re-typed copy
  inside the layer that needed it) and **a read-only model that leaks
  placement** (the model computing one layer's boxes). The rule is mechanical:
  a render layer holds the composition — it calls `./layout`'s pure functions on
  the model's reads; the model holds signals and token/prop reads, and nothing
  that is used by exactly one layer.
- `src/components/toolbar/action-model.ts` — the toolbar family's common action
  model, held jointly by `docked-toolbar/` and `floating-toolbar/` because the hub
  ships one spec (`md.comp.toolbar`): a module of the family, not a component family
  (no `index.tsx`, no tokens, no suite) that both variants import one-way — neither
  imports the other's action types; the Docked-only items stay in `docked-toolbar/item-model.ts`.
- `src/foundation/theme/tokens/*.ts` + `src/components/<family>/tokens.ts` —
  L1 values (the baseline theme's typed token modules; each family's own comp set in its token
  module, referenced by path in the file header). Cross-family reads are
  one-way (`fab-menu` → `fab/tokens.ts`, `search-view` →
  `search-bar/tokens.ts`, `time-picker` → `dialog/tokens.ts`,
  `rich-tooltip` → `tooltip/tokens.ts`), never copies.
  `src/color/` — the vendored material-color-utilities port, imported by the
  theme layer only.
- `src/foundation/token/token-definition.ts` — the one definition format every
  layer is written in (`ref`, `sys`, each family's `comp` defaults): a leaf is
  a literal, a reference or a `derive(...)`, evaluated against the theme being
  read. `extendDefinition` is the merge rule behind `extendRef` / `extendSys`
  / `extendComponents` (`theme/extend.ts`): groups merge field by field,
  anything else replaces whole. Providers never merge; a subtree that changes
  part of a theme reads `useMaterialThemeSource()`, extends, and provides.
- `src/foundation/token/token-node.ts` — the node machinery every `md.*` layer shares
  (internal; its public names are re-exported by `material-theme.tsx`): property
  access extends a path, calling reads it, objects are both groups and values,
  and the path metadata lives under a symbol (`tokenPath(node)`, not `.path`).
  A native `AnimatedNode` is a LEAF, not a group: it is returned by identity,
  never evaluated, aggregated, or exposed as overridable sub-fields (recognised
  by `instanceof AnimatedNode`, the class nsh exports).
- `src/foundation/token/material-theme.tsx` — the token facade: `md.ref` + `md.sys`,
  every token a node (`md.sys.color.primary()` reads, `md.sys.color.primary` is
  the reference); `MaterialThemeProvider` hands down complete `reference` /
  `system` layers plus `components` overrides, and `useMaterialTheme()` throws
  outside every provider.
- `src/foundation/token/component-tokens.ts` — `useCompTokens<Contract>(name,
  defaults)` / `derive`: the ONE component-token API — the plain defaults
  object IS the definition (no wrapper, no registration step). The name is
  REQUIRED and FIRST: it is the `comp.<name>` override address, and there is no
  anonymous form, synthetic namespace or old argument order. A default is a
  literal, a type-locked reference (`(md) => md.sys.color.primary` — returning
  a value where a `TokenNode` is expected is a compile error), or a
  `derive(...)`; the contract type parameter publishes platform value types
  instead of the narrowed literals. The app registers the same defaults under
  the same key (`defineMaterialTheme({ comp: { card: CARD_DEFAULTS } })` —
  registration key = name) to expose and override `md.comp.<name>.*`. Trees are
  cached per (theme source, name, defaults); different defaults under the same name
  share the override address but stay separate definitions. A color contract names
  its consuming nsh slot: `AnimatedColor` (`ViewStyle["backgroundColor"]`) where
  every consumer takes an `AnimatedNode`, `StaticColor` (`borderStartColor`,
  `withAlpha`/`blend`, a ripple, an Icon paint) where it does not — never a
  blanket widening or a cast.
- `src/foundation/token/define-theme.tsx` — `defineMaterialTheme({ comp })`: the app's
  typed theme, where `md.comp.<name>` exists only for the components it
  registers (the registration key must match the name the component passes to
  `useCompTokens`). Registration is a type/override concern: a component always
  renders, registered or not.
- `src/components/card/tokens.ts` — Card's `md.comp.<variant>Card.*`
  definitions, values written at the leaves with the reference paths in the
  header (the family template).
- `tests/library-*.test.tsx` — the cross-family integration suites (picker
  boundaries, snackbar queue timing, overlay stacking, slider gestures);
  per-family suites mirror their components under `tests/components/`.
- `examples/todo/` — the example app (`App.tsx`, `nsh.json`, `nsh.lock`); the
  suite's app is `tests/` (`nsh.json` + `tests/App.tsx` + `tests/tsconfig.json`).
- `playgrounds/` — the playgrounds app: `App.tsx` (the entry
  `playgrounds/nsh.json` names, listing every playground), `kit/` (the
  framework: the bar and its knob panel, the stage, the event strip) and
  `registry/` (the section → group → entry order), plus one self-contained
  `<entry id>/` per catalog entry (`entry.ts`, `playground.tsx`, `App.tsx`, its
  own `<entry id>.test.tsx`, an optional `page.md`, and a `tsconfig.json` that
  lets `nsh check` run on that entry alone). The framework's contract is
  `playgrounds/kit/kit.test.tsx`, the catalog's data invariants are
  `playgrounds/registry/registry.test.tsx`; see `playgrounds/README.md` for the
  playground contract. The library's test fixtures stay in `tests/fixtures/`
  (including the library-wide `library.tsx`); a family's prop combinations
  are driven through its playground instead
  (`tests/components/<family>/<family>-playground.test.tsx`, via
  `tests/playground.ts`; AGENTS.md "Playground vs component").

The barrel file (`src/index.ts`) re-exports every public module — components,
their token trees, the token core's readers (`typeStyleFrom`, …) and the style math (`blend`, …). Color and type values are read through `useMaterialTheme().sys.color` / `.sys.typescale` / `.sys.shape` nodes (the `TextStyle` aggregate is `typeStyleFrom`).
**Every consumer imports the module specifier only**
(`nsh-material`; the playgrounds and the test fixtures were
decoupled in the 2026-10 layout pass, and the root `nsh.json` exports map names
only the specifier, so a deep import is not an export) — except the suites under
`tests/`, which pin internals by relative path. Inside `src/`, modules still import each other
by relative path — that is what makes the internal layout movable.

The layout is a convention (no script enforces it, so review it):

- family folders have an `index.tsx`, and family-named suites live in the
  `tests/` mirror (one or several is the family's call); `src/` holds no test
  file;
- a family has neither a `tokens.json` nor a `token-data.ts` (values live in
  `./tokens.ts`), and `tokens.ts` is re-exported;
- the barrel exports every family and every public foundation module exactly
  once, and no exported name is claimed by two families;
- no consumer deep-imports the library, and the root `nsh.json` keeps the
  module contract (`name` = `nsh-material`, `exports["nsh-material"]` →
  `src/index.ts`, `"nsh": "^0.7"`, and the
  version its release tag carries) — there is no `package.json`, so no npm
  `exports` / `files` / `sideEffects` lists to maintain;
- `foundation/token/` imports nothing outside itself, `foundation/` never
  imports a component or the barrel, the vendored `color/` stays leaf-level,
  and component families may depend on each other one way only (no cycles).

## Report format for every worker

When done, report: files created/changed, public exports with prop summaries, any deviations from this plan, and anything blocked/uncertain (do NOT silently guess against the docs).
