/**
 * MD3 Expressive split button for nsh: `SplitButton` — a joined pill with a
 * leading action and a trailing menu toggle whose chevron rotates open
 * (matrix §SplitButton).
 *
 * Official Compose counterpart (fetched, developer.android.com/reference/
 * kotlin/androidx/compose/material3/SplitButtonLayout.composable):
 * `SplitButtonLayout(leadingButton, trailingButton, modifier,
 * spacing = SplitButtonDefaults.Spacing)` — the leading button is the
 * primary action; the trailing one is a contextually related secondary
 * (an arrow that rotates when expanded); `SplitButtonShapes`/
 * `SplitButtonDefaults` complete the set.
 *
 * DEVIATION from the official layout: Compose places the two buttons side
 * by side with `SplitButtonDefaults.Spacing` between them; this component
 * JOINS them into one rounded container with a hairline divider (the brief's
 * connected treatment, matching the md-web split-button look). Segments are
 * composed Views styled after button.tsx's variant/size tables (same
 * classes) rather than `Button` elements, because the joined pill needs
 * square joining corners under the shared `overflow-hidden` frame — a
 * self-rounded `Button` would notch the divider junction.
 *
 * APPROXIMATIONS (vs the official spec):
 * - The chevron rotates 180° with SPRING_FAST_SPATIAL (./motion) when the
 *   menu opens; the official rotation spring is not captured in the fetched
 *   reference, so the expressive fast spatial preset is used.
 * - The divider color has no official token: filled/tonal use the container's
 *   `on-*` token at 20%, outlined uses `md-outline`; while disabled all
 *   variants use `md-on-surface/12`.
 * - The attached menu reuses ./menu (Menu/MenuItem) anchored inside the
 *   component's own relative wrapper, per that file's documented pattern;
 *   selecting an item closes the menu and reports `onChange(id)`. Compose
 *   leaves the popup wiring to the caller.
 * - The trailing toggle has no text, so it reports the fixed
 *   `accessibilityLabel` "More options" plus `accessibilityState.expanded`.
 *
 * Variants: filled (default) / tonal / outlined. Sizes: sm 40 / md 56 high;
 * the trailing segment is 40 wide in both (IconButton-like). Press feedback
 * is the MD3 state layer (./tokens): the leading segment follows its
 * variant like Button (filled/tonal draw an `on-*` overlay, PATTERN A;
 * outlined tints `md-primary` on the root, PATTERN B), and the trailing
 * toggle tints the variant's content color on the root (PATTERN B — it
 * previously had no press feedback at all). Android: native ripple via
 * `android.ripple` (./tokens `rippleColor` — the variant's content color
 * at the 12% pressed state-layer alpha, both segments); non-Android
 * platforms ignore the `android` bag and keep the state layers.
 */

import { Animated, createMotion, effect, signal, Text, token, View } from "nsh";
import { Icon } from "./icon";
import type { IconName } from "./icon";
import type { MenuAlign } from "./menu";
import { Menu, MenuItem } from "./menu";
import { SPRING_FAST_SPATIAL } from "./motion";
import { rippleColor } from "./tokens";
import { TYPESCALE, typeStyle, type TypeRow } from "./typography";

export type SplitButtonVariant = "filled" | "tonal" | "outlined";
export type SplitButtonSize = "sm" | "md";

export interface SplitButtonItem {
  id: string;
  label: string;
  /** Optional leading icon of the menu row (`IconName`). */
  icon?: IconName;
}

