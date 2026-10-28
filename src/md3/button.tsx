/**
 * MD3 Expressive buttons for nsh: `Button` (5 variants × 5 expressive
 * sizes) and `IconButton` (4 variants, toggleable).
 *
 * Shapes, sizes and colors follow the MD3 Expressive button spec
 * (.agents/skills/material-3/references/component-catalog.md §Buttons,
 * §Icon Button):
 *
 * - Sizes (height × horizontal padding): xs 32/16, sm 40/24, md 56/32,
 *   lg 96/48, xl 136/64. xs/sm/md are full pills; lg/xl use the large
 *   (16) corner.
 * - Emphasis: filled > tonal > elevated > outlined > text.
 * - Elevation (audit elevation fix, mapping table §276): only the elevated
 *   variant carries a shadow — M3 Level 1, the dual key+ambient
 *   `ELEVATION.L1` (./tokens) applied as a `boxShadow` style; every other
 *   variant rests flat (Level 0).
 * - Press feedback = the true MD3 state layer (./tokens): the container's
 *   `on-*` content color layered at hover 8% / focus 12% / pressed 12% —
 *   contained variants (filled/tonal/elevated) draw an overlay View inside
 *   a `group` root (PATTERN A), transparent variants (outlined/text,
 *   standard icon button) tint their content color on the root (PATTERN B);
 *   the former `active:` tint approximations were replaced by it. The lg/xl
 *   press-corner morph is copied onto the overlay so the layer follows the
 *   shape shift — both transition it over 150ms (`transition-all`, which
 *   includes the shape group, styling.md). Disabled = `on-surface` 12% container / 38% content via
 *   `disabled:` classes (the nsh `disabled` prop also swallows presses).
 * - Android: native ripple via `android.ripple` (./tokens `rippleColor` —
 *   the variant's `on-*`/content color at the 12% pressed state-layer
 *   alpha); non-Android platforms ignore the `android` bag and keep the
 *   state layers.
 * - Icon buttons are 40×40 circular targets (hitSlop 4 keeps 48pt touch
 *   targets; buttons below 40 use a larger hitSlop). Icon-only buttons carry
 *   no text, so callers should name the action with `accessibilityLabel`.
 * - Labels scale with the container: xs/sm use `text-md-label-md` (12), md
 *   `text-md-label-lg` (14), and lg/xl step up the typescale to
 *   `text-md-title-lg` (22) and `text-md-headline-md` (28) — the catalog's
 *   §Buttons "Button Sizes (Expressive)" table gives container heights but no
 *   explicit type sizes for large buttons, so the next larger typescale roles
 *   are used. Each label's weight/tracking comes from its role's row in
 *   ./typography — only label-md/label-lg differ from the engine defaults
 *   (title-lg/headline-md are 400/0, so lg/xl labels carry no style).
 * - Loading (M3 Expressive loading button, `loading`): presses are gated
 *   like `disabled` (no `onPress`) and the leading icon slot swaps to an
 *   18pt indeterminate `CircularProgress` (./progress, 2.5 stroke) painted
 *   in the variant's content color: `md-on-primary` (filled),
 *   `md-on-secondary-container` (tonal), `md-primary`
 *   (elevated/outlined/text) — via that component's `color` prop, so there
 *   is a single ring animation implementation. The disabled colors do NOT
 *   apply and the label stays visible. Layout across idle↔loading: with an
 *   `icon` the swap is truly in place for ANY icon size — the icon stays
 *   mounted but hidden (`opacity-0`) so its element keeps sizing the slot,
 *   and the spinner is centered over it in an `absolute inset-0` overlay
 *   (zero width change, no shrink when the icon is larger than 18pt);
 *   without an icon the button widens by the 18pt spinner slot while
 *   loading (plus its `gap-2`).
 * - Loading accessibility: while loading the root View reports
 *   `accessibilityState` with `busy: true` — merged with `disabled: true`
 *   when both apply, and `disabled: true` alone when only `disabled` is
 *   set; when neither applies, no `accessibilityState` is passed (the
 *   View's own `disabled` prop carries that state).
 * - Expressive press shape: on lg/xl the corners MORPH to the exact pill
 *   radius (half the container height: 48px/68px — see BUTTON_SIZES for
 *   why not `rounded-md-full`) while pressed (`active:rounded-[…]`) with
 *   a light Expressive squash (`active:scale-[0.98]`): the swap is
 *   transitioned over 150ms (`transition-all duration-150` —
 *   shape/border-radius and transform are both nsh transition groups,
 *   styling.md; 150 = DURATION.short3, ./motion), and the state-layer
 *   overlay rides the same morph via its own `transition-all` so the
 *   layer follows the shift. xs/sm/md are already pills, so nothing
 *   changes there. Easing note: nsh's Tailwind subset has NO `ease-*`
 *   classes except `ease-initial`, so the morph runs on the engine's
 *   default curve (cubic-bezier(0, 0, 0.2, 1), verified at runtime); an
 *   explicit curve would need an inline `transitionTimingFunction` and
 *   would apply to the squash too.
 *
 * Icons are caller-provided elements (typically `<Icon name="…" />` from
 * ./icon); give contained variants an explicit `color` matching the
 * variant's `on-*` token, since the icon draws its own color.
 */

