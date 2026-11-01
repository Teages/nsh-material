# MD3 Expressive for nsh

A Material Design 3 **Expressive** component library and theme for [nsh](https://github.com/nsh) TSX apps — native, no React, no npm. It ships:

- **`src/`** — 43 component families (buttons, selection, containers, inputs, navigation, lists, overlays), one folder each under `src/components/` with its token tree and tests, plus the shared `src/foundation/` layer (procedural stroke icons, runtime color-scheme generation, MD3 Expressive motion presets). Import everything from the barrel `src/index.ts`.
- **`theme.json`** — the baseline M3 color scheme (purple seed) in light and dark values.
- **A catalog app** (`App.tsx` + `playground/`) that mirrors the m3.material.io information architecture: three destinations (Foundations / Styles / Components), an adaptive shell, and an entry for every item in the fixed 58-entry catalog inventory — with missing examples marked honestly.

All colors come from theme tokens that switch light/dark automatically — there is nothing to toggle in your code.

---

## Install

nsh has no package manager. To use the library in your own nsh app:

1. Copy the **`src/`** folder into your app.
2. Copy **`theme.json`** into your app root.
3. Merge the `"theme"` and `"tailwind"` keys from [`nsh.json`](nsh.json) into your app's `nsh.json`.

Then import everything from the barrel:

```tsx
import { Button, Card, Icon, SPRING_FAST_SPATIAL } from "./src";
```

## Quick start

A complete, runnable app: a card with a text field, a switch, and a button that reacts to the state. All components are controlled — they take the value and report the next one through `onChange`.

```tsx
import { mount, signal, Text, View } from "nsh";
import { Button, Card, Switch, TextField } from "./src";

function App() {
  const name = signal("");
  const subscribed = signal(false);

  return (
    <View class="flex-1 justify-center gap-4 bg-md-surface p-6 pt-[env(safe-area-inset-top)]">
      <Card variant="outlined" class="flex-col gap-4">
        <TextField
          label="Name"
          value={name()}
          onChange={(next) => name.set(next)}
          supportingText={name() === "" ? "Your display name" : `Hello, ${name()}!`}
        />
        <View class="flex-row items-center justify-between">
          <Text class="text-md-body-lg text-md-on-surface">Notifications</Text>
          <Switch checked={subscribed()} onChange={(next) => subscribed.set(next)} />
        </View>
        <Button
          variant="filled"
          size="md"
          fullWidth
          label={subscribed() ? `Subscribe as ${name() || "…"}` : "Save"}
          onPress={() => {
            // your action
          }}
        />
      </Card>
    </View>
  );
}

mount(App);
```

Run it with `nsh dev` (see [Commands](#commands)).

---

## Theme integration

`nsh.json` wires the theme with `"theme": "theme.json"` and extends the Tailwind theme with M3 shape radii and the type scale. The theme file uses the shadcn `cssVars` format with `light` and `dark` sets, so every token switches appearance automatically — **never write `dark:` variants for `md-*` tokens**.

### Color tokens (34)

Use them as classes: `bg-md-primary`, `text-md-on-surface-variant`, `border-md-outline`, `bg-md-scrim/50`. Container/background colors support the Tailwind `/N` alpha modifier; **text colors do not** — express text alpha with `opacity-*` classes instead (e.g. `text-md-on-surface opacity-38`).

| Group | Tokens |
|---|---|
| Primary | `md-primary`, `md-on-primary`, `md-primary-container`, `md-on-primary-container` |
| Secondary | `md-secondary`, `md-on-secondary`, `md-secondary-container`, `md-on-secondary-container` |
| Tertiary | `md-tertiary`, `md-on-tertiary`, `md-tertiary-container`, `md-on-tertiary-container` |
| Error | `md-error`, `md-on-error`, `md-error-container`, `md-on-error-container` |
| Surface | `md-surface`, `md-on-surface`, `md-on-surface-variant`, `md-surface-variant`, `md-surface-container-lowest`, `md-surface-container-low`, `md-surface-container`, `md-surface-container-high`, `md-surface-container-highest`, `md-surface-dim`, `md-surface-bright` |
| Inverse | `md-inverse-surface`, `md-inverse-on-surface`, `md-inverse-primary` |
| Outline, scrim & tint | `md-outline`, `md-outline-variant`, `md-scrim`, `md-surface-tint` |

The shipped values are the **baseline M3 scheme seeded from purple** (`#6750a4`); an app that does nothing renders those static tokens. A runtime scheme is also available: `createColorScheme(source, { variant, contrast })` generates the full 34-role light/dark map with the official HCT/CAM16 + tonal-palette algorithm (material-color-utilities, pinned), `sourceColorFromPixels(pixels, { format })` extracts a content color through Celebi quantize + Score ranking, and `MaterialThemeProvider` (`scheme`/`seed`/`overrides`) applies a scheme or per-token assignments to a subtree — `useMaterialTheme().sys.color` reads the nearest scope, nested scopes stay independent, and a `null` scheme restores the static tokens. System-wallpaper ingestion is deferred (nsh exposes no wallpaper API), so the user-generated path is a user-chosen source color; see [Limitations](#limitations).

### The token API (`md.ref` / `md.sys` / `md.comp`)

Components read their colors from a token tree instead of hardcoded roles. Every leaf is an **accessor**, so it can be stored, passed around and read where it reacts (nsh re-evaluates JSX expressions, not component bodies):

```tsx
const md = useMaterialTheme();
<Text style={{ color: md.sys.color.onSurface() }}>…</Text>
<Text style={{ ...md.sys.type.bodyLarge(), color: md.ref.palette.primary40() }}>…</Text>
```

`md.sys.color.*` follows the nearest scope and the system appearance; outside a provider it is byte-identical to the static `/theme.json` tokens. `md.ref.palette.*` is the reference layer (the scope's scheme ladder, else the published baseline ladder). `md.sys.type.*` / `md.sys.shape.corner.*` come from `src/foundation/tokens/sys.json`. Every node is callable, groups included: `md.sys.color()` and `md.ref.palette()` return the whole group as one object (the second line above already spreads a group read, `md.sys.type.bodyLarge()`).

**Overrides are per token path.** A scope assigns tokens by their final long path and inherits everything it leaves out, so a theme restyles one leaf without restating its siblings:

```tsx
<MaterialThemeProvider overrides={{ sys: { color: { primary: "#B00020" } } }}>
  <Button label="Delete" />
</MaterialThemeProvider>
```

**Component tokens** are owned by the component (the plain defaults object in `src/components/button/tokens.ts`), and that object IS the definition — there is no provider, schema or wrapper step before a component can read its own tokens: it calls `useCompTokens("button", BUTTON_TOKENS)` and renders with its defaults whether or not any app registers it. The name is required and comes first; it IS the component's `comp.<name>` namespace — the override ADDRESS: an app that wants to restyle the component registers the same defaults under the same name, which adds `md.comp.button.*` to that app's TYPE and lets the theme override those paths:

```tsx
// component side — binds its own defaults to the nearest theme
const tokens = useCompTokens("button", BUTTON_TOKENS);
tokens.filled.container(); // the value the Button paints

// app side — the registration key must match the useCompTokens name
const app = defineMaterialTheme({ comp: { button: BUTTON_TOKENS } });

function Toolbar() {
  const md = app.useTheme();
  md.comp.button.filled.container(); // typed; the value the Button paints
  // md.comp.card                    // type error: not registered
}

<app.Provider scheme={createColorScheme("#6750a4")}>
  <Toolbar />
</app.Provider>
```

A component renders unregistered: an unregistered name still resolves its defaults (and every `ref`/`sys` reference) in the nearest scope; the app just has no typed `md.comp.<name>` surface. There is no anonymous form and no old argument order. Trees are cached per (scope, name, defaults object), so a module-level defaults constant is built once per scope and shared by the component and the app, while two DIFFERENT defaults objects under the SAME name share the override address but stay separate definitions.

A token default is a literal (`56`), a **reference** (`(md: BaseTheme) => md.sys.color.primary` — type-locked: returning the value instead of the token node does not compile), or an explicit `derive((md) => …)` for a value composed from several tokens (the disabled rows are `onSurface` at 38%). A component token may only reference `ref`/`sys`, which keeps the graph acyclic; `scheme={null}` remains the explicit reset that severs inheritance.

### Shape radii (`nsh.json` → `tailwind.radius` → `rounded-md-*`)

| Class | pt | Class | pt |
|---|---|---|---|
| `rounded-md-xs` | 4 | `rounded-md-xl` | 28 |
| `rounded-md-sm` | 8 | `rounded-md-xl-inc` | 32 |
| `rounded-md-md` | 12 | `rounded-md-xxl` | 48 |
| `rounded-md-lg` | 16 | `rounded-md-full` | pill |
| `rounded-md-lg-inc` | 20 | | |

### Type scale (`nsh.json` → `tailwind.fontSize` → `text-md-*`)

`md-display-lg/md/sm` (57/45/36), `md-headline-lg/md/sm` (32/28/24), `md-title-lg/md/sm` (22/16/14), `md-body-lg/md/sm` (16/14/12), `md-label-lg/md/sm` (14/12/11) — each a `[fontSize, lineHeight]` pair. Pair with standard `tracking-*` / `font-*` classes per the MD3 type scale.

### Spacing scale (`theme.json` → `cssVars.theme` → `md-space-*`)

The official `md.sys.measurement.space*` scale (8dp base) ships as 14 shared theme lengths — `md-space-0/25/50/75/100/125/200/300/400/500/600/700/800/900` = 0/2/4/6/8/10/16/24/32/40/48/56/64/72 pt. They live in the shared `cssVars.theme` section, so light and dark are identical. Use the class form `p-(--md-space-200)` / `gap-(--md-space-100)`, the typed helper `spacing("md-space-200")`, or the ordered `SPACING_TOKENS` table. Do **not** put the scale under `tailwind.spacing`: that key means points-per-step for `p-*`/`m-*`, not named tokens.

### Re-seeding the scheme

- **Static tokens:** replace the hex values in `theme.json` (update **both the `light` and `dark` sets** so dark mode stays consistent), or leave the baseline and generate a scheme at runtime with `createColorScheme` + `ColorSchemeScope` — all 34 roles are produced together, so the appearances stay in step.
- **Shape and type:** edit `radius` / `fontSize` in `nsh.json`. Components read these classes, so a radius change re-shapes every component.
- **Spacing:** the `md-space-*` lengths live in `theme.json` `cssVars.theme` and are shared by both appearances.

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
| `WavyLinearProgress` | M3 Expressive indeterminate indicator: a wave travels along the track while its amplitude breathes (flattens/swells) with an eased pulse. Documented approximation — the official `LinearWavyProgressIndicator` page was never fetched (presence only). | `height?` (8 — taller than the straight bar's 4 so the wave fits), `amplitude?` (2.5), `wavelength?` (16), `color?` (reactive `md-primary`), `trackColor?` (`md-surface-container-highest`), `accessibilityLabel?` (default `"Loading"`), `class?`, `style?`, `testID?` |
| `CircularWavyProgress` | M3 Expressive indeterminate ring: a sine wave travels around the track while the amplitude breathes, on the same seamless cycle as the bar. Indeterminate by default (progressbar role + label, no value); `indeterminate={false}` draws a determinate arc with the wave frozen and reports a value (documented approximation — the official page was never fetched). | `size?` (48 — outer diameter), `amplitude?` (2.5), `waves?` (7), `strokeWidth?` (4), `value?` (0..1, determinate only), `color?` (reactive `md-primary`), `trackColor?` (`md-surface-container-highest`), `accessibilityLabel?` (default `"Loading"`), `class?`, `style?`, `testID?` |
| `LoadingIndicator` | Shape-morphing loading indicator drawn on a `Canvas`: the indeterminate morph loop by default, or the determinate `progress` overload (progressbar role, value 0..100). | `size?` (48), `color?` (reactive `md-primary`), `progress?` (0..1; omit for the loop), `accessibilityLabel?` (default `"Loading"`), `class?`, `style?`, `testID?` |
| `ContainedLoadingIndicator` | The morphing shape inside a 48-pt primary-container circle; indeterminate by default or determinate through `progress`; the optional legacy ring is opt-in. | `size?` (48), `color?` (`md-on-primary-container`), `containerColor?` (`md-primary-container`), `trackColor?` (3-pt legacy ring; omitted = no ring), `progress?` (0..1; omit for the loop), `accessibilityLabel?` (default `"Loading"`), `class?`, `style?`, `testID?` |
| `Badge` | 6-pt dot or count pill (caps at "99+") pinned to a child's top-right corner. | `count?`, `dot?`, `showZero?`, `children?` |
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
| `DatePickerDialog` | Modal date picker on the `Dialog` surface (scrim + `md-surface-container-high` card) around a local draft: day presses update the draft only — `value`/`onChange` see nothing until `confirm` commits it (an empty draft commits a clear); the draft re-seeds from `value` on reopen and is re-validated against the current constraints at confirm time; every close path dismisses the keyboard. | `open`, `onDismiss?` (scrim tap), `value?`/`onChange?` (ISO, committed only), `min?`/`max?`, `disabledDates?`, `startWeekday?: 0 \| 1`, `headline?` ("Select date"), `confirm?: { label, onPress }` (runs after the commit — close there), `class?`, `style?`, `testID?` |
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
| `RichTooltip` | Multi-line tooltip (`md-surface-container`, `rounded-md-md`) with an optional headline and a pressable action — the pill takes touches, unlike `Tooltip`. Long-press reveal; transient default 1.5 s, actionable persistent unless `autoHideMs` is set, or `trigger: "controlled"`. | `text: string`, `headline?`, `action?: { label, onPress }` (pressable while shown, hides after), `trigger?: "longpress"(default) \| "controlled"`, `open?`, `onDismiss?`, `autoHideMs?` (1500 without an action; action + omitted = persistent), `caret?`, `caretOnLayout?`, `children?`, `class?`, `style?`, `testID?` (pill `<testID>-tooltip`, action `<testID>-action`) |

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
import { Animated, createMotion, View } from "nsh";
import { SPRING_FAST_SPATIAL } from "./src";

function Pressable() {
  const press = createMotion(); // exposes .scale and a ready-made .style

  return (
    <View
      class="h-14 w-14 items-center justify-center rounded-md-full bg-md-primary-container"
      style={press.style}
      onPressDown={() =>
        Animated.spring(press.scale, { toValue: 0.97, ...SPRING_FAST_SPATIAL }).start()
      }
      onPressUp={() =>
        Animated.spring(press.scale, { toValue: 1, ...SPRING_FAST_SPATIAL }).start()
      }
    />
  );
}
```

For a bare value: `const x = createAnimatedValue(0); x.spring(1, SPRING_FAST_SPATIAL);` (see `nsh` animation docs for `keyframes`, `iterations` and more).

## Icons

`Icon` draws stroke icons on a `Canvas` from a 24×24 design grid (lineWidth 2, round caps) — visually consistent, no bundled font. The shipped names:

`check`, `close`, `add`, `remove`, `more-horiz`, `more-vert`, `arrow-back`, `arrow-forward`, `search`, `settings`, `home`, `favorite`, `star`, `share`, `delete`, `edit`, `menu`, `person`, `mail`, `phone`, `event`, `camera`, `image`, `play`, `pause`, `refresh`, `download`, `lock`, `bell`, `info`, `warning`, `check-circle`, `cancel`, `expand-more`, `expand-less`, `dark-mode`, `light-mode`, `palette`, `animation`

**Adding an icon** (documented extension pattern in `src/foundation/icon.tsx`):

1. Add the name to the `IconName` union in `src/foundation/icon.tsx`.
2. Add a drawing function to the `ICONS` record. The context arrives pre-configured (color, lineWidth 2, round caps/joins, transform already scaled to 24×24 grid coordinates):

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

`color` defaults to the reactive `md-on-surface` token; pass `token("md-on-surface-variant")` etc. to match a component's state.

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

**Known gap:** roles and states are set, but the library has not been verified with actual screen readers on every host platform.

## Limitations

Honest list — things the library does not do:

- **Text color alpha:** the `/N` color modifier is not supported for text color. Express text alpha with `opacity-*` classes (`text-md-on-surface opacity-38`), the way the library's own disabled states do. Background/container colors (`bg-md-scrim/50`, `active:bg-md-primary/10`) do support `/N`.
- **Dynamic color is app-driven, not wallpaper-driven:** `createColorScheme` / `sourceColorFromPixels` / `ColorSchemeScope` generate and apply a scheme from a content or user-chosen source at runtime, but nsh exposes no system-wallpaper API, so platform wallpaper ingestion is deferred. The default app still renders the static baseline purple tokens until a scope wraps it.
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
nsh check          # type check (TypeScript 7 native compiler)
tools/test-par.sh  # full headless suite in parallel (68 files, 889 tests)
                   # (pnpm test runs the same files via Vitest; both gate on
                   #  tools/check-structure.mjs)
nsh test <file>    # one test file while iterating
nsh dev            # run with hot reload on this system's native host
nsh build    # bundle and compile to QuickJS bytecode
nsh run      # run in a development host (--target for mobile/desktop/browser)
```

### Running the catalog app

`nsh dev` launches `App.tsx`, a thin `mount(App)` entry pointing at
`playground/shell.tsx`. The app is an m3.material.io-shaped catalog: the
registry is the single source of truth for navigation, index pages, detail
pages, coverage counts and placeholders.

- **Three top-level destinations, in m3.material.io order:** Foundations,
  Styles and Components. The app launches on the Components index.
- **Components** are grouped Actions / Communication / Containment /
  Navigation / Selection / Text inputs, in the m3 left-nav order. **Styles**
  includes Color, Elevation, Icons, Motion, Shape, Spacing and Typography;
  **Foundations** covers Layout and Interaction.
- **Three levels below the destination:** Section → Group → Entry → Example.
  An index page lists each group and its entries; a detail page shows one
  section per example.
- **Status is derived, never written by hand.** Every entry is `ready` (all
  examples render a demo), `partial` (some do) or `missing` (none do), with
  coverage printed as "N of M examples"; section coverage is "N of M entries
  implemented".
- **Two placeholder levels.** A completely missing entry shows a page-level
  "Not implemented" plus the full example checklist, one example-level
  placeholder per example. A partial entry shows example-level placeholders
  only where its demo is missing.
- **Adaptive shell:** compact (< 600 pt) uses the bottom navigation bar,
  medium (600–839 pt) uses the navigation rail, expanded (≥ 840 pt) uses the
  rail plus a list-detail layout (index column + detail column). Each
  destination remembers its last opened entry; page changes play M3
  fade-through, and safe-area insets are applied once at the root.
- Every demo is wired to real signals, so variants and states can be
  exercised live.

### Layout

```
src/index.ts                     the one public entry — import from here
src/foundation/                  theme resolution, theming, motion, shape, icon
src/foundation/tokens/           foundation design data (sys, motion, spacing, shapes)
src/components/<family>/         index.tsx (entry, re-exports ./tokens)
                                 tokens.ts    the md.comp.* token tree
                                 tokens.json  the family's transcribed design data
src/color/                       vendored material-color-utilities

tests/components/<family>/<family>.test.tsx  per-family suite (src/ has no tests)
tests/foundation/<module>.test.tsx           foundation suites
tests/library.test.tsx                       cross-family integration suite
```

`node tools/check-structure.mjs` enforces it (family shape, barrel coverage,
unique export names, the `tests/` mirror, no deep imports, dependency
direction, no family cycles, tests reading only their own token data);
`tools/test-par.sh` runs it first.

### Test layout

- `tests/components/<family>/<family>.test.tsx` — per-family suites (foundation
  suites sit in `tests/foundation/`); each opens the matching
  `playground/fixtures/<name>.tsx` screen.
- `tests/library.test.tsx` — cross-family integration suite (picker
  boundaries, snackbar queue timing, overlay stacking, slider gestures);
  opens `playground/fixtures/library.tsx`, drives controls via `fx-*` test
  IDs (`app.press("id:fx-button")`, `app.type(...)`) and asserts the
  controlled state echoed into caption texts. Independent of the catalog.
- `playground/App.test.tsx` — the catalog shell tests: launch on the
  Components index,
  group headings, page-level and example-level placeholder counts for
  missing/partial entries, push/back navigation, section switching (including
  Styles › Motion), and the adaptive chrome. Entries and statuses are picked
  from the registry, not hardcoded.
- `playground/registry.test.ts` — pure registry/data invariants (unique ids,
  non-empty example checklists, derived status and coverage).
- `playground/{actions,communication,containment,navigation,selection,styles,foundations}.test.tsx`
  — per-section smoke tests that open every entry of the section and check
  its demos and placeholders.

Run all of them with `tools/test-par.sh` (parallel; bare `nsh test` runs
every file serially) or `pnpm test` (the same files scheduled by Vitest's pool),
or one file at a time with `nsh test playground/App.test.tsx`.