export interface SplitButtonProps {
  /** The leading action's label. */
  label: string;
  /** The attached menu's entries, in order. */
  items: SplitButtonItem[];
  /** Called when the leading action is pressed. */
  onAction?: () => void;
  /** Called with a menu item's id when it is selected (the menu closes). */
  onChange?: (id: string) => void;
  /** "filled" (default), "tonal" or "outlined". */
  variant?: SplitButtonVariant;
  /** "sm" (40 high) or "md" (56 high, default). */
  size?: SplitButtonSize;
  /** Disables both segments (the menu can no longer be opened). */
  disabled?: boolean;
  /** Which edge of the button the attached menu hangs from: "bottom"
   * (default, below) or "top" (above) — Menu's `align`, exposed because the
   * button often sits inside scrollable content where a downward panel
   * could clip at the scroll viewport. */
  menuAlign?: MenuAlign;
  /** Extra classes, merged after the component's own (can override). */
  class?: string;
  /** Extra style, merged over the component's own. */
  style?: any;
  /** Test id: the leading segment gets `<testID>-action`, the trailing
   * toggle `<testID>-menu`, the panel `<testID>-panel` and each menu item
   * `<testID>-item-<id>`. */
  testID?: string;
}

/** Height / leading padding / label style / chevron size per size. The
 * trailing segment is 40 wide at both sizes (IconButton-like target). */
const SPLIT_SIZES: Record<
  SplitButtonSize,
  { height: string; padding: string; label: string; chevron: number }
> = {
  sm: { height: "h-10", padding: "px-6", label: "text-md-label-md", chevron: 20 },
  md: { height: "h-14", padding: "px-8", label: "text-md-label-lg", chevron: 24 },
};

/** The label role's weight/tracking row (./typography), keyed like `label`
 * above. */
const SPLIT_LABEL_TYPE: Record<SplitButtonSize, TypeRow> = {
  sm: { ...TYPESCALE.labelMd },
  md: { ...TYPESCALE.labelLg },
};

/** The content icon tokens a split-button variant can use. */
type SplitButtonIconToken = "md-on-primary" | "md-on-secondary-container" | "md-primary";

/** Container (with disabled state), content color, icon token, divider and
 * frame treatment per variant — the filled/tonal/outlined rows mirror
 * button.tsx's tables. `overlay` is the leading segment's state-layer color
 * classes (PATTERN A in ./tokens; empty for the transparent outlined
 * variant, which tints `md-primary` on the root instead — PATTERN B), and
 * `trailLayer` is the trailing toggle's PATTERN B root tint of the
 * variant's content color (hover 8% / focus 12% / pressed 12%;
 * `duration-150` = DURATION.short3, literal). */
const SPLIT_VARIANTS: Record<
  SplitButtonVariant,
  {
    container: string;
    content: string;
    icon: SplitButtonIconToken;
    divider: string;
    frame: string;
    overlay: string;
    trailLayer: string;
  }
> = {
  filled: {
    container: "bg-md-primary disabled:bg-md-on-surface/12",
    content: "text-md-on-primary",
    icon: "md-on-primary",
    divider: "bg-md-on-primary/20",
    frame: "",
    overlay:
      "bg-md-on-primary/0 transition-colors duration-150 group-hover:bg-md-on-primary/8 group-focus:bg-md-on-primary/12 group-active:bg-md-on-primary/12",
    trailLayer: "hover:bg-md-on-primary/8 focus:bg-md-on-primary/12 active:bg-md-on-primary/12",
  },
  tonal: {
    container: "bg-md-secondary-container disabled:bg-md-on-surface/12",
    content: "text-md-on-secondary-container",
    icon: "md-on-secondary-container",
    divider: "bg-md-on-secondary-container/20",
    frame: "",
    overlay:
      "bg-md-on-secondary-container/0 transition-colors duration-150 group-hover:bg-md-on-secondary-container/8 group-focus:bg-md-on-secondary-container/12 group-active:bg-md-on-secondary-container/12",
    trailLayer:
      "hover:bg-md-on-secondary-container/8 focus:bg-md-on-secondary-container/12 active:bg-md-on-secondary-container/12",
  },
  outlined: {
    container: "hover:bg-md-primary/8 focus:bg-md-primary/12 active:bg-md-primary/12",
    content: "text-md-primary",
    icon: "md-primary",
    divider: "bg-md-outline",
    frame: "border border-md-outline disabled:border-md-on-surface/12",
    overlay: "",
    trailLayer: "hover:bg-md-primary/8 focus:bg-md-primary/12 active:bg-md-primary/12",
  },
};