import type { JSX } from "nsh";
import { Text, token, View } from "nsh";

import { CircularProgress } from "./progress";
import { ELEVATION, rippleColor, type RippleContentToken } from "./tokens";
import { TYPESCALE, typeStyle, type TypeRow } from "./typography";

export type ButtonVariant = "filled" | "tonal" | "outlined" | "text" | "elevated";
export type ButtonSize = "xs" | "sm" | "md" | "lg" | "xl";

export interface ButtonProps {
  /** Visual emphasis: "filled" (default) > "tonal" > "elevated" > "outlined" > "text". */
  variant?: ButtonVariant;
  /** Expressive size: xs 32, sm 40, md 56 (default), lg 96, xl 136 high. */
  size?: ButtonSize;
  /** Label text (rendered unless `children` is given). */
  label?: string;
  /** Custom content; overrides `label`. */
  children?: JSX.Element;
  /** Leading icon element (typically `<Icon name="…" size={…} />`). */
  icon?: JSX.Element;
  /** Trailing icon element. */
  trailingIcon?: JSX.Element;
  /** Ignores presses and applies the disabled container/content colors. */
  disabled?: boolean;
  /** Shows an 18pt indeterminate `CircularProgress` in the leading icon slot
   * and gates presses (like `disabled`) — while keeping the variant's own
   * colors and the label visible. With an `icon` the swap is truly in place
   * for any icon size: the icon stays mounted but hidden and the spinner
   * overlays its slot (no width change); without one the button widens by
   * the 18pt spinner slot while loading. Reports `accessibilityState.busy`. */
  loading?: boolean;
  /** Stretch to the parent's width instead of hugging the content. */
  fullWidth?: boolean;
  onPress?: () => void;
  /** Extra classes, merged after the component's own (can override). */
  class?: string;
  /** Extra style, merged over the component's own. */
  style?: any;
  testID?: string;
}

/** Height / horizontal padding / label style / corners per expressive size.
 * `pressCorner` is the pressed shape (`active:` classes): lg/xl morph to
 * the exact pill radius — **half the container height** (96/2=48,
 * 136/2=68; arbitrary values take CSS units per the tailwind tests).
 * NOT `rounded-md-full`: its 9999px interpolates numerically and the
 * renderer clamps at draw to half the box, so the corner would read as
 * full ~0.3% into the 150ms transition — an instant jump, no visible
 * morph. `pressMotion` carries the lg/xl press transition —
 * `transition-all` (shape = border-radius and transform are both nsh
 * transition groups, styling.md) over `duration-150` (= DURATION.short3,
 * ./motion; the class is a literal, like the state layers), easing on
 * the engine default (cubic-bezier(0, 0, 0.2, 1); nsh's Tailwind subset
 * has no `ease-*` classes besides `ease-initial`) — plus the light
 * Expressive squash (`active:scale-[0.98]`, Expressive press feedback).
 * xs/sm/md are already pills with no press shape change, so they stay
 * instant/no-op. */
const BUTTON_SIZES: Record<
  ButtonSize,
  { height: string; padding: string; label: string; corner: string; pressCorner: string; pressMotion: string; hitSlop: number }
> = {
  xs: { height: "h-8", padding: "px-4", label: "text-md-label-md", corner: "rounded-md-full", pressCorner: "", pressMotion: "", hitSlop: 8 },
  sm: { height: "h-10", padding: "px-6", label: "text-md-label-md", corner: "rounded-md-full", pressCorner: "", pressMotion: "", hitSlop: 4 },
  md: { height: "h-14", padding: "px-8", label: "text-md-label-lg", corner: "rounded-md-full", pressCorner: "", pressMotion: "", hitSlop: 0 },
  lg: { height: "h-24", padding: "px-12", label: "text-md-title-lg", corner: "rounded-md-lg", pressCorner: "active:rounded-[48px]", pressMotion: "transition-all duration-150 active:scale-[0.98]", hitSlop: 0 },
  xl: { height: "h-34", padding: "px-16", label: "text-md-headline-md", corner: "rounded-md-lg", pressCorner: "active:rounded-[68px]", pressMotion: "transition-all duration-150 active:scale-[0.98]", hitSlop: 0 },
};

