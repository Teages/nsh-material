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
 * - Press feedback = state layer approximated with `active:` tints of the
 *   same token; disabled = `on-surface` 12% container / 38% content via
 *   `disabled:` classes (the nsh `disabled` prop also swallows presses).
 * - Icon buttons are 40×40 circular targets (hitSlop 4 keeps 48pt touch
 *   targets; buttons below 40 use a larger hitSlop). Icon-only buttons carry
 *   no text, so callers should name the action with `accessibilityLabel`.
 * - Labels scale with the container: xs/sm use `text-md-label-md` (12), md
 *   `text-md-label-lg` (14), and lg/xl step up the typescale to
 *   `text-md-title-lg` (22) and `text-md-headline-md` (28) — the catalog's
 *   §Buttons "Button Sizes (Expressive)" table gives container heights but no
 *   explicit type sizes for large buttons, so the next larger typescale roles
 *   are used.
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
 * - Expressive press shape: on lg/xl the corners swap to the full pill as
 *   an INSTANT class swap while pressed (`active:rounded-md-full`); xs/sm
 *   /md are already pills, so nothing changes.
 *
 * Icons are caller-provided elements (typically `<Icon name="…" />` from
 * ./icon); give contained variants an explicit `color` matching the
 * variant's `on-*` token, since the icon draws its own color.
 */

import type { JSX } from "nsh";
import { Text, token, View } from "nsh";

import { CircularProgress } from "./progress";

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
 * `pressCorner` is the pressed shape, applied as an instant class swap: lg
 * /xl swap to the full pill (the M3 Expressive shape shift); xs/sm/md are
 * already pills, so no change. */
const BUTTON_SIZES: Record<
  ButtonSize,
  { height: string; padding: string; label: string; corner: string; pressCorner: string; hitSlop: number }
> = {
  xs: { height: "h-8", padding: "px-4", label: "text-md-label-md", corner: "rounded-md-full", pressCorner: "", hitSlop: 8 },
  sm: { height: "h-10", padding: "px-6", label: "text-md-label-md", corner: "rounded-md-full", pressCorner: "", hitSlop: 4 },
  md: { height: "h-14", padding: "px-8", label: "text-md-label-lg", corner: "rounded-md-full", pressCorner: "", hitSlop: 0 },
  lg: { height: "h-24", padding: "px-12", label: "text-md-title-lg", corner: "rounded-md-lg", pressCorner: "active:rounded-md-full", hitSlop: 0 },
  xl: { height: "h-34", padding: "px-16", label: "text-md-headline-md", corner: "rounded-md-lg", pressCorner: "active:rounded-md-full", hitSlop: 0 },
};

/** Container styles (with press + disabled states) and label color per variant. */
const BUTTON_VARIANTS: Record<ButtonVariant, { container: string; content: string }> = {
  filled: {
    container: "bg-md-primary active:bg-md-primary/90 disabled:bg-md-on-surface/12",
    content: "text-md-on-primary",
  },
  tonal: {
    container:
      "bg-md-secondary-container active:bg-md-secondary-container/80 disabled:bg-md-on-surface/12",
    content: "text-md-on-secondary-container",
  },
  outlined: {
    container:
      "border border-md-outline active:bg-md-primary/10 disabled:border-md-on-surface/12",
    content: "text-md-primary",
  },
  text: {
    container: "active:bg-md-primary/10",
    content: "text-md-primary",
  },
  elevated: {
    container:
      "bg-md-surface-container-low shadow-sm active:bg-md-surface-container disabled:bg-md-on-surface/12",
    content: "text-md-primary",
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
      class={
        `${BUTTON_SIZES[props.size ?? "md"].height} ${BUTTON_SIZES[props.size ?? "md"].padding} ` +
        `${BUTTON_SIZES[props.size ?? "md"].corner} ${BUTTON_SIZES[props.size ?? "md"].pressCorner} ` +
        `flex-row items-center justify-center gap-2 ` +
        `${props.fullWidth ? "w-full" : "self-start"} ` +
        `${BUTTON_VARIANTS[props.variant ?? "filled"].container} ` +
        `${props.class ?? ""}`
      }
      style={props.style}
    >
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
              `${BUTTON_SIZES[props.size ?? "md"].label} font-medium tracking-wide ` +
              `${props.disabled ? DISABLED_CONTENT : BUTTON_VARIANTS[props.variant ?? "filled"].content}`
            }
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
 * Every variant presses with a subtle expressive squash (`active:scale-90`)
 * on top of its opacity state layer. */
function iconButtonClasses(variant: IconButtonVariant, selected: boolean): string {
  const press = selected ? "active:scale-90 active:opacity-90" : "active:scale-90 active:opacity-80";
  switch (variant) {
    case "standard":
      return selected
        ? `text-md-primary ${press}`
        : `text-md-on-surface-variant ${press}`;
    case "filled":
      return selected
        ? `bg-md-primary text-md-on-primary ${press}`
        : `bg-md-surface-container-highest text-md-primary ${press}`;
    case "tonal":
      return selected
        ? `bg-md-secondary-container text-md-on-secondary-container ${press}`
        : `bg-md-surface-container-highest text-md-on-surface-variant ${press}`;
    case "outlined":
      return selected
        ? `border border-md-inverse-surface bg-md-inverse-surface text-md-inverse-on-surface active:scale-90 active:opacity-90`
        : `border border-md-outline text-md-on-surface-variant ${press}`;
  }
}

/** A 40×40 circular icon-only press target, optionally toggleable. Label it
 * with `accessibilityLabel` (icon-only buttons are silent to screen readers
 * otherwise). */
export function IconButton(props: IconButtonProps) {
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
      class={
        `h-10 w-10 rounded-md-full items-center justify-center ` +
        `${iconButtonClasses(props.variant ?? "standard", props.selected ?? false)} ` +
        `disabled:opacity-38 ${props.class ?? ""}`
      }
      style={props.style}
    >
      {props.icon}
    </View>
  );
}
