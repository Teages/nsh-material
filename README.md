# MD3 Expressive for nsh

A Material Design 3 **Expressive** component library and theme for [nsh](https://github.com/nsh) TSX apps — native, no React, no npm. It is an **nshm** (NSH module) named **`nsh-material`**: this repository is the module, installed from a git tag. It ships:

- **`src/`** — the library, exported as **`nsh-material`** by the root `nsh.json`: 43 component families (buttons, selection, containers, inputs, navigation, lists, overlays), one folder each under `src/components/` with its token tree and tests, plus the shared `src/foundation/` layer (procedural stroke icons, runtime color-scheme generation, MD3 Expressive motion presets). Import everything from the specifier, which resolves to the barrel `src/index.ts`.
- **`src/foundation/theme/tokens/`** — the library's own design data: the baseline M3 color scheme (purple seed, 34 roles × light/dark), the system shape/type/elevation/motion tables and the spacing scale.
- **Playgrounds and the docs site** — one playground per catalog entry under `playgrounds/` (58 entries: Foundations / Styles / Components, the m3.material.io information architecture): each puts the component behind **knobs**, so a person, a test or an agent observes any combination of its props without writing code, plus one **example** per knob worth seeing side by side (the subject once per value). Every state is an address. The docs site (`docs/`, VitePress) embeds them and is the catalog. `playgrounds/nsh.json` consumes the module through `{"nsh-material": {"path": ".."}}` and `playgrounds/nsh.lock`; `playgrounds/README.md` is the contract.
- **An example app** (`examples/todo/`: one `App.tsx` beside its `nsh.json` + `nsh.lock`) — the smallest complete consumer: a to-do screen built from the library, consumed by path like the playgrounds are.

The library owns its tokens: every color, corner, text style and spacing length is design data inside `src/` and is read through the reactive `md.*` token tree, which follows the nearest `MaterialThemeProvider` — the app provides the theme (the shipped `materialRef` + `lightSys`/`darkSys`, or its own layers) and chooses the appearance, and no value can drift between an app, its fixtures and the library.

---

## Install

```sh
nsh add github:Teages/nsh-md3e          # the newest tag
nsh add github:Teages/nsh-md3e@^0.1     # or a version requirement
```

That is the whole install: the module is TSX source that nsh compiles itself
(no build step, no second copy of the API), and it brings its own design data
(`src/foundation/theme/tokens/`), so there is nothing to configure in
`nsh.json` — no `capabilities`, no assets, no Tailwind theme entries. `nsh add`
lists it in the app's `"dependencies"` and pins it in `nsh.lock` (commit that
with the app). Import everything from the specifier:

```tsx
import { Button, Card, Icon, SPRING_FAST_SPATIAL } from 'nsh-material'
```

Requires the nsh CLI 0.8 line; this repository vendors nsh v0.8.0 as the
`nsh-development` skill's submodule. The playgrounds in `playgrounds/` consume
the module the same way — one `nsh.json`'s `{"path": ".."}` plus the committed
`nsh.lock` — so they exercise exactly what an app that installs a tag gets.

### What it brings into your app

* **No runtime dependencies.** `nsh` and `nsh/base` come from the runtime, and
  nothing else is imported.
* **No assets.** Icons are drawn procedurally on `Canvas`, so no fonts or
  images are duplicated into your bundle.
* **No capabilities.** The library never touches the network, the clipboard or
  storage, so your `nsh.json` needs no `capabilities` entry for it.
* **Tree-shakeable.** Nothing in `src/` runs at import time, so an app bundles
  only the components it reaches (a web probe measured ~69 KB of JS for a
  themed Button app, against ~208 KB when the whole library was bundled).

## Quick start

A complete, runnable app: a card with a text field, a switch, and a button that reacts to the state. All components are controlled — they take the value and report the next one through `onChange`.

```tsx
import { mount, signal, Text, View } from 'nsh'
import { Button, Card, Switch, TextField, useMaterialTheme } from 'nsh-material'

function App() {
  const md = useMaterialTheme()
  const name = signal('')
  const subscribed = signal(false)

  return (
    <View
      class="flex-1 justify-center gap-4 p-6 pt-[env(safe-area-inset-top)]"
      style={{
        backgroundColor: md.sys.color.surface()
      }}
    >
      <Card variant="outlined" class="flex-col gap-4">
        <TextField
          label="Name"
          value={name()}
          onChange={next => name.set(next)}
          supportingText={name() === ''
            ? 'Your display name'
            : `Hello, ${name()}!`}
        />
        <View class="flex-row items-center justify-between">
          <Text style={{
            ...md.sys.type.bodyLarge(),
            color: md.sys.color.onSurface()
          }}
          >
            Notifications
          </Text>
          <Switch checked={subscribed()} onChange={next => subscribed.set(next)} />
        </View>
        <Button
          variant="filled"
          size="md"
          fullWidth
          label={subscribed()
            ? `Subscribe as ${name() || '…'}`
            : 'Save'}
          onPress={() => {
            // your action
          }}
        />
      </Card>
    </View>
  )
}

mount(App)
```