/** The label role's weight/tracking row (./typography), keyed like `label`
 * above. lg/xl are absent: their title-lg/headline-md rows are 400/0 — the
 * engine defaults — so those labels need no style. */
const BUTTON_LABEL_TYPE: Partial<Record<ButtonSize, TypeRow>> = {
  xs: { ...TYPESCALE.labelMd },
  sm: { ...TYPESCALE.labelMd },
  md: { ...TYPESCALE.labelLg },
};

/** Container styles (with disabled state), label color, and — for the
 * contained variants — the state-layer overlay's classes (PATTERN A
 * in ./tokens: the container's `on-*` token at hover 8% / focus 12% /
 * pressed 12%; `duration-150` = DURATION.short3, literal). The overlay
 * transitions with `transition-all`, not `transition-colors`: the shape
 * group (border-radius; styling.md) is included so the copied lg/xl
 * press-corner morph (pressCorner) follows the root's 150ms morph instead
 * of snapping out of step. The transparent outlined/text variants have no
 * overlay: they tint their `md-primary` content color on the root instead
 * (PATTERN B). */
const BUTTON_VARIANTS: Record<
  ButtonVariant,
  { container: string; content: string; overlay?: string; shadow?: string; ripple: RippleContentToken }
> = {
  filled: {
    container: "bg-md-primary disabled:bg-md-on-surface/12",
    content: "text-md-on-primary",
    ripple: "md-on-primary",
    overlay:
      "bg-md-on-primary/0 transition-all duration-150 group-hover:bg-md-on-primary/8 group-focus:bg-md-on-primary/12 group-active:bg-md-on-primary/12",
  },
  tonal: {
    container: "bg-md-secondary-container disabled:bg-md-on-surface/12",
    content: "text-md-on-secondary-container",
    ripple: "md-on-secondary-container",
    overlay:
      "bg-md-on-secondary-container/0 transition-all duration-150 group-hover:bg-md-on-secondary-container/8 group-focus:bg-md-on-secondary-container/12 group-active:bg-md-on-secondary-container/12",
  },
  outlined: {
    container:
      "border border-md-outline hover:bg-md-primary/8 focus:bg-md-primary/12 active:bg-md-primary/12 disabled:border-md-on-surface/12",
    content: "text-md-primary",
    ripple: "md-primary",
  },
  text: {
    container: "hover:bg-md-primary/8 focus:bg-md-primary/12 active:bg-md-primary/12",
    content: "text-md-primary",
    ripple: "md-primary",
  },
  elevated: {
    // Elevation (mapping table §276, L1 row): the elevated button rests at
    // M3 Level 1 — the dual key+ambient ELEVATION.L1 shadow (./tokens),
    // applied as a `boxShadow` style on the root, replacing the old
    // `shadow-sm` Tailwind approximation. Other variants: Level 0, flat.
    container: "bg-md-surface-container-low disabled:bg-md-on-surface/12",
    content: "text-md-primary",
    ripple: "md-primary",
    shadow: ELEVATION.L1,
    overlay:
      "bg-md-primary/0 transition-all duration-150 group-hover:bg-md-primary/8 group-focus:bg-md-primary/12 group-active:bg-md-primary/12",
  },
};

/** Disabled content is on-surface at 38% opacity for every variant. */
const DISABLED_CONTENT = "text-md-on-surface opacity-38";

/** The leading slot while loading. With an `icon`: the icon stays MOUNTED
 * but hidden (`opacity-0`), so its element keeps sizing the slot exactly as
 * when idle, and the spinner is centered over it from an `absolute inset-0`
 * overlay — an in-place swap for ANY icon size (an icon larger than the
 * spinner no longer shrinks the slot when loading starts, since the spinner
 * takes no layout space). Without an icon the spinner is the slot itself,
 * so the button widens by 18pt (plus the row's gap) while loading — that
 * widening is documented behavior. */
function LoadingSlot(props: { icon?: JSX.Element; spinner: JSX.Element }) {
  if (!props.icon) return props.spinner;
  return (
    <View class="relative shrink-0">
      <View class="opacity-0">{props.icon}</View>
      <View class="absolute inset-0 items-center justify-center">
        {props.spinner}
      </View>
    </View>
  );
}