/** Disabled content is on-surface at 38% opacity for every variant. */
const DISABLED_CONTENT = "text-md-on-surface opacity-38";

/** A joined action + menu-toggle button (see the header for the official
 * counterpart and the deviations). */
export function SplitButton(props: SplitButtonProps) {
  const open = signal(false);
  // Reactive: closures, not captured rows, so later `variant` / `size`
  // prop changes restyle the button (a const would keep the first pair).
  const variant = () => SPLIT_VARIANTS[props.variant ?? "filled"];
  const size = () => SPLIT_SIZES[props.size ?? "md"];

  // The chevron: 180° when the menu is open, springed per the expressive
  // fast spatial preset (approximation — see header).
  const chevron = createMotion();
  effect(() => {
    Animated.spring(chevron.rotate, {
      toValue: open() ? 180 : 0,
      ...SPRING_FAST_SPATIAL,
    }).start();
  });

  return (
    <View class={`relative self-start ${props.class ?? ""}`} style={props.style}>
      <View
        class={`flex-row items-stretch overflow-hidden rounded-md-full ${variant().frame}`}
      >
        {/* Leading action */}
        <View
          role="button"
          disabled={props.disabled}
          testID={props.testID ? `${props.testID}-action` : undefined}
          onPress={props.disabled ? undefined : props.onAction}
          class={
            `${size().height} ${size().padding} group relative flex-row items-center justify-center gap-2 ` +
            `${variant().container}`
          }
          android={{ ripple: { color: rippleColor(variant().icon), foreground: true } }}
        >
          {/* State layer (PATTERN A, ./tokens) — first child, under the label. */}
          {variant().overlay !== "" ? (
            <View
              accessibilityElementsHidden
              class={`absolute inset-0 ${variant().overlay}`}
            />
          ) : null}
          <Text
            class={`${size().label} ${
              props.disabled ? DISABLED_CONTENT : variant().content
            }`}
            style={typeStyle(SPLIT_LABEL_TYPE[props.size ?? "md"])}
          >
            {props.label}
          </Text>
        </View>

        {/* Hairline divider between the segments */}
        <View
          class={`w-px ${props.disabled ? "bg-md-on-surface/12" : variant().divider}`}
        />

        {/* Trailing menu toggle */}
        <View
          role="button"
          disabled={props.disabled}
          accessibilityLabel="More options"
          accessibilityState={{ expanded: open(), disabled: props.disabled }}
          testID={props.testID ? `${props.testID}-menu` : undefined}
          onPress={props.disabled ? undefined : () => open.update((v) => !v)}
          class={`${size().height} w-10 items-center justify-center ${variant().container} ${variant().trailLayer}`}
          android={{ ripple: { color: rippleColor(variant().icon), foreground: true } }}
        >
          <View style={chevron.style}>
            <Icon
              name="expand-more"
              size={size().chevron}
              color={
                props.disabled ? token("md-on-surface") : token(variant().icon)
              }
            />
          </View>
        </View>
      </View>

      {/* Attached menu, anchored to the wrapper (menu.tsx's documented
          pattern); selecting an item closes and reports. */}
      <Menu
        open={open()}
        onDismiss={() => open.set(false)}
        align={props.menuAlign}
        testID={props.testID ? `${props.testID}-panel` : undefined}
      >
        <Each of={props.items} key={(item) => item.id}>
          {(item) => (
            <MenuItem
              label={item().label}
              icon={item().icon}
              testID={props.testID ? `${props.testID}-item-${item().id}` : undefined}
              onPress={() => {
                open.set(false);
                props.onChange?.(item().id);
              }}
            />
          )}
        </Each>
      </Menu>
    </View>
  );
}
