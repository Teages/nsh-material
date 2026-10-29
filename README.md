# MD3 Expressive for nsh

A Material Design 3 **Expressive** component library and theme for [nsh](https://github.com/nsh) TSX apps — native, no React, no npm. It ships:

- **`src/`** — 36 components (buttons, selection, containers, inputs, navigation, lists, overlays) plus procedural stroke icons and MD3 Expressive motion presets.
- **`theme.json`** — the baseline M3 color scheme (purple seed) in light and dark values.
- **A catalog app** (`App.tsx` + `playground/`) that mirrors the m3.material.io information architecture: three destinations (Foundations / Styles / Components), an adaptive shell, and an entry for every item in the fixed 58-entry catalog inventory — with missing examples marked honestly. The design spec is [`docs/catalog-rebuild.md`](docs/catalog-rebuild.md).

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

### Color tokens (32)

Use them as classes: `bg-md-primary`, `text-md-on-surface-variant`, `border-md-outline`, `bg-md-scrim/50`. Container/background colors support the Tailwind `/N` alpha modifier; **text colors do not** — express text alpha with `opacity-*` classes instead (e.g. `text-md-on-surface opacity-38`).

| Group | Tokens |
|---|---|
| Primary | `md-primary`, `md-on-primary`, `md-primary-container`, `md-on-primary-container` |
| Secondary | `md-secondary`, `md-on-secondary`, `md-secondary-container`, `md-on-secondary-container` |
| Tertiary | `md-tertiary`, `md-on-tertiary`, `md-tertiary-container`, `md-on-tertiary-container` |
| Error | `md-error`, `md-on-error`, `md-error-container`, `md-on-error-container` |
| Surface | `md-surface`, `md-on-surface`, `md-on-surface-variant`, `md-surface-container-lowest`, `md-surface-container-low`, `md-surface-container`, `md-surface-container-high`, `md-surface-container-highest`, `md-surface-dim`, `md-surface-bright` |
| Inverse | `md-inverse-surface`, `md-inverse-on-surface`, `md-inverse-primary` |
| Outline & scrim | `md-outline`, `md-outline-variant`, `md-scrim` |

The shipped values are the **baseline M3 scheme seeded from purple** (`#6750a4`) — see [Limitations](#limitations) for dynamic color.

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

### Re-seeding the scheme

- **Colors:** replace the hex values in `theme.json`. There is no scheme generation at runtime — update **both the `light` and `dark` sets** so dark mode stays consistent.
- **Shape and type:** edit `radius` / `fontSize` in `nsh.json`. Components read these classes, so a radius change re-shapes every component.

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
| `IconButton` | 40×40 circular icon-only button, toggleable via `selected`. | `variant?: "standard"(default) \| "filled" \| "tonal" \| "outlined"`, `icon: JSX.Element`, `selected?`, `accessibilityLabel?`, `disabled?`, `onPress?` |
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
| `Slider` | Expressive thick track with a 4×44 vertical handle; taps and drags seek. | `value: number`, `min?` (0), `max?` (100), `step?` (1), `onChange?(next: number)`, `disabled?` |

### Containers

| Component | One line | Key props |
|---|---|---|
| `Card` | Containment surface; with `onPress` it becomes a button with a state layer. | `variant?: "filled"(default) \| "elevated" \| "outlined"`, `onPress?`, `disabled?`, `children?` |
| `Chip` | Compact 32-pt tag: assist / filter (selectable) / input (removable) / suggestion. | `variant?: "assist"(default) \| "filter" \| "input" \| "suggestion"`, `label: string`, `icon?`, `selected?`, `onDelete?`, `deleteLabel?` (default `"Remove"`), `onPress?`, `disabled?` |
| `LinearProgress` | Linear indicator, determinate or indeterminate. | `value?: number` (0..1; omit for the loop), `height?` (4) |
| `CircularProgress` | Ring indicator, determinate or indeterminate. | `value?: number`, `size?` (48), `strokeWidth?` (4) |
| `WavyLinearProgress` | M3 Expressive indeterminate indicator: a wave travels along the track while its amplitude breathes (flattens/swells) with an eased pulse. Documented approximation — the official `LinearWavyProgressIndicator` page was never fetched (presence only, see `docs/expressive-matrix.md`). | `height?` (8 — taller than the straight bar's 4 so the wave fits), `amplitude?` (2.5), `wavelength?` (16), `color?` (reactive `md-primary`), `trackColor?` (`md-surface-container-highest`), `accessibilityLabel?` (default `"Loading"`), `class?`, `style?`, `testID?` |
| `CircularWavyProgress` | M3 Expressive indeterminate ring: a sine wave travels around the track while the amplitude breathes, on the same seamless cycle as the bar. Indeterminate by default (label only, no role — like `LoadingIndicator`); `indeterminate={false}` draws a determinate arc with the wave frozen (documented approximation — the official page was never fetched). | `size?` (48 — outer diameter), `amplitude?` (2.5), `waves?` (7), `strokeWidth?` (4), `value?` (0..1, determinate only), `color?` (reactive `md-primary`), `trackColor?` (`md-surface-container-highest`), `accessibilityLabel?` (default `"Loading"`), `class?`, `style?`, `testID?` |
| `LoadingIndicator` | Indeterminate shape-morphing loading indicator drawn on a `Canvas` (no role on purpose — it promises no determinate value). | `size?` (40), `color?` (reactive `md-primary`), `accessibilityLabel?` (default `"Loading"`), `class?`, `style?`, `testID?` |
| `ContainedLoadingIndicator` | The morphing shape inside a circular container with a track ring around it. | `size?` (56), `color?` (`md-primary`), `containerColor?` (`md-primary-container`), `trackColor?` (`md-surface-container-highest`), `accessibilityLabel?` (default `"Loading"`), `class?`, `style?`, `testID?` |
| `Badge` | 6-pt dot or count pill (caps at "99+") pinned to a child's top-right corner. | `count?`, `dot?`, `showZero?`, `children?` |
| `Divider` | 1-pt `md-outline-variant` rule. | `inset?` (indents 72 pt for list alignment) |

### Inputs

| Component | One line | Key props |
|---|---|---|
| `TextField` | Single-line field with floating label; outlined or filled; error + supporting text states. | `variant?: "outlined"(default) \| "filled"`, `label?`, `value: string`, `onChange?(next: string)`, `placeholder?`, `leadingIcon?`, `trailingIcon?`, `error?`, `supportingText?`, `disabled?`, `inputRef?: (node: YNode) => void` (call `node.focus()`/`blur()` for programmatic focus), `autoFocus?` |
| `SearchBar` | 56-pt pill query field with leading search icon and a clear button when non-empty. | `value: string`, `onChange?(next: string)`, `placeholder?`, `hint?` (elevated shadow) |
| `SearchView` | Expanded search surface behind a `SearchBar`: when `open`, a full-width bar (back-arrow button closes, transparent query input, clear button or a caller `trailing` element) above a caller-rendered results area in a `Scroll`; Escape and the back arrow close (keyboard dismissed first). Submitting reports `onSubmit(query)` and stays open — the caller decides. | `open: boolean` (controlled), `onOpenChange?(open)`, `query: string`, `onChange?(next: string)`, `placeholder?`, `results?: JSX.Element`, `trailing?: JSX.Element`, `onSubmit?(query)`, `class?`, `style?`, `testID?` |
| `DateRangePicker` | Docked month grid for a start→end range (same strict local-ISO date rules as `DatePicker`): start press → end press completes, earlier restarts, same day clears, complete → fresh start. | `start?`/`end?: string` (ISO), `onChange?(range: { start?, end? })`, `min?`, `max?`, `disabledDates?` (endpoints blocked; ranges may span), `startWeekday?: 0 \| 1`, `class?`, `style?`, `testID?` |
| `DatePicker` | Docked single-date month grid: month label + prev/next header (disabled at the `min`/`max` boundary months), weekday header, fixed 6-week grid (blank non-interactive slots outside the month); out-of-range and `disabledDates` days are inert, and navigating months never touches the selection. Strict local-ISO date rules shared with `DateRangePicker`. | `value?: string` (local ISO `"YYYY-MM-DD"`, `undefined` = none), `onChange?(iso: string \| undefined)` (day presses always produce a date), `min?`/`max?` (clamp navigation too), `disabledDates?`, `startWeekday?: 0 \| 1` (0 = Sunday default, 1 = Monday), `class?`, `style?`, `testID?` |
| `DatePickerDialog` | Modal date picker on the `Dialog` surface (scrim + `md-surface-container-high` card) around a local draft: day presses update the draft only — `value`/`onChange` see nothing until `confirm` commits it (an empty draft commits a clear); the draft re-seeds from `value` on reopen and is re-validated against the current constraints at confirm time; every close path dismisses the keyboard. | `open`, `onDismiss?` (scrim tap), `value?`/`onChange?` (ISO, committed only), `min?`/`max?`, `disabledDates?`, `startWeekday?: 0 \| 1`, `headline?` ("Select date"), `confirm?: { label, onPress }` (runs after the commit — close there), `class?`, `style?`, `testID?` |
| `TimeInput` | Text-input time field (the official input mode; **no clock dial**): two outlined hh/mm boxes — digits only, out-of-range input shows the error state, blur clamps + zero-pads; strict local 24h `HH:MM` values; 24h clock or 12h with an AM/PM segment; optional ±`minuteStep` steppers (wrap midnight). | `value?: string` (24h `"HH:MM"`, `undefined` = none), `onChange?(next: string \| undefined)` (valid or clear, never garbage), `variant?: 24(default) \| 12`, `minuteStep?` (1), `steppers?` (true), `disabled?`, `label?`, `accessibilityLabel?`, `error?`, `supportingText?`, `class?`, `style?`, `testID?` |
| `TimePickerDialog` | Modal draft + confirm picker around a `TimeInput` (DatePickerDialog semantics: draft seeded on open, confirm commits, `undefined` draft = clear) with quick-pick chips (Now / 09:00 / 12:00 / 18:00); scrim tap and Escape close, keyboard dismissed on every close path. Input-mode only — **no clock dial**. | `open`, `onDismiss?`, `value?`, `onChange?`, `variant?: 24 \| 12`, `minuteStep?`, `headline?` ("Select time"), `confirm?: { label, onPress }`, `class?`, `style?`, `testID?` |

### Navigation & lists

| Component | One line | Key props |
|---|---|---|
| `TopAppBar` | Top app bar in small (64) / medium (112) / large (152) heights. | `title: string`, `leading?: JSX.Element`, `actions?: JSX.Element[]`, `size?: "small"(default) \| "medium" \| "large"` |
| `NavigationBar` | Bottom destination bar for phones (3–5 items, 80 high). | `items: { id, label, icon: IconName }[]`, `value: string`, `onChange?(id: string)` |
| `NavigationRail` | Side destination rail for wide windows (3–7 items, 80 wide). | same items/value/onChange, plus `header?: JSX.Element` (e.g. a FAB) |
| `NavigationDrawer` | Destination drawer: `modal` (scrim + springed slide-in sheet) or `dismissible` (static inline dock). | `open: boolean` (modal only — dismissible renders unconditionally), `variant?: "modal"(default) \| "dismissible"`, `items`/`value`/`onChange` (like `NavigationBar`), `header?`/`footer?: JSX.Element`, `onDismiss?` (modal scrim tap), `width?` (300), `class?`, `style?`, `testID?` |
| `FloatingToolbar` | Contextual action pill: collapsed it is an icons-only FAB-like pill, expanded a labeled icon-over-label container; the whole morph is one native layout spring (`LayoutAnimation` — frames spring, labels fade in/out, the same route `ConnectedButtonGroup` documents). The selected item draws the pill indicator in both states, like `NavigationBar`. | `items: { id, label?, icon: IconName }[]`, `expanded: boolean` (controlled — the caller animates it, e.g. from a scroll-direction signal), `value?`/`onChange?(id)`, `onItemPress?(id)` (every enabled press — momentary actions), `direction?: "horizontal"(default) \| "vertical"`, `disabledIds?` (38% opacity, presses ignored), `class?`, `style?`, `testID?` (items get `<testID>-<id>`) |
| `Tabs` | Primary (default: icons, title-sm, h-16) or secondary (text-only, label-lg, h-12) tabs with a rounded indicator on the active tab. | `items: { id, label, icon?: IconName }[]`, `value: string`, `onChange?(id: string)`, `variant?: "primary"(default) \| "secondary"` |
| `List` | Grouping surface for rows. | `children?` (usually `ListItem`s and `<Divider />`s) |
| `ListItem` | Row with leading slot, headline (+ optional supporting line) and trailing slot. | `headline: string`, `supporting?`, `leading?`, `trailing?`, `onPress?`, `selected?`, `disabled?` |

### Overlays

All overlays are **in-tree** (`absolute` positioned). All but `Tooltip` and `RichTooltip` (long-press mode) take **caller-owned `open` state** — `Tooltip` manages its own visibility (long-press reveals, ~2 s auto-hide conceals), and `RichTooltip` does the same in its default `trigger: "longpress"` (3 s auto-hide; `trigger: "controlled"` + `open` otherwise) — see [Limitations](#limitations).

| Component | One line | Key props |
|---|---|---|
| `Dialog` | Modal card over a 50% scrim; scrim tap calls `onDismiss`. | `open: boolean`, `onDismiss?`, `icon?`, `headline: string`, `children?`, `confirm?/dismiss?: { label, onPress }` |
| `BottomSheet` | Modal sheet docked to the bottom with a drag handle; springs in (exit is not animated). | `open: boolean`, `onDismiss?`, `children?` |
| `Snackbar` | Inverse-surface toast; auto-dismisses (default 4000 ms) via `onDismiss`. | `open: boolean`, `message: string`, `actionLabel?`, `onAction?`, `onDismiss?`, `duration?` |
| `SnackbarHost` | Controlled queue over the Snackbar visuals: shows the oldest entries (one at a time, or `maxVisible` stacked), each with its own auto-dismiss timer; action press calls `onAction(id)` then `onDismiss(id)`. | `queue: { id, message, actionLabel?, duration? }[]`, `onDismiss?(id)` (remove the entry — the host never mutates the queue), `onAction?(id)`, `maxVisible?` (1), `class?`, `style?`, `testID?` |
| `Menu` / `MenuItem` | Anchored dropdown panel of 48-pt rows; wrap the trigger in a `relative` view. | `open: boolean`, `onDismiss?`, `align?: "bottom"(default) \| "top"`; items: `label`, `icon?: IconName`, `onPress?`, `selected?`, `disabled?` |
| `Tooltip` | Plain tooltip above wrapped content: long-press shows, auto-hides after 2 s. | `label: string`, `children?` |
| `RichTooltip` | Multi-line tooltip (`md-inverse-surface`, `rounded-md-md`) with an optional headline and a pressable action — the pill takes touches, unlike `Tooltip`. Long-press reveal + 3 s auto-hide, or `trigger: "controlled"`. | `text: string`, `headline?`, `action?: { label, onPress }` (pressable while shown, hides after), `trigger?: "longpress"(default) \| "controlled"`, `open?`, `onDismiss?`, `autoHideMs?` (3000), `children?`, `class?`, `style?`, `testID?` (pill `<testID>-tooltip`, action `<testID>-action`) |

The anchoring pattern for `Menu` (from `src/menu.tsx`):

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

All timing lives in `src/motion.ts` — presets are plain config objects you spread into nsh's animation APIs. Six springs (spatial = bouncy expressive scheme, effects = standard scheme; each fast/default/slow), six MD3 easings, and the full `DURATION` scale (`DURATION.short4` = 200 … `DURATION.extraLong4` = 1000).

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

**Adding an icon** (documented extension pattern in `src/icon.tsx`):

1. Add the name to the `IconName` union in `src/icon.tsx`.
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
| `progressbar` | `LinearProgress` / `CircularProgress` / `WavyLinearProgress` / `CircularWavyProgress` — determinate forms report the percentage; the indeterminate wavy loops carry only a label (no role), matching `LoadingIndicator` |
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

Touch targets: interactive roots are at least 40 pt (`IconButton`, `Checkbox`, `Radio`, `Switch` are 40×40) and grow toward 48 pt with `hitSlop` (e.g. the 32-pt chip uses `hitSlop` 8; xs/sm buttons use hitSlop 8/4; the slider's 44-pt track is full width).

Keyboard: overlay close paths (`Dialog`, `BottomSheet`, `Menu`, `FabMenu`, `SearchView`) call `Keyboard.dismiss()`, so a software keyboard never lingers over the revealed content. (`Tooltip`, `RichTooltip` and `Snackbar` involve no keyboard handling.)

**Known gap:** roles and states are set, but the library has not been verified with actual screen readers on every host platform.

## Limitations

Honest list — things the library does not do:

- **Text color alpha:** the `/N` color modifier is not supported for text color. Express text alpha with `opacity-*` classes (`text-md-on-surface opacity-38`), the way the library's own disabled states do. Background/container colors (`bg-md-scrim/50`, `active:bg-md-primary/10`) do support `/N`.
- **No dynamic color:** the scheme is the fixed baseline purple seed. Changing it means editing hex values in `theme.json` (light **and** dark) by hand.
- **Static large app bars:** `TopAppBar` medium/large render statically; the scroll-to-shrink morph of the expressive spec is not implemented.
- **Menu is wrapper-relative:** the panel positions itself against a `relative` parent, it is not a measured popup. The outside-tap catcher only covers 64 pt beyond the anchor; taps further away do not dismiss.
- **Overlays are in-tree:** `Dialog`, `BottomSheet`, `Snackbar` and `Tooltip` position themselves with `absolute` inside the view tree. Mount `Dialog`, `BottomSheet` and `Snackbar` in a full-size container (the app root works) so `inset-0` covers the screen; `Tooltip` and `RichTooltip` instead anchor above their own `relative` wrapper. `BottomSheet` animates its entrance only — the exit unmounts immediately.
- **Slider captures vertical drags:** the slider's pan responder claims the touch on the first pixel, so a drag started on a slider will not scroll a surrounding vertical `Scroll`.
- **Caller-owned open state:** `Dialog`, `BottomSheet`, `Snackbar`, `Menu`, `FabMenu` and `SearchView` render from the `open` prop you control; there is no imperative `show()` API. `Tooltip` — and `RichTooltip` in its default long-press mode — manage their visibility internally (long-press reveals, an auto-hide conceals); `RichTooltip` takes `trigger: "controlled"` + `open` when the caller should own it.
- **Animation cleanup is delegated to nsh's reactive disposal:** effects, timers and animated values (e.g. the loading button's spinner) are released when their component unmounts by the framework, not by the library; the test suite asserts press gating/recovery and a mount/unmount smoke, not resource-level leak detection.

## Commands

From the repo root (per `AGENTS.md`):

```sh
nsh check    # type check (TypeScript 7 native compiler)
nsh test     # headless tests
nsh dev      # run with hot reload on this system's native host
nsh build    # bundle and compile to QuickJS bytecode
nsh run      # run in a development host (--target for mobile/desktop/browser)
```

### Running the catalog app

`nsh dev` launches `App.tsx`, a thin `mount(App)` entry pointing at
`playground/shell.tsx`. The app is an m3.material.io-shaped catalog: the
registry is the single source of truth for navigation, index pages, detail
pages, coverage counts and placeholders. See
[`docs/catalog-rebuild.md`](docs/catalog-rebuild.md) for the design spec.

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

### Test layout

- `src/*.test.tsx` — per-family component suites; each opens the matching
  `playground/fixtures/<name>.tsx` screen.
- `src/library.test.tsx` — cross-family integration suite (picker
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
every file serially), or one file at a time with
`nsh test playground/App.test.tsx`.