/** The loading spinner's color per variant: the container's `on-*` content
 * color where the container is colored (filled, tonal), `md-primary` where
 * the content already is (elevated, outlined, text). */
function loadingSpinnerColor(variant: ButtonVariant): string {
  switch (variant) {
    case "filled":
      return token("md-on-primary");
    case "tonal":
      return token("md-on-secondary-container");
    default:
      return token("md-primary");
  }
}

/** The primary action buttons of MD3: filled, tonal, elevated, outlined and text. */
export function Button(props: ButtonProps) {
  return (
    <View
      role="button"
      disabled={props.disabled}
      accessibilityState={
        props.loading || props.disabled
          ? {
              ...(props.loading ? { busy: true } : {}),
              ...(props.disabled ? { disabled: true } : {}),
            }
          : undefined
      }
      onPress={
        props.disabled || props.loading ? undefined : props.onPress
      }
      hitSlop={BUTTON_SIZES[props.size ?? "md"].hitSlop || undefined}
      testID={props.testID}
      android={{ ripple: { color: rippleColor(BUTTON_VARIANTS[props.variant ?? "filled"].ripple), foreground: true } }}
      class={
        `${BUTTON_SIZES[props.size ?? "md"].height} ${BUTTON_SIZES[props.size ?? "md"].padding} ` +
        `group relative ` +
        `${BUTTON_SIZES[props.size ?? "md"].corner} ${BUTTON_SIZES[props.size ?? "md"].pressCorner} ` +
        // Expressive press motion (BUTTON_SIZES.pressMotion): the lg/xl
        // corner morph + squash ease over 150ms instead of snapping
        // (M3 Expressive press shape shift; see the Record's doc comment).
        `${BUTTON_SIZES[props.size ?? "md"].pressMotion} ` +
        `flex-row items-center justify-center gap-2 ` +
        `${props.fullWidth ? "w-full" : "self-start"} ` +
        `${BUTTON_VARIANTS[props.variant ?? "filled"].container} ` +
        `${props.class ?? ""}`
      }
      // Elevated variant carries the M3 Level 1 dual shadow (see
      // BUTTON_VARIANTS.elevated.shadow; mapping table §276, L1 row).
      style={
        [
          ...(BUTTON_VARIANTS[props.variant ?? "filled"].shadow
            ? [{ boxShadow: BUTTON_VARIANTS[props.variant ?? "filled"].shadow }]
            : []),
          props.style,
        ]
      }
    >
      {/* State layer (PATTERN A, ./tokens) — first child, under the content. */}
      {BUTTON_VARIANTS[props.variant ?? "filled"].overlay ? (
        <View
          accessibilityElementsHidden
          class={`absolute inset-0 ${BUTTON_SIZES[props.size ?? "md"].corner} ${BUTTON_SIZES[props.size ?? "md"].pressCorner} ${BUTTON_VARIANTS[props.variant ?? "filled"].overlay}`}
        />
      ) : null}
      {props.loading ? (
        <LoadingSlot
          icon={props.icon}
          spinner={
            <CircularProgress
              size={18}
              strokeWidth={2.5}
              color={loadingSpinnerColor(props.variant ?? "filled")}
            />
          }
        />
      ) : (
        props.icon
      )}
      {props.children ??
        (props.label != null ? (
          <Text
            class={
              `${BUTTON_SIZES[props.size ?? "md"].label} ` +
              `${props.disabled ? DISABLED_CONTENT : BUTTON_VARIANTS[props.variant ?? "filled"].content}`
            }
            style={typeStyle(BUTTON_LABEL_TYPE[props.size ?? "md"])}
          >
            {props.label}
          </Text>
        ) : null)}
      {props.trailingIcon}
    </View>
  );
}

export type IconButtonVariant = "standard" | "filled" | "tonal" | "outlined";

export interface IconButtonProps {
  /** "standard" (icon only), "filled", "tonal" or "outlined" (contained). */
  variant?: IconButtonVariant;
  /** The icon element (typically `<Icon name="…" />`); color it to match the state. */
  icon: JSX.Element;
  /** What screen readers read. Icon-only buttons have no text, so callers
   * should always label them (no default is provided). */
  accessibilityLabel?: string;
  /** Toggle state: selected containers/colors per the MD3 icon button spec. */
  selected?: boolean;
  disabled?: boolean;
  onPress?: () => void;
  class?: string;
  style?: any;
  testID?: string;
}