Run it with `nsh dev` (see [Commands](#commands)).

---

## Theming

The library is self-contained: values live in `src/foundation/theme/tokens/` (system data, typed TS modules that carry values only) and in each family's `tokens.ts`, and reach your app through the `md.*` token tree, which is reactive to the system appearance and to the nearest provider.

| Data | File | Reached as |
|---|---|---|
| Color roles (34 × light/dark) | `tokens/color.ts` | `md.sys.color.*` |
| Typescale (size/line-height/weight/tracking) | `tokens/sys.ts` | `md.sys.type.*` |
| Shape corners | `tokens/sys.ts` | `md.sys.shape.corner.*` |
| Elevation, motion, state, a11y | `tokens/sys.ts`, `src/foundation/motion.ts` | `elevationStyle()`, `spring()`/`duration()`, `STATE_LAYER_OPACITY`, `hitSlopForTarget()` |
| Spacing scale (14 lengths) | `tokens/spacing.ts` | `spacing("space200")` |
| Component tokens | `src/components/<family>/tokens.ts` | `useCompTokens("button", BUTTON_TOKENS)` / `md.comp.button.*` |

Style with `style` objects built from those nodes — a token is a value, not a class name:

<!-- eslint-skip -->

```tsx
const md = useMaterialTheme()
<View style={{
backgroundColor: md.sys.color.surface(),
borderRadius: md.sys.shape.corner.large()
}}>
  <Text style={{
...md.sys.type.bodyLarge(),
color: md.sys.color.onSurface()
}}>Hello</Text>
</View>
```

### Color roles (34)

`md.sys.color.<role>` — the camelCase role name, in the data's order:

| Group | Roles |
|---|---|
| Primary | `primary`, `onPrimary`, `primaryContainer`, `onPrimaryContainer` |
| Secondary | `secondary`, `onSecondary`, `secondaryContainer`, `onSecondaryContainer` |
| Tertiary | `tertiary`, `onTertiary`, `tertiaryContainer`, `onTertiaryContainer` |
| Error | `error`, `onError`, `errorContainer`, `onErrorContainer` |
| Surface | `surface`, `onSurface`, `onSurfaceVariant`, `surfaceVariant`, `surfaceContainerLowest`, `surfaceContainerLow`, `surfaceContainer`, `surfaceContainerHigh`, `surfaceContainerHighest`, `surfaceDim`, `surfaceBright` |
| Inverse | `inverseSurface`, `inverseOnSurface`, `inversePrimary` |
| Outline, scrim & tint | `outline`, `outlineVariant`, `scrim`, `surfaceTint` |

The shipped values are the **baseline M3 scheme seeded from purple** (`#6750a4`): `materialRef` (the reference layer) plus `lightSys` / `darkSys` (the system layer for each appearance), plus the spec's Medium and High contrast levels as `lightMediumContrastSys` / `lightHighContrastSys` / `darkMediumContrastSys` / `darkHighContrastSys`. A theme is always **provided** — every component reads the nearest `MaterialThemeProvider` and throws outside one — and the app picks the appearance and contrast itself:

<!-- eslint-skip -->

```tsx
<MaterialThemeProvider reference={materialRef} system={colorScheme() === 'dark' ? darkSys : lightSys}>
  <App />
</MaterialThemeProvider>
```

A runtime scheme is also available: `createColorScheme(source, { variant, contrast })` generates the full light/dark role map with the official HCT/CAM16 + tonal-palette algorithm (material-color-utilities, pinned), `sourceColorFromPixels(pixels, { format })` extracts a content color through Celebi quantize + Score ranking, and `schemeTheme(scheme, 'light' | 'dark')` turns a scheme into the provider's `reference` + `system` layers. System-wallpaper ingestion is deferred (nsh exposes no wallpaper API), so the user-generated path is a user-chosen source color; see [Limitations](#limitations).

### The token API (`md.ref` / `md.sys` / `md.comp`)

Components read their colors from a token tree instead of hardcoded roles. Every leaf is an **accessor**, so it can be stored, passed around and read where it reacts (nsh re-evaluates JSX expressions, not component bodies):

<!-- eslint-skip -->

```tsx
const md = useMaterialTheme();
<Text style={{ color: md.sys.color.onSurface() }}>…</Text>
<Text style={{ ...md.sys.type.bodyLarge(), color: md.ref.palette.primary40() }}>…</Text>
```

`md.sys.color.*` reads the nearest provider's `system` layer (`lightSys` / `darkSys` are byte-identical to the sets in `src/foundation/theme/tokens/color.ts`). `md.ref.palette.*` reads its `reference` layer. `md.sys.type.*` / `md.sys.shape.corner.*` come from `src/foundation/theme/tokens/sys.ts`. Every node is callable, groups included: `md.sys.color()` and `md.ref.palette()` return the whole group as one object (the second line above already spreads a group read, `md.sys.type.bodyLarge()`).

**A provider never merges.** It hands down complete layers; to restyle part of an enclosing theme, read its layers and extend them — groups merge field by field, so one leaf changes without restating its siblings:

<!-- eslint-skip -->

```tsx
const parent = useMaterialThemeSource()
<MaterialThemeProvider
  reference={parent.reference()}
  system={extendSys(parent.system(), { color: { primary: '#B00020' } })}
  components={parent.components()}
>
  <Button label="Delete" />
</MaterialThemeProvider>
```

Both layers are definitions in the same format as component defaults (a literal, a reference or a `derive(...)` per leaf), so the baseline typescale `font` column follows `md.ref.typeface.*` and each elevation row's shadow follows `md.sys.color.shadow`.

**Component tokens** are owned by the component (the plain defaults object in `src/components/button/tokens.ts`), and that object IS the definition — there is no provider, schema or wrapper step before a component can read its own tokens: it calls `useCompTokens("button", BUTTON_TOKENS)` and renders with its defaults whether or not any app registers it. The name is required and comes first; it IS the component's `comp.<name>` namespace — the override ADDRESS: an app that wants to restyle the component registers the same defaults under the same name, which adds `md.comp.button.*` to that app's TYPE and lets the theme override those paths:

```tsx
// component side — binds its own defaults to the nearest theme
const tokens = useCompTokens('button', BUTTON_TOKENS)
tokens.filled.container() // the value the Button paints

// app side — the registration key must match the useCompTokens name
const app = defineMaterialTheme({
  comp: { button: BUTTON_TOKENS }
})

function Toolbar() {
  const md = app.useTheme()
  md.comp.button.filled.container() // typed; the value the Button paints
  // md.comp.card                    // type error: not registered
}

<app.Provider
  reference={materialRef}
  system={lightSys}
  components={{
    button: {
      filled: { container: '#B00020' }
    }
  }}
>
  <Toolbar />
</app.Provider>
```

A component renders unregistered: an unregistered name still resolves its defaults (and every `ref`/`sys` reference) in the nearest theme; the app just has no typed `md.comp.<name>` surface. The provider's `components` prop only overrides — a component token without an override reads the component's own default. There is no anonymous form and no old argument order. Trees are cached per (theme, name, defaults object), so a module-level defaults constant is built once per theme and shared by the component and the app, while two DIFFERENT defaults objects under the SAME name share the override address but stay separate definitions.

A token default is a literal (`56`), a **reference** (`(md: BaseTheme) => md.sys.color.primary` — type-locked: returning the value instead of the token node does not compile), or an explicit `derive((md) => …)` for a value composed from several tokens (the disabled rows are `onSurface` at 38%). A component token may only reference `ref`/`sys`, which keeps the graph acyclic.

### Shape corners (`md.sys.shape.corner.*`)

`none` 0, `extraSmall` 4, `small` 8, `medium` 12, `large` 16, `largeIncreased` 20, `extraLarge` 28, `extraLargeIncreased` 32, `extraExtraLarge` 48; the container-relative pill is `cornerRadiusFrom(md, "full", minSide)` (or the stock `rounded-full` class). Components read these nodes from the provided theme, so `extendSys(lightSys, { shape: { corner: { medium: 16 } } })` (or editing `theme/tokens/sys.ts`) re-shapes every component.

### Typescale (`md.sys.type.*`)

Fifteen roles — `displayLarge/Medium/Small`, `headlineLarge/Medium/Small`, `titleLarge/Medium/Small`, `bodyLarge/Medium/Small`, `labelLarge/Medium/Small` — each returning a complete `TextStyle` (size, line height, weight, tracking). Spread it: `style={{ ...md.sys.type.bodyLarge(), color: md.sys.color.onSurface() }}`.

### Spacing scale (`spacing()`)

The official `md.sys.measurement.space*` scale (8dp base) ships as 14 lengths — `space0/25/50/75/100/125/200/300/400/500/600/700/800/900` = 0/2/4/6/8/10/16/24/32/40/48/56/64/72 pt. The name is the system token id minus its prefix (`space100` = `md.sys.measurement.space100`). They are **constants**: `spacing("space200")` returns 16 for a `style` (`padding`, `gap`, `width`, …), and the ordered `SPACING_TOKENS` table carries the same rows with the full system token id.

### Re-seeding the scheme

- **Static tokens:** edit `src/foundation/theme/tokens/color.ts` (update **both the `light` and `dark` sets** so dark mode stays consistent), or leave the baseline and generate a scheme at runtime with `createColorScheme` + `MaterialThemeProvider` — all 34 roles are produced together, so the appearances stay in step.
- **Shape, type, spacing:** edit `src/foundation/theme/tokens/sys.ts` / `spacing.ts`. Components read these tokens, so one edit re-shapes or re-types every component.
- **One value, one place.** A value lives in the foundation token module or in its family's `tokens.ts`, and every other reader goes through the `md.*` tree. The pinned Material references (the `.agents/skills/material-design/references/` pages and the AndroidX source under `.agents/skills/material-implementation/source/androidx-material3/`) are its source; each data module's header lists the reference paths it follows (paths only — re-read the upstream file when aligning, no transcription is duplicated here).

## Components

Grouped as in the barrel (`src/index.ts`). Defaults in parentheses.

### Foundation

| Component | One line | Key props |
|---|---|---|
| `Icon` | Procedural stroke icon drawn on a `Canvas` (no fonts, no assets). | `name: IconName`, `size?: number` (24), `color?: string` (the reactive `md-on-surface` token), `class?`, `testID?` |
| `motion` presets | Spring/easing/duration constants — see [Motion](#motion). | — |

### Buttons

| Component | One line | Key props |
|---|---|---|
| `Button` | The MD3 button in 5 emphasis variants × 5 expressive sizes (xs 32 → xl 136 high; xs/sm/md are pills). | `variant?: "filled"(default) \| "tonal" \| "outlined" \| "text" \| "elevated"`, `size?: "xs" \| "sm" \| "md"(default) \| "lg" \| "xl"`, `label?` or `children?`, `icon?`, `trailingIcon?: JSX.Element`, `loading?` (while loading the icon stays mounted but hidden and an 18pt spinner overlays its slot — a truly in-place swap for any icon size, zero width change; without an icon the button widens to fit the spinner; presses gated, spinner colored per variant), `disabled?`, `fullWidth?`, `onPress?`, `class?`, `style?`, `testID?` |
| `IconButton` | Icon-only button in five sizes (xs 32 → xl 136; `sm` 40 default) and three widths (narrow/default/wide), five emphasis variants; round by default and toggleable via `selected`. | `variant?: "standard"(default) \| "filled" \| "tonal" \| "outlined" \| "tinted"`, `size?: "xs" \| "sm"(default) \| "md" \| "lg" \| "xl"`, `width?: "narrow" \| "default"(default) \| "wide"`, `icon: IconName \| JSX.Element`, `selected?`, `accessibilityLabel?`, `disabled?`, `onPress?`, `class?`, `style?`, `testID?` |
| `Fab` (alias `FAB`) | Floating action button; `label` turns any size into the extended form; press scales with a spring. | `variant?: "primary"(default) \| "secondary" \| "tertiary" \| "surface"`, `size?: "small" \| "medium"(default) \| "large" \| "extended"`, `icon: JSX.Element`, `label?`, `disabled?`, `onPress?` |
| `SegmentedButton` | Connected 2–5 segment group; selected segment fills `md-secondary-container` with a check. | `options: { id, label?, icon?, disabled? }[]`, `value: string[]`, `multiple?`, `onChange?(next: string[])`, `size?: "sm" \| "md"(default)` |
| `ConnectedButtonGroup` | Connected group of related actions (not a selection control); pressing a segment re-fires its action and reports it. With `expandOnPress` a held segment grows to 1.5× its share while neighbors compress. | `options: { id, label?, icon?, disabled? }[]`, `value: string[]`, `multiple?` (default: pick exactly one), `onChange?(next: string[])`, `expandOnPress?` (group stretches to its parent's width), `size?: "sm" \| "md"(default)` (40/56 high), `class?`, `style?`, `testID?` (segments get `<testID>-<id>`) |
| `SplitButton` | Action button joined to a menu toggle; the chevron flips 180° with a spring and the attached `Menu` lists the alternate actions. | `label: string`, `items: { id, label, icon? }[]`, `onAction?`, `onChange?(id: string)`, `variant?: "filled"(default) \| "tonal" \| "outlined"`, `size?: "sm" \| "md"(default)`, `disabled?`, `menuAlign?: "bottom"(default) \| "top"`, `class?`, `style?`, `testID?` |
| `FabMenu` | A FAB that expands into a vertical menu of pill items above it, entering staggered per item; the anchor's "add" icon rotates into a close sign (135° spring). Controlled `open`, no scrim (the official menu has none) — item presses, a FAB press or Escape close it. | `items: { id, label, icon?: IconName }[]`, `open: boolean` (controlled), `onChange?(open: boolean)`, `onAction?(id: string)`, `label?` (extended FAB form), `fabVariant?: "primary"(default) \| "secondary" \| "tertiary" \| "surface"`, `disabled?`, `itemDisabled?(id: string)`, `class?`, `style?`, `testID?` (anchor `<testID>-fab`, column `<testID>-menu`, rows `<testID>-item-<id>`) |

`icon`/`trailingIcon` are caller-provided elements — typically `<Icon name="…" />`. Since an icon draws its own color, give contained variants an explicit `color` matching the variant's `on-*` token.

`ConnectedButtonGroup`'s `expandOnPress` is an approximation of Compose's press-expand: the pressed segment and its neighbors redistribute `flex-grow` while a native `LayoutAnimation` spring animates the frame change — nsh's `Animated` cannot bind width, so widths are never measured as in Compose (and the group must stretch to its parent's width for the effect to show).

### Selection

| Component | One line | Key props |
|---|---|---|
| `Checkbox` | 18×18 box with a springy pop on toggle; 40×40 press target. | `checked?: boolean \| "mixed"` (tri-state — mixed renders a dash, announces indeterminate, pressing selects all), `onChange?(next: boolean)`, `disabled?`, `testID?` |
| `Radio` | 20×20 circle with a primary dot when checked; 40×40 press target. | `checked: boolean`, `onChange?()`, `disabled?` |
| `RadioGroup` | One-select group rendered as 48-pt pressable rows. | `options: { id, label }[]`, `value: string`, `onChange?(id: string)` |
| `Switch` | 52×32 track with a spring-animated thumb (scales up while pressed). | `checked: boolean`, `onChange?(next: boolean)`, `icons?` (check in the on-thumb), `disabled?` |
| `Slider` | Expressive slider in five sizes (xs 16dp track default → xl 96dp), horizontal or vertical, centered, single or range mode, with thumb/track render slots; taps and drags seek. | `value: number`, `value2?` (presence turns on range mode), `min?` (0), `max?` (100), `step?` (1), `onChange?(next)`, `onChangeRange?(next: [number, number])`, `size?: "xs"(default) \| "s" \| "m" \| "l" \| "xl"`, `orientation?: "horizontal"(default) \| "vertical"`, `topToBottom?` (false; vertical zero at bottom), `centered?` (single mode), `labeled?`, `stops?`, `insetIcon?` (standard m/l/xl; single mode), `thumb?: (state) => JSX.Element`, `track?: (state) => JSX.Element`, `disabled?`, `accessibilityLabel?`, `class?`, `style?`, `testID?` |

### Containers

| Component | One line | Key props |
|---|---|---|
| `Card` | Containment surface; with `onPress` it becomes a button with a state layer. | `variant?: "filled"(default) \| "elevated" \| "outlined"`, `onPress?`, `disabled?`, `children?` |
| `Carousel` | The six Material carousel layouts (multi-browse, uncontained, hero, multi-aspect, full-screen, plus the labelled `fading` extension) over a real horizontal `Scroll`; measures itself, resolves the AndroidX keyline widths/snap offsets, renders pressable 28dp-corner items and an optional Show all page. | `items`, `layout`, `alignment?`, `renderItem(item, ctx)` (`ctx.parallax`/`ctx.alpha` are native AnimatedNodes), `onItemPress?`, `onIndexChange?`, `showAll?: { label, onPress }`, `itemHeight?` (180), `preferredItemWidth?`, `itemWidth?`, `itemSpacing?` (8), `minSmallItemWidth?`/`maxSmallItemWidth?`, `fading?`, `accessibilityLabel?`, `itemLabel?`, `class?`, `style?`, `testID?` |
| `Chip` | Compact 32-pt tag: assist / filter (selectable) / input (removable) / suggestion; general leading and trailing slots; filter and input take the opt-in `shapes` corner ladder. | `variant?: "assist"(default) \| "filter" \| "input" \| "suggestion"`, `label: string`, `icon?: IconName \| JSX.Element`, `trailingIcon?: IconName \| JSX.Element`, `selected?`, `shapes?: ChipShapes` (filter/input only — `CHIP_SHAPES` is the AndroidX 12dp→full→pressed 8dp ladder; omit for the static 8dp corner), `onDelete?`, `deleteLabel?` (default `"Remove"`), `onPress?`, `disabled?`, `class?`, `style?`, `testID?` |
| `LinearProgress` | Linear indicator, determinate or indeterminate. | `value?: number` (0..1; omit for the loop), `height?` (4) |
| `CircularProgress` | Ring indicator, determinate or indeterminate. | `value?: number`, `size?` (48), `strokeWidth?` (4) |
| `WavyLinearProgress` | M3 Expressive indeterminate indicator: a wave travels along the track while its amplitude breathes (flattens/swells) with an eased pulse. Documented approximation — the official `LinearWavyProgressIndicator` page was never fetched (presence only). | `height?` (8 — taller than the straight bar's 4 so the wave fits), `amplitude?` (2.5), `wavelength?` (16), `color?` (reactive `md.sys.color.primary`), `trackColor?` (`md.sys.color.surfaceContainerHighest`), `accessibilityLabel?` (default `"Loading"`), `class?`, `style?`, `testID?` |
| `CircularWavyProgress` | M3 Expressive indeterminate ring: a sine wave travels around the track while the amplitude breathes, on the same seamless cycle as the bar. Indeterminate by default (progressbar role + label, no value); `indeterminate={false}` draws a determinate arc with the wave frozen and reports a value (documented approximation — the official page was never fetched). | `size?` (48 — outer diameter), `amplitude?` (2.5), `waves?` (7), `strokeWidth?` (4), `value?` (0..1, determinate only), `color?` (reactive `md.sys.color.primary`), `trackColor?` (`md.sys.color.surfaceContainerHighest`), `accessibilityLabel?` (default `"Loading"`), `class?`, `style?`, `testID?` |
| `LoadingIndicator` | Shape-morphing loading indicator drawn on a `Canvas`: the indeterminate morph loop by default, or the determinate `progress` overload (progressbar role, value 0..100). | `size?` (48), `color?` (reactive `md.sys.color.primary`), `progress?` (0..1; omit for the loop), `accessibilityLabel?` (default `"Loading"`), `class?`, `style?`, `testID?` |
| `ContainedLoadingIndicator` | The morphing shape inside a 48-pt primary-container circle; indeterminate by default or determinate through `progress`; the optional legacy ring is opt-in. | `size?` (48), `color?` (`md.sys.color.onPrimaryContainer`), `containerColor?` (`md.sys.color.primaryContainer`), `trackColor?` (3-pt legacy ring; omitted = no ring), `progress?` (0..1; omit for the loop), `accessibilityLabel?` (default `"Loading"`), `class?`, `style?`, `testID?` |
| `Badge` | 6-pt dot or count pill (caps at "99+"), pinned to a child's top-trailing corner at the hub's measurements (androidx's pin: a badge box 6dp/12dp inside the anchor's trailing edge, its bottom 6dp/14dp below the anchor's top — so the 16dp pill hangs 2dp above it — and a count pill grows outward). `BadgeSlot` pins a caller's badge element in a host's own relative anchor box. | `count?`, `dot?`, `showZero?`, `children?`, `class?`, `style?`, `testID?` |
| `Divider` | 1-point `md-outline-variant` rule, horizontal (default) or vertical. | `orientation?: "horizontal"(default) \| "vertical"`, `inset?: "none"(default) \| "start"(16/0) \| "end"(0/16) \| "both"(16/16)` (horizontal only), `class?`, `style?`, `testID?` |
| `PullToRefresh` | Pull-to-refresh over the native nsh scroll host: the platform spinner or a caller-drawn indicator, the androidx 80dp threshold, controlled `refreshing`, gated repeats and an optional disabled state. | `refreshing: boolean`, `onRefresh?`, `indicator?(pull)`, `threshold?` (80), `disabled?`, plus `Scroll` props (`horizontal`, `scrollable`, `bounces`, `scrollbar`, `contentInset`, `class`, `style`, `testID`) |
| `Scrollbar` / `ScrollArea` | Presentational androidx non-interactive scrollbar (4dp thumb, 24dp min, 0.9 max fraction, 0.7 outline thumb, 400ms delay / 250ms fade) and a `ScrollArea` wrapper that tracks offset/content/viewport and overlays it on a real `Scroll`. | `Scrollbar`: `offset`, `contentSize`, `viewportSize`, `orientation?`, `thickness?`, `thumbMinLength?`, `thumbMaxLengthFraction?`, `mainAxisInset?`, `crossAxisInset?`, `thumbColor?`, `trackColor?`, `opacity?`; `ScrollArea`: `Scroll` props + `showScrollbar?`, `fade?`, `fadeDelay?`, `fadeDuration?`, `thumbColor?`, `trackColor?`, `scrollbarTestID?`, `onScrollbarVisibilityChange?` |
| `SideSheet` | Standard inline dock or modal right-docked sheet over a 32% scrim (16dp leading corners, slide-in, scrim/Escape/close dismissal); headline, optional leading icon, real bottom actions, reactive 24/16dp header start padding. | `variant: "standard" \| "modal"`, `open?` (default true), `onDismiss?`, `headline?`, `leadingIcon?`, `actions?: { label, onPress, disabled? }[]`, `width?` (256, capped 400), `onHeaderLayout?` (measurement hook), `children?`, `testID?` (`-scrim`/`-close`/`-action-N`), `class?`, `style?` |

### Inputs

| Component | One line | Key props |
|---|---|---|
| `TextField` | Single-line field with floating label; outlined or filled; error + supporting text states. | `variant?: "outlined"(default) \| "filled"`, `label?`, `value: string`, `onChange?(next: string)`, `placeholder?`, `leadingIcon?`, `trailingIcon?`, `error?`, `supportingText?`, `disabled?`, `inputRef?: (node: YNode) => void` (call `node.focus()`/`blur()` for programmatic focus), `autoFocus?` |
| `SearchBar` | 56-pt pill query field with leading search icon and a clear button when non-empty. | `value: string`, `onChange?(next: string)`, `placeholder?`, `hint?` (elevated shadow) |
| `SearchView` | Expanded search surface behind a `SearchBar`: when `open`, a full-width bar (back-arrow button closes, transparent query input, clear button or a caller `trailing` element) above a caller-rendered results area in a `Scroll`; Escape and the back arrow close (keyboard dismissed first). Submitting reports `onSubmit(query)` and stays open — the caller decides. | `open: boolean` (controlled), `onOpenChange?(open)`, `query: string`, `onChange?(next: string)`, `placeholder?`, `results?: JSX.Element`, `trailing?: JSX.Element`, `onSubmit?(query)`, `class?`, `style?`, `testID?` |
| `DateRangePicker` | Docked month grid for a start→end range (same strict local-ISO date rules as `DatePicker`): start press → end press completes, earlier restarts, same day clears, complete → fresh start. | `start?`/`end?: string` (ISO), `onChange?(range: { start?, end? })`, `min?`, `max?`, `disabledDates?` (endpoints blocked; ranges may span), `startWeekday?: 0 \| 1`, `class?`, `style?`, `testID?` |
| `DatePicker` | Docked single-date month grid: month label + prev/next header (disabled at the `min`/`max` boundary months), weekday header, fixed 6-week grid (blank non-interactive slots outside the month); out-of-range and `disabledDates` days are inert, and navigating months never touches the selection. Strict local-ISO date rules shared with `DateRangePicker`. | `value?: string` (local ISO `"YYYY-MM-DD"`, `undefined` = none), `onChange?(iso: string \| undefined)` (day presses always produce a date), `min?`/`max?` (clamp navigation too), `disabledDates?`, `startWeekday?: 0 \| 1` (0 = Sunday default, 1 = Monday), `class?`, `style?`, `testID?` |
| `DatePickerDialog` | Modal date picker on the `Dialog` surface (scrim + `md.sys.color.surfaceContainerHigh` card) around a local draft: day presses update the draft only — `value`/`onChange` see nothing until `confirm` commits it (an empty draft commits a clear); the draft re-seeds from `value` on reopen and is re-validated against the current constraints at confirm time; every close path dismisses the keyboard. | `open`, `onDismiss?` (scrim tap), `value?`/`onChange?` (ISO, committed only), `min?`/`max?`, `disabledDates?`, `startWeekday?: 0 \| 1`, `headline?` ("Select date"), `confirm?: { label, onPress }` (runs after the commit — close there), `class?`, `style?`, `testID?` |
| `TimeInput` | Text-input time field (the official input mode; the clock face is `TimePicker`): two outlined hh/mm boxes — digits only, out-of-range input shows the error state, blur clamps + zero-pads; strict local 24h `HH:MM` values; 24h clock or 12h with an AM/PM segment; optional ±`minuteStep` steppers (wrap midnight). | `value?: string` (24h `"HH:MM"`, `undefined` = none), `onChange?(next: string \| undefined)` (valid or clear, never garbage), `variant?: 24(default) \| 12`, `minuteStep?` (1), `steppers?` (true), `disabled?`, `label?`, `accessibilityLabel?`, `error?`, `supportingText?`, `class?`, `style?`, `testID?` |
| `TimePickerDialog` | Modal draft + confirm picker around a `TimeInput` (DatePickerDialog semantics: draft seeded on open, confirm commits, `undefined` draft = clear) with quick-pick chips (Now / 09:00 / 12:00 / 18:00); scrim tap and Escape close, keyboard dismissed on every close path. `mode="dial"` hosts the clock face instead of the input (the default stays the input, so existing call sites are unchanged). | `open`, `onDismiss?`, `value?`, `onChange?`, `variant?: 24 \| 12`, `mode?: "input"(default) \| "dial"`, `minuteStep?`, `headline?` ("Select time"), `confirm?: { label, onPress }`, `class?`, `style?`, `testID?` |
| `TimePicker` | Clock-dial picker (the official dial mode): a 256-pt face carrying the hour numbers on the outer 12-hour ring and the 12–23 inner ring (24h) or one ring plus an AM/PM column (12h), a selection handle and track; numbers are real 48×48 targets — tap selects (hours, or 5-minute marks) and drag selects the nearest hour/minute, with androidx's automatic hour→minute advance. The display row with the hour/minute selectors sits above the face. | `value?: string` (24h `"HH:MM"`), `onChange?(next)`, `variant?: 24(default) \| 12`, `phase?: "hour" \| "minute"` (controlled) + `onPhaseChange?`, `autoSwitchToMinute?` (true), `disabled?`, `vibrant?`, `contained?` (true; `false` = uncontained), `label?`, `supportingText?`, `accessibilityLabel?`, `class?`, `style?`, `testID?` |
| `SwitchableTimePicker` | One picker with the official keyboard⇄clock IconButton toggle: the dial and the input swap in place while the value and the dial phase are preserved. | `value?`, `onChange?(next \| undefined)`, `mode?: "dial" \| "input"` (controlled) + `onModeChange?`, plus `TimePicker`'s `variant`/`autoSwitchToMinute`/`disabled`/`vibrant`/`contained`/`label`, `class?`, `style?`, `testID?` |
| `TimeScroll` | The Expressive scroll-field pair: two wheel-like columns (hours, minutes) of large time labels that snap on release; `contained` defaults to false (androidx's toggle overload is the uncontained form). | `value?`, `onChange?(next)`, `variant?: 24 \| 12`, `disabled?`, `contained?` (false), `label?`, `supportingText?`, `accessibilityLabel?`, `class?`, `style?`, `testID?` |
| `ScrollField` | Generic MD3 wheel picker: an endlessly wrapping field of large labels, one-row drag, tap and Up/Down keyboard selection, per-instance colors; 120dp field / 52dp rows by default. `TimeScroll` composes it for hours/minutes. | `count?`, `values?`, `value?`, `onValueChange?(next)`, `renderItem?(index, selected, enabled)`, `formatItem?(index)`, `itemHeight?` (52), `height?` (120), `width?`, `shape?`, `containerColor?`/`contentColor?`/`selectedContentColor?` (+ disabled forms), `itemTypeRole?`/`selectedTypeRole?`, `disabled?`, `accessibilityLabel?`, `testID?`, `class?`, `style?` |

### Navigation & lists

| Component | One line | Key props |
|---|---|---|
| `TopAppBar` | Top app bar: small (64), the flexible medium (112, 136 with a subtitle) and large (120, 152 with a subtitle) heights; centered titles, on-scroll surface fill and the medium/large collapse cycle are caller-driven. | `title: string`, `leading?: IconName \| JSX.Element`, `actions?: (IconName \| JSX.Element)[]`, `size?: "small"(default) \| "medium" \| "large"`, `subtitle?`, `centerAligned?`, `scrollValue?` + `collapseOnScroll?`, `scrollBehavior?: "pinned" \| "enterAlways"` + `scrollOffset?`, `adaptiveActions?` + `actionLabels?`/`onActionPress?`/`maxVisibleActions?`, `secondRow?`/`secondRowHeight?`, `onLayout?`, `class?`, `style?`, `testID?` |
| `NavigationBar` | Bottom destination bar for phones — the flexible 64-pt short bar: 3–5 items, equal-weight or centered arrangement, per-item top/start icon position, labels shown by default. | `items: { id, label, icon: IconName, activeIcon?, badge?, alwaysShowLabel? (true), disabled?, iconPosition?: "top"(default) \| "start" }[]`, `value: string`, `onChange?(id)`, `arrangement?: "equalWeight"(default) \| "centered"`, `class?`, `style?`, `testID?` (items `<testID>-<id>`) |
| `NavigationRail` | Side destination rail: collapsed (80 narrow default / 96 wide) or expanded (220–360), standard/modal surface, top/center/bottom alignment, optional responsive presentation. | `items: { id, label, icon, activeIcon? }[]`, `value: string`, `onChange?(id)`, `header?: JSX.Element`, `variant?: "collapsed"(default) \| "expanded"`, `width?: "narrow"(default) \| "wide"`, `modal?`, `alignment?: "top"(default) \| "center" \| "bottom"`, `orientation?` (items only), `dismissible?`, `open?`, `onDismiss?`, `responsive?`, `alwaysShowLabel?`, `onLayout?`, `class?`, `style?`, `testID?` |
| `NavigationDrawer` | Destination drawer: `modal` (scrim + springed slide-in sheet), `standard` (permanent inline dock) or `dismissible` (inline dock gated by `open`); supports headline and divider/section-label entries. | `open?` (default true), `variant?: "modal"(default) \| "standard" \| "dismissible"`, `items`, `value`/`onChange`, `headline?`, `header?`/`footer?: JSX.Element`, `onDismiss?` (modal scrim tap/Escape/drag), `width?` (360), `class?`, `style?`, `testID?` |
| `NavigationSuite` | Responsive destination chrome: bottom bar below 600, rail from 600, permanent drawer from 840 (the brief's mapping; androidx's NavigationSuiteScaffold uses a rail at the top end — recorded house decision). Places the content pane beside the rail/drawer and above the bar; `layout` pins one surface. | `items?`/`destinations?`, `value`, `onChange?(id)`, `layout?: "auto"(default) \| "bar" \| "rail" \| "drawer"`, `header?`, `children?`, `testID?` (`-bar`/`-rail`/`-drawer`), `class?`, `style?` |
| `FloatingToolbar` | Contextual action pill: collapsed it is an icons-only FAB-like pill, expanded a labeled icon-over-label container; the whole morph is one native layout spring (`LayoutAnimation` — frames spring, labels fade in/out, the same route `ConnectedButtonGroup` documents). The selected item draws the pill indicator in both states, like `NavigationBar`. | `items: { id, label?, icon: IconName }[]`, `expanded: boolean` (controlled — the caller animates it, e.g. from a scroll-direction signal), `value?`/`onChange?(id)`, `onItemPress?(id)` (every enabled press — momentary actions), `direction?: "horizontal"(default) \| "vertical"`, `disabledIds?` (38% opacity, presses ignored), `overflow?: "none"(default) \| "menu" \| "scroll"` (+ `maxSize?`, `onOverflowChange?`) — `"menu"` moves the actions that do not fit into a trailing MoreVert menu, `"scroll"` scrolls the action run instead, `class?`, `style?`, `testID?` (items get `<testID>-<id>`) |
| `DockedToolbar` | The docked (bottom-app-bar) toolbar from the MD3 site spec: a 64-pt full-width `surface-container` bar with start/center/end arrangements, an optional attached FAB whose measured slot the overflow respects, a trailing overflow menu, the vibrant color set, and the `exit-always` scroll behavior. | `items` (same shape as `FloatingToolbar`), `value?`/`onChange?`, `onItemPress?`, `disabledIds?`, `arrangement?: "start"(default) \| "center" \| "end"`, `variant?: "standard" \| "vibrant"`, `fab?: JSX.Element` + `fabPosition?: "start" \| "end"`(default), `overflow?: "menu"(default) \| "none"`, `scrollBehavior?: "exit-always"` + `scrollOffset?` + `onVisibilityChange?`, `onOverflowChange?`, `onLayout?`/`onItemLayout?`/`onFabLayout?`, `class?`, `style?`, `testID?` |
| `Tabs` | Primary (default: icons, title-sm, 64 with stacked icons) or secondary (text-only, title-sm, 48) tabs; fixed or scrollable rows, with an optional custom indicator. | `items: { id, label, icon?, iconPosition?: "top"(default) \| "leading", badge?, disabled? }[]`, `value: string`, `onChange?(id)`, `variant?: "primary"(default) \| "secondary"`, `scrollable?`, `panelId?`, `indicator?`, `class?`, `style?`, `testID?` |
| `List` | Grouping surface for rows. | `children?` (usually `ListItem`s and `<Divider />`s) |
| `ListItem` | Row with leading slot, headline (+ optional supporting line) and trailing slot. | `headline: string`, `supporting?`, `leading?`, `trailing?`, `onPress?`, `selected?`, `disabled?` |

### Overlays

All overlays are **in-tree** (`absolute` positioned). `Dialog`, `BottomSheet`, `Snackbar`, `SnackbarHost`, `Menu`, `FabMenu` and `SearchView` take **caller-owned `open` state**. `Tooltip` manages visibility in its default `trigger: "longpress"` mode (long-press/hover reveals, 1.5 s auto-hide while not hovered); `trigger: "controlled"` + `open` hands it to the caller. `RichTooltip` also defaults to long-press (transient hides after 1.5 s; an action without an explicit `autoHideMs` is persistent); `trigger: "controlled"` + `open`/`onDismiss` otherwise — see [Limitations](#limitations).

| Component | One line | Key props |
|---|---|---|
| `Dialog` | Modal card over a 32% scrim; scrim tap or Escape calls `onDismiss` (keyboard dismissed first). | `open: boolean`, `onDismiss?`, `icon?`, `headline?`, `children?`, `form?`, `divider?`, `confirm?`/`dismiss?: { label, onPress }`, `class?`, `style?`, `testID?` |
| `BottomSheet` | Sheet docked to the bottom with a drag handle: `modal` (scrim + spring entrance + drag/Escape/scrim dismissal) or `standard` (permanent inline dock). | `open: boolean` (modal only), `variant?: "modal"(default) \| "standard"`, `onDismiss?`, `dragHandle?` (true), `accessibilityLabel?` (default `"Drag handle"`), `onHandlePress?`, `children?`, `class?`, `style?`, `testID?` |
| `Snackbar` | Inverse-surface toast with an optional action; auto-dismisses after 4000 ms by default, or stays indefinite when it has an action; Escape/close also dismiss. | `open: boolean`, `message?` (required unless `children` replaces the body), `children?`, `actionLabel?`, `onAction?`, `onDismiss?`, `duration?` (number or `"short" \| "long" \| "indefinite"`), `withDismissAction?`, `class?`, `style?`, `testID?` |
| `SnackbarHost` | Controlled queue over the Snackbar visuals: shows the oldest entries (one at a time, or `maxVisible` stacked), each with its own auto-dismiss timer; action press calls `onAction(id)` then `onDismiss(id)`. | `queue: { id, message, actionLabel?, duration? }[]`, `onDismiss?(id)` (remove the entry — the host never mutates the queue), `onAction?(id)`, `maxVisible?` (1), `class?`, `style?`, `testID?` |
| `Menu` / `MenuItem` / `MenuDivider` | Anchored dropdown panel of 48-pt rows with cascading submenus and scrolling; wrap the trigger in a `relative` view. | `Menu`: `open`, `onDismiss?`, `align?: "bottom"(default) \| "top"`, `scrollable?`, `maxHeight?`, `onLayout?`, `class?`/`style?`/`testID?`; `MenuItem`: `label`, `icon?`, `trailingIcon?`, `trailingText?`, `submenu?`, `submenuTestID?`, `onPress?`, `selected?`, `disabled?`, `onLayout?`/`onSubmenuLayout?`, `class?`/`style?`/`testID?`; `MenuDivider`: `testID?`, `class?`/`style?` |
| `ExposedDropdown` | Read-only field plus a value menu (the exposed dropdown): pressing or focusing opens the menu. | `label: string`, `value: string`, `options: readonly string[]`, `onChange(value)`, `disabled?`, `testID?`, `menuTestID?`, `class?`, `style?` |
| `AutocompleteField` | Editable autocomplete field: typing narrows the option menu and choosing reports the value. | `label: string`, `value: string`, `onChange(next)`, `options: readonly string[]`, `onSelect?(option)`, `placeholder?`, `disabled?`, `testID?`, `menuTestID?`, `class?`, `style?` |
| `MultiAutocompleteField` | Multi-select autocomplete: selected values render as removable input chips, and the menu toggles entries and stays open. | `label: string`, `values: readonly string[]`, `onChange(next: string[])`, `options: readonly string[]`, `disabled?`, `testID?`, `menuTestID?`, `class?`, `style?` |
| `Tooltip` | Plain tooltip above wrapped content: long-press (and desktop hover) reveals; auto-hides after 1.5 s while not hovered, or `trigger: "controlled"` + `open`. | `label: string`, `children?`, `trigger?: "longpress"(default) \| "controlled"`, `open?`, `caret?`, `caretOnLayout?`, `class?`, `style?`, `testID?` |
| `RichTooltip` | Multi-line tooltip (`md.sys.color.surfaceContainer`, corner `medium`) with an optional headline and a pressable action — the pill takes touches, unlike `Tooltip`. Long-press reveal; transient default 1.5 s, actionable persistent unless `autoHideMs` is set, or `trigger: "controlled"`. | `text: string`, `headline?`, `action?: { label, onPress }` (pressable while shown, hides after), `trigger?: "longpress"(default) \| "controlled"`, `open?`, `onDismiss?`, `autoHideMs?` (1500 without an action; action + omitted = persistent), `caret?`, `caretOnLayout?`, `children?`, `class?`, `style?`, `testID?` (pill `<testID>-tooltip`, action `<testID>-action`) |

The anchoring pattern for `Menu` (from `src/components/menu/index.tsx`):

```tsx
<View class="relative">
  <Button label="Options" onPress={() => open.set(true)} />
  <Menu open={open()} onDismiss={() => open.set(false)}>
    <MenuItem label="Edit" icon="edit" onPress={() => open.set(false)} />
    <MenuItem label="Delete" icon="delete" onPress={() => open.set(false)} />
  </Menu>
</View>
```

## Motion

All timing lives in `src/foundation/motion.ts` — presets are plain config objects you spread into nsh's animation APIs. Six springs (spatial = bouncy expressive scheme, effects = standard scheme; each fast/default/slow), six MD3 easings, and the full `DURATION` scale (`DURATION.short4` = 200 … `DURATION.extraLong4` = 1000).

| Preset | Feel | Typical use |
|---|---|---|
| `SPRING_FAST_SPATIAL` | overshoots slightly (damping 0.9, stiffness 1400) | pressed states, thumb slides |
| `SPRING_DEFAULT_SPATIAL` | critically damped (800) | sheets, container transforms |
| `SPRING_SLOW_SPATIAL` | critically damped (380) | full-screen transitions, big morphs |
| `SPRING_FAST_EFFECTS` / `SPRING_DEFAULT_EFFECTS` / `SPRING_SLOW_EFFECTS` | no overshoot | opacity/icon/indicator effects |
| `EASING_EMPHASIZED`, `EASING_EMPHASIZED_DECELERATE`, `EASING_EMPHASIZED_ACCELERATE`, `EASING_STANDARD*` | cubic-bézier easings | timed transitions; suggested pairings: enter = emphasized decelerate + medium4, exit = emphasized accelerate + short4 |

Usage with `createMotion` (this is exactly how `Fab` scales on press):

```tsx
import { Animated, createMotion, View } from 'nsh'
import { SPRING_FAST_SPATIAL } from 'nsh-material'

function Pressable() {
  const md = useMaterialTheme()
  const press = createMotion() // exposes .scale and a ready-made .style

  return (
    <View
      class="h-14 w-14 items-center justify-center rounded-full"
      style={[
        press.style,
        {
          backgroundColor: md.sys.color.primaryContainer()
        }
      ]}
      onPressDown={() =>
        Animated.spring(press.scale, { toValue: 0.97, ...SPRING_FAST_SPATIAL }).start()}
      onPressUp={() =>
        Animated.spring(press.scale, { toValue: 1, ...SPRING_FAST_SPATIAL }).start()}
    />
  )
}
```

For a bare value: `const x = createAnimatedValue(0); x.spring(1, SPRING_FAST_SPATIAL);` (see `nsh` animation docs for `keyframes`, `iterations` and more).

## Icons

`Icon` draws stroke icons on a `Canvas` from a 24×24 design grid (lineWidth 2, round caps) — visually consistent, no bundled font. The shipped names:

`check`, `close`, `add`, `remove`, `more-horiz`, `more-vert`, `arrow-back`, `arrow-forward`, `search`, `settings`, `home`, `favorite`, `star`, `share`, `delete`, `edit`, `menu`, `person`, `mail`, `phone`, `event`, `camera`, `image`, `play`, `pause`, `refresh`, `download`, `lock`, `bell`, `info`, `warning`, `check-circle`, `cancel`, `expand-more`, `expand-less`, `dark-mode`, `light-mode`, `palette`, `animation`

**Adding an icon** (documented extension pattern in `src/foundation/icon.tsx`):

1. Add the name to the `IconName` union in `src/foundation/icon.tsx`.
2. Add a drawing function to the `ICONS` record. The context arrives pre-configured (color, lineWidth 2, round caps/joins, transform already scaled to 24×24 grid coordinates):

<!-- eslint-skip -->

```ts
"my-icon": (cx) => {
  cx.beginPath();
  cx.moveTo(5, 19);
  cx.lineTo(12, 5);
  cx.lineTo(19, 19);
  cx.closePath();
  cx.stroke();
},
```

Keep 2–3 grid units of padding from the edges, reuse the 4/8/12/16/20 coordinate lattice, and prefer the shared `dot()` helper for filled accents.

`color` defaults to the reactive `md.sys.color.onSurface` role; pass `md.sys.color.onSurfaceVariant()` etc. to match a component's state.

## Accessibility

Roles are set on the interactive roots so platform accessibility trees pick them up:

| Role | Components |
|---|---|
| `button` | `Button`, `IconButton`, `Fab`, `SegmentedButton` segments, pressable `Card`/`Chip`/`ListItem`, `SearchBar`/`SearchView`'s clear buttons, `Snackbar` action |
| `checkbox` / `radio` / `radiogroup` / `switch` | `Checkbox`, `Radio`, `RadioGroup`, `Switch` — each reports `accessibilityState.checked` |
| `adjustable` | `Slider`, with `accessibilityValue` (min/max/now) |
| `progressbar` | `LinearProgress` / `CircularProgress` / `WavyLinearProgress` / `CircularWavyProgress` / `LoadingIndicator` / `ContainedLoadingIndicator` — all expose the progressbar role with a label; determinate forms report the percentage, indeterminate forms carry the label only |
| `search` | `SearchBar`, `SearchView` |
| `header` | `TopAppBar` |
| `tablist` / `tab` | `NavigationBar`, `NavigationRail`, `Tabs` — tabs report `selected` and are labeled with their label |
| `list` | `List` |
| `alert` | `Dialog` (labeled with the headline), `Snackbar`/`SnackbarHost` entries (labeled with the message) |
| `menu` / `menuitem` | `Menu`, `MenuItem`, `FabMenu` (column + rows) |

Labels:

- **`IconButton` has no default label** — icon-only buttons are silent to screen readers unless you pass `accessibilityLabel`. Always label them.
- `Checkbox`, `Radio`, `Switch` carry built-in labels ("Checkbox", "Radio", "Switch").
- Chip deletion is labeled `deleteLabel` (default `"Remove"`); nav/tab/list items use their own text.

Touch targets: interactive roots are at least 40 pt (`Checkbox`, `Radio`, `Switch` are 40×40; `IconButton` defaults to 40×40 and its smaller sizes use `hitSlop` to reach the 48-pt floor) and grow toward 48 pt with `hitSlop` (e.g. the 32-pt chip uses `hitSlop` 8; xs/sm buttons use hitSlop 8/4; the slider's 44-pt track is full width).

Keyboard: overlay close paths (`Dialog`, `BottomSheet`, `Menu`, `FabMenu`, `SearchView`) call `Keyboard.dismiss()`, so a software keyboard never lingers over the revealed content. (`Tooltip`, `RichTooltip` and `Snackbar` involve no keyboard handling.)

Reduced motion: the components follow the platform flag (`reduceMotion()` from `nsh` — iOS Reduce Motion / Android Remove animations) per the MD3 guidance ("subtle fades instead of intense sliding or scaling", no parallax or shape morphing). **Spatial** motion — panel slides, knob/check travel, scale/rotate, layout animations and border-radius/shape transitions — lands at its end at once; short **opacity fades and color transitions** keep playing, and **essential indicators** (indeterminate progress, loading loops) keep running because they carry meaning. `createMotion` entrances/exits already land themselves through nsh. The policy primitives live in `src/foundation/motion.ts` (`springTo`/`timingTo`, `noTransitionWhenReduced`, `layoutAnimationAllowed`); tests exercise it with `open(fixture, { clock: {}, reducedMotion: true })`.

**Known gap:** roles and states are set, but the library has not been verified with actual screen readers on every host platform.

## Limitations

Honest list — things the library does not do:

- **Text color alpha:** there is no text-color alpha modifier (the role tokens are plain style values). Express text alpha with `opacity` (`{ opacity: 0.38 }`) or `withAlpha(color, 0.38)`, the way the library's own disabled states do. Background/container colors take an alpha directly (`withAlpha(md.sys.color.scrim(), 0.5)`) or a Tailwind `/N` class on a stock color (`bg-black/50`).
- **Dynamic color is app-driven, not wallpaper-driven:** `createColorScheme` / `sourceColorFromPixels` / `schemeTheme` generate and apply a scheme from a content or user-chosen source at runtime, but nsh exposes no system-wallpaper API, so platform wallpaper ingestion is deferred. An app that provides `materialRef` + `lightSys`/`darkSys` renders the static baseline purple tokens.
- **Carousel geometry, not per-frame morphing:** rest arrangements are the official AndroidX keylines and snap offsets, but nsh cannot animate width or clip per item, so item growth happens on the snap instead of continuously. Parallax/fade are real native bindings but visual-only headlessly.
- **Side sheets assume LTR:** nsh exposes no direction signal; the modal docks right with 16dp leading corners. The navigation suite's expanded presentation is a permanent drawer by house contract (androidx uses a rail there).
- **App-bar collapse is phased, not continuous:** `TopAppBar` medium/large do collapse to the 64-pt row (`collapseOnScroll`/`scrollValue`, and `enterAlways` yields only the expanded section), but the androidx `heightOffset` morph is a phase flip on the legacy animated path — there is no fling/snap settle (nsh exposes no scroll-velocity channel).
- **No inner scroll detection in toolbars:** `FloatingToolbar` takes the caller's `expanded` and `DockedToolbar` takes the caller's `scrollOffset`; neither watches a nested `Scroll` itself. The docked toolbar's exit is the MD3 site's exit-always treatment, not a Compose one (Compose ships no docked toolbar).
- **Time pickers are portrait-shaped:** `TimePicker`/`SwitchableTimePicker` implement the 24h two-ring dial, the 12h AM/PM column and the input/scroll modes, but not the landscape/horizontal period selector or the display-mode/layout-type enums; the 60-mark minute rim is a renderer decision (neither source publishes tick rows); `TimeScroll` snaps on release with no fling inertia; `TimePickerDialog` hosts the dial through `mode="dial"` but the vibrant styles are per-component rather than a `VibrantTimePickerDialog`.
- **Menu is wrapper-relative:** the panel positions itself against a `relative` parent, it is not a measured popup. The outside-tap catcher only covers 64 pt beyond the anchor; taps further away do not dismiss.
- **Overlays are in-tree:** `Dialog`, `BottomSheet`, `Snackbar` and `Tooltip` position themselves with `absolute` inside the view tree. Mount `Dialog`, `BottomSheet` and `Snackbar` in a full-size container (the app root works) so `inset-0` covers the screen; `Tooltip` and `RichTooltip` instead anchor above their own `relative` wrapper. `BottomSheet` animates its entrance only — the exit unmounts immediately.
- **Slider captures vertical drags:** the slider's pan responder claims the touch on the first pixel, so a drag started on a slider will not scroll a surrounding vertical `Scroll`.
- **Caller-owned open state:** `Dialog`, `BottomSheet`, `Snackbar`, `Menu`, `FabMenu` and `SearchView` render from the `open` prop you control; there is no imperative `show()` API. `Tooltip` and `RichTooltip` manage their visibility internally in their default long-press modes (long-press/hover reveals, an auto-hide conceals); both take `trigger: "controlled"` + `open` when the caller should own it (`RichTooltip` also reports `onDismiss`).
- **Animation cleanup is delegated to nsh's reactive disposal:** effects, timers and animated values (e.g. the loading button's spinner) are released when their component unmounts by the framework, not by the library; the test suite asserts press gating/recovery and a mount/unmount smoke, not resource-level leak detection.

## Commands

From the repo root (per `AGENTS.md`):

```sh
pnpm typecheck        # `nsh check` for the library's suite app, the playgrounds, the example and the screenshots job
pnpm test             # the full suite: `nsh test tests`, then `nsh test playgrounds`
pnpm test:library     # only the library's suite; `pnpm test:playgrounds` the playgrounds'
nsh test <path>       # one test file or one playground's directory while iterating
pnpm dev              # `nsh dev examples/todo/App.tsx`; a playground: `nsh dev playgrounds/<id>/App.tsx`
pnpm docs:dev         # builds what the docs embed (`pnpm play:build`), then serves the site
pnpm screenshots      # one native PNG per playground into artifacts/screenshots/ (on demand)
nsh build             # bundle and compile to QuickJS bytecode
nsh run               # run in a development host (--target for mobile/desktop/browser)
```

Releasing: bump the root `nsh.json` `version`, commit, then tag that commit
`vX.Y.Z` (the tag must match the manifest) and push the tag. That is the
release — `nsh add` and `nsh upgrade` resolve an nshm's versions from its tags;
there is no npm publish step.

### Playgrounds and the docs site

`playgrounds/` holds one playground per catalog entry; `docs/` (VitePress) embeds
them and is the catalog. `playgrounds/README.md` is the full contract; in short:

- **A playground puts the component behind knobs.** One instance on the stage,
  one knob per prop that changes what it renders or how it behaves; combine them
  freely and watch the subject follow — in place, so transitions play, or mounted
  again for a prop the component reads once.
- **An example is one variable's range**: the subject once per value of one knob,
  the others held, declared as data in the entry (`entry.ts`), never as demo code.
- **Every state is an address.** `view`, `scheme`, the knobs' names and the
  stage's are parameters: the docs page's embeds, the player page
  (`/play/index.html?app=buttons&view=size&size=lg&scheme=dark`), a test's
  `host.params` and the bar's own view menu all speak them.
- **Nothing a caller would own goes in**: theme overrides, app-owned flows. What
  the component reports — a press, a change, a dismissal — is shown in the event
  strip under the stage and posted to the embedding page.
- **The catalog's order is data**: `playgrounds/registry/` orders the 58 entries
  (Foundations / Styles / Components, in the m3.material.io order) and the docs
  site builds its pages and navigation from it; an entry's `page.md` is its
  page's prose.

Natively, `nsh dev playgrounds/<id>/App.tsx` opens one playground (the bar's view
menu switches between the knob view and the examples); headlessly, steps on
standard input drive it without a test file:

```sh
echo 'await app.press("id:expand"); await app.press("id:knob-size-lg"); console.log(app.texts())' \
  | nsh test playgrounds/buttons/App.tsx
```

### Layout

The repository root **is** the nshm: its `nsh.json` is the module manifest, its
`exports` point into `src/`, and its git tags are
the published versions. The playgrounds in `playgrounds/` consume the module
through a path dependency and a committed lock. The root `package.json` is
tooling only (ESLint, the TypeScript compiler, VitePress for the docs);
the module and the playgrounds have none.

```
nsh.json                         the nshm manifest: name, version, "nsh", exports → src/index.ts
package.json                     private tooling root (ESLint, TypeScript); no workspace
tsconfig.json                    the editor project (extends tests/.nsh/tsconfig.json): src/ + tests/
.gitattributes                   export-ignore: a git install carries the module, not the apps/tooling

src/index.ts                     the only export — import from "nsh-material"
src/foundation/token/            the token core: provider, md.* read chain, vocabulary, readers
src/foundation/theme/            the shipped baseline (+ tokens/*.ts), extend tools, scheme generator
src/foundation/                  style math, motion, shape(+shape-data.ts), icon, transitions
src/components/<family>/         index.tsx (entry, re-exports ./tokens)
                                 tokens.ts    the md.comp.* token tree and its values
src/color/                       vendored material-color-utilities

tests/nsh.json, tests/App.tsx    the suite's app: its manifest and the harness entry
tests/tsconfig.json              the suite's project (includes ../src)
tests/components/<family>/<family>*.test.tsx per-family suites (src/ has no tests)
tests/foundation/<module>.test.tsx           foundation suites
tests/library-*.test.tsx                     cross-family integration suites
tests/fixtures/<name>.tsx     the screens the suites open (one per family/screen)
tests/fixtures/nsh.json       the fixtures' manifest (beside the opened entries)

examples/todo/                   the example app
  App.tsx, nsh.json, nsh.lock    entry, manifest and the module's path dependency

playgrounds/                    one playground per catalog entry (playgrounds/README.md)
  nsh.json, nsh.lock             ONE manifest for the directory + {"nsh-material": {"path": ".."}} and its lock
  App.tsx                        the manifest's entry: lists every playground
  kit/                           the framework: knobs, examples, the bar and panel, the stage
  registry/                      ordering only (sections → groups → entries) and the fixed inventory
  <entry id>/                    entry.ts (metadata, knobs, examples — pure data), playground.tsx (the subject),
                                 App.tsx, <entry id>.test.tsx, page.md (the docs page's prose), tsconfig.json

docs/                           the catalog (VitePress): embeds every playground, one page per entry
  .vitepress/play.mjs            builds the bundles and the shared runtime the site embeds (pnpm play:build)
  .vitepress/player.html         the page an embed runs in; /play/index.html?app=<id>&view=… is any state's address
  .vitepress/theme/*.tsx         the embed and the entry page (TSX, no Vue SFC)
  [section]/[id].md, .paths.ts   the entry page's route, one per registry entry
```

That layout is a convention, not a check: keep the barrel one line per family,
keep `tests/` mirroring `src/`, and keep the module contract exact — the root
`nsh.json` exports only `"nsh-material": "src/index.ts"`, at the version the
release tag carries. Nothing in `src/` does import-time work, so an app that imports one
component tree-shakes the rest: nsh's bundler resolves the specifier to the
source through `nsh.lock` and bundles only what the app reaches.

### Test layout

- `tests/components/<family>/` — per-family
  suites (foundation suites sit in `tests/foundation/`); each opens the matching
  `tests/fixtures/<name>.tsx` screen. Fixtures
  belong to the library: they mount the components through its own entry
  (`../../src/index`) and share one theme root, `tests/fixtures/test-theme.tsx`,
  so no playground is needed to run the library's suite.
- `tests/library-*.test.tsx` — cross-family integration suites split by area
  (picker boundaries, snackbar queue timing, overlay stacking, slider gestures,
  keyboard/Escape routing); each opens `tests/fixtures/library.tsx`, drives
  controls via `fx-*` test IDs (`app.press("id:fx-button")`, `app.type(...)`)
  and asserts the controlled state echoed into caption texts. Independent of
  the playgrounds.
- `playgrounds/<entry id>/<entry id>.test.tsx` — what each playground adds: the
  wiring of its `render` (the subject takes its test id, an interaction reaches
  the event strip, a knob reaches the subject where the tree shows it). The
  component's own behaviour is the library's, asserted in the per-family suites
  above; the catalog demos those suites once borrowed are gone with the catalog.
- `playgrounds/kit/kit.test.tsx` — the framework's own contract (the bar and its
  panel, the view menu, the stage, examples, the state and height an embedding
  page is told), and `playgrounds/registry/registry.test.tsx` the catalog's
  data invariants against the fixed inventory.

Both suites run on **`nsh test`** (`nsh-testing`), nsh's own headless
runner: one test file per engine, the files of a run `--jobs` at a time. Each
test-owning directory is one run of its own — the library's files, the
playgrounds' — so `open()` paths are relative to the test file
(`./fixtures/…` from a library suite, `./App.tsx` from a playground's), and
the two suites run, filter and fail independently:

```sh
pnpm test                      # both (the library's suite, then the playgrounds')
pnpm test:library              # only the library's suite
pnpm test:playgrounds          # only the playgrounds' suites
nsh test <path>                # one test file, or one playground's directory, while iterating
nsh test --filter NAME         # filter by test name
```

## Notes

* The shape constructions in `src/foundation/shape-data.ts` and the corner-cubic
  math in `src/foundation/shape.ts` are transcribed from the Apache-2.0
  `androidx.graphics.shapes` source; the vendored Material color utilities under
  `src/color/` keep their own license (`src/color/LICENSE`). The Material
  references themselves (design pages, AndroidX source) are installed skills, not
  repo content.
* Versioning is additive: props and exports gain optional members, types widen,
  and a rename keeps the old name as a `@deprecated` alias.