/** Colors per variant and toggle state (selected overrides unselected).
 * Press feedback is the MD3 state layer (./tokens): the contained variants
 * (filled/tonal/outlined) draw their `on-*` overlay inside a `group` root
 * (PATTERN A); the transparent standard variant tints its content color on
 * the root (PATTERN B). Every variant keeps its expressive squash
 * (`active:scale-90`) on top of the layer. `ripple` is the state the
 * Android native ripple draws in — the same `on-*`/content token the
 * variant's state layer uses (./tokens rippleColor). */
function iconButtonClasses(
  variant: IconButtonVariant,
  selected: boolean,
): { root: string; overlay?: string; ripple: RippleContentToken } {
  switch (variant) {
    case "standard":
      return selected
        ? { root: "text-md-primary active:scale-90 hover:bg-md-primary/8 focus:bg-md-primary/12 active:bg-md-primary/12", ripple: "md-primary" }
        : { root: "text-md-on-surface-variant active:scale-90 hover:bg-md-on-surface-variant/8 focus:bg-md-on-surface-variant/12 active:bg-md-on-surface-variant/12", ripple: "md-on-surface-variant" };
    case "filled":
      return selected
        ? {
            root: "bg-md-primary text-md-on-primary active:scale-90",
            ripple: "md-on-primary",
            overlay:
              "bg-md-on-primary/0 transition-colors duration-150 group-hover:bg-md-on-primary/8 group-focus:bg-md-on-primary/12 group-active:bg-md-on-primary/12",
          }
        : {
            root: "bg-md-surface-container-highest text-md-primary active:scale-90",
            ripple: "md-primary",
            overlay:
              "bg-md-primary/0 transition-colors duration-150 group-hover:bg-md-primary/8 group-focus:bg-md-primary/12 group-active:bg-md-primary/12",
          };
    case "tonal":
      return selected
        ? {
            root: "bg-md-secondary-container text-md-on-secondary-container active:scale-90",
            ripple: "md-on-secondary-container",
            overlay:
              "bg-md-on-secondary-container/0 transition-colors duration-150 group-hover:bg-md-on-secondary-container/8 group-focus:bg-md-on-secondary-container/12 group-active:bg-md-on-secondary-container/12",
          }
        : {
            root: "bg-md-surface-container-highest text-md-on-surface-variant active:scale-90",
            ripple: "md-on-surface-variant",
            overlay:
              "bg-md-on-surface-variant/0 transition-colors duration-150 group-hover:bg-md-on-surface-variant/8 group-focus:bg-md-on-surface-variant/12 group-active:bg-md-on-surface-variant/12",
          };
    case "outlined":
      return selected
        ? {
            root: "border border-md-inverse-surface bg-md-inverse-surface text-md-inverse-on-surface active:scale-90",
            ripple: "md-inverse-on-surface",
            overlay:
              "bg-md-inverse-on-surface/0 transition-colors duration-150 group-hover:bg-md-inverse-on-surface/8 group-focus:bg-md-inverse-on-surface/12 group-active:bg-md-inverse-on-surface/12",
          }
        : {
            root: "border border-md-outline text-md-on-surface-variant active:scale-90",
            ripple: "md-on-surface-variant",
            overlay:
              "bg-md-on-surface-variant/0 transition-colors duration-150 group-hover:bg-md-on-surface-variant/8 group-focus:bg-md-on-surface-variant/12 group-active:bg-md-on-surface-variant/12",
          };
  }
}

/** A 40×40 circular icon-only press target, optionally toggleable. Label it
 * with `accessibilityLabel` (icon-only buttons are silent to screen readers
 * otherwise). */
export function IconButton(props: IconButtonProps) {
  const classes = iconButtonClasses(props.variant ?? "standard", props.selected ?? false);
  return (
    <View
      role="button"
      disabled={props.disabled}
      onPress={props.disabled ? undefined : props.onPress}
      hitSlop={4}
      accessibilityLabel={props.accessibilityLabel}
      accessibilityState={
        props.selected !== undefined ? { selected: props.selected } : undefined
      }
      testID={props.testID}
      android={{ ripple: { color: rippleColor(classes.ripple), foreground: true } }}
      class={
        `group relative h-10 w-10 rounded-md-full items-center justify-center ` +
        `${classes.root} disabled:opacity-38 ${props.class ?? ""}`
      }
      style={props.style}
    >
      {/* State layer (PATTERN A, ./tokens) — first child, under the icon. */}
      {classes.overlay ? (
        <View
          accessibilityElementsHidden
          class={`absolute inset-0 rounded-md-full ${classes.overlay}`}
        />
      ) : null}
      {props.icon}
    </View>
  );
}
