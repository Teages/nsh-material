/**
 * MD3 navigation bar for nsh — the bottom destination switcher of phone
 * layouts, 3–5 destinations (component-catalog.md §Navigation Bar).
 *
 * Each destination draws a 64×32 pill indicator behind a 24px icon with the
 * label under it: active pills fill with `md-secondary-container`
 * (`md-on-secondary-container` icon, `md-on-surface` label), inactive ones
 * stay transparent (`md-on-surface-variant` icon and label). An item may
 * name a separate `activeIcon` — the official active/inactive icon pair
 * (catalog §665-680: `md-navigation-tab`'s `slot="active-icon"` /
 * `slot="inactive-icon"`) — shown for the selected destination, falling
 * back to `icon`. Press feedback is the MD3 state layer (audit FIX-1b): an
 * active pill carries an `md-on-secondary-container` overlay (hover 8%,
 * focus/pressed 12%, `duration-150` = DURATION.short3); an inactive
 * destination tints its own cell with `md-on-surface` at the same rates.
 * Android: native ripple via `android.ripple` (./tokens `rippleColor` — the
 * item's content color at the 12% pressed state-layer alpha,
 * on-secondary-container active / on-surface inactive); non-Android
 * platforms ignore the `android` bag and keep the state layers.
 * The container is `md-surface-container` with `role="tablist"`, items are
 * `role="tab"` reporting `selected`.
 *
 * Sliding indicator (audit P1): once the bar is measured (`onLayout`), the
 * pill is ONE absolutely-positioned 64×32 view that slides to the selected
 * destination's slot with a `SPRING_FAST_SPATIAL` spring (./motion,
 * Expressive fast spatial) — an AnimatedValue `translateX`, so the motion
 * runs on the UI thread (animation.md §Animated values). Destinations are
 * equal-width `flex-1` slots (the M3 navigation bar's equal thirds), so
 * the target is `index × slotWidth + (slotWidth − 64) / 2`. Until the first
 * measurement (headless tests never lay out) the pill falls back to
 * rendering in place inside the active destination, and the remount is
 * animated with a spring layout animation (animation.md §LayoutAnimation,
 * create/delete phases).
 *
 * Elevation (audit elevation fix, mapping table §276, L2 row "nav bar"):
 * the bar rests at M3 Level 2 — the dual key+ambient `ELEVATION.L2` shadow
 * (./tokens), applied as a `boxShadow` style.
 *
 * The bar is 80 high with an 8px bottom padding; the caller owns the safe
 * area (add `pb-[env(safe-area-inset-bottom)]` via `class`/`style`, which
 * merge after the component's own classes).
 */

import { createAnimatedValue, effect, LayoutAnimation, signal, token } from "nsh";
import { Text, View } from "nsh";
import { Icon } from "./icon";
import type { IconName } from "./icon";
import { SPRING_FAST_SPATIAL } from "./motion";
import { ELEVATION, rippleColor } from "./tokens";
import { TYPESCALE, typeStyle } from "./typography";

export interface NavigationBarItem {
  id: string;
  label: string;
  /** Icon name drawn at 24px (`<Icon name={…} />`). */
  icon: IconName;
  /** Icon for the SELECTED destination — the official active/inactive
   * icon pair (catalog §665-680 `slot="active-icon"`); falls back to
   * `icon` when omitted. */
  activeIcon?: IconName;
}

export interface NavigationBarProps {
  /** The destinations, in order (3–5). */
  items: NavigationBarItem[];
  /** The selected destination's id. */
  value: string;
  /** Called with the pressed destination's id. */
  onChange?: (id: string) => void;
  /** Extra classes, merged after the component's own (can override). */
  class?: string;
  /** Extra style, merged over the component's own. */
  style?: any;
  /** Test id of the bar; each item gets `<testID>-<id>`. */
  testID?: string;
}

/** Indicator geometry for the slide math (points; the same values the
 * classes below spell): the pill is `w-16` (64) wide, and the indicator
 * strip pads `px-2` (8) horizontally. Not animation values — layout
 * constants mirroring the classes. */
const PILL_WIDTH = 64;
const STRIP_PX = 8;

/** The bottom destination bar of phone layouts. */
export function NavigationBar(props: NavigationBarProps) {
  // Content-strip width from the first layout; 0 until then (headless
  // tests never measure). Drives the sliding-pill math and its fallback.
  const stripWidth = signal(0);
  // The one pill's x offset, animated on the UI thread.
  const pillX = createAnimatedValue(0);
  // Spring only after the first placement, so mounting doesn't slide in.
  let placed = false;

  // Slide the pill to the selected destination: equal-width flex-1 slots
  // (M3 navigation bar destinations are equal thirds), so target =
  // index × slot + (slot − pill) / 2 centers the pill in the slot.
  effect(() => {
    const width = stripWidth();
    const count = props.items.length;
    if (width <= 0 || count === 0) return;
    const index = Math.max(0, props.items.findIndex((item) => item.id === props.value));
    const slot = (width - STRIP_PX * 2) / count;
    const target = index * slot + (slot - PILL_WIDTH) / 2;
    if (placed) {
      pillX.spring(target, SPRING_FAST_SPATIAL); // interrupts the running spring, keeping its velocity
    } else {
      placed = true;
      pillX.set(target);
    }
  });

  return (
    <View
      role="tablist"
      testID={props.testID}
      class={`h-20 bg-md-surface-container pb-2 ${props.class ?? ""}`}
      // Elevation (mapping table §276, L2 row "nav bar"): rest = M3 Level 2
      // (ELEVATION.L2, ./tokens — dual key+ambient shadow).
      style={[{ boxShadow: ELEVATION.L2 }, props.style]}
    >
      <View
        class="relative flex-1 flex-row px-2 pt-2"
        onLayout={(bounds) => stripWidth.set(bounds.size.width)}
      >
        {/* The single sliding pill (audit P1). First child → under the
            destinations, so icons and labels draw over it. left-2/top-2
            mirrors the strip's px-2/pt-2 (absolute children position
            against the padding box, not the content box). */}
        <If when={stripWidth() > 0}>
          <View
            pointerEvents="none"
            class="absolute left-2 top-2 h-8 w-16 rounded-md-full bg-md-secondary-container"
            style={{ transform: [{ translateX: pillX }] }}
          />
        </If>
        <Each of={props.items} key={(item) => item.id}>
          {(item) => {
            const active = () => props.value === item().id;
            return (
              <View
                role="tab"
                accessibilityLabel={item().label}
                accessibilityState={{ selected: active() }}
                testID={props.testID ? `${props.testID}-${item().id}` : item().id}
                onPress={() => {
                  // Unmeasured fallback: the pill remounts inside the
                  // destination — animate the remount with a spring
                  // (animation.md §LayoutAnimation).
                  if (stripWidth() <= 0) LayoutAnimation.spring();
                  props.onChange?.(item().id);
                }}
                class={`group flex-1 flex-col items-center gap-1 ${
                  active()
                    ? ""
                    : "hover:bg-md-on-surface/8 focus:bg-md-on-surface/12 active:bg-md-on-surface/12"
                }`}
                android={{
                  ripple: {
                    color: rippleColor(active() ? "md-on-secondary-container" : "md-on-surface"),
                    foreground: true,
                  },
                }}
              >
                <View class="relative h-8 w-16 items-center justify-center">
                  {/* Fallback pill (no measurement yet): rendered in place
                      inside the active destination only. */}
                  <If when={stripWidth() <= 0 && active()}>
                    <View
                      pointerEvents="none"
                      class="absolute inset-0 rounded-md-full bg-md-secondary-container"
                    />
                  </If>
                  {/* State layer on the active pill (FIX-1b). */}
                  {active() ? (
                    <View
                      pointerEvents="none"
                      class="absolute inset-0 rounded-md-full bg-md-on-secondary-container/0 transition-colors duration-150 group-hover:bg-md-on-secondary-container/8 group-focus:bg-md-on-secondary-container/12 group-active:bg-md-on-secondary-container/12"
                    />
                  ) : null}
                  {/* Active/inactive icon pair (catalog §665-680). */}
                  <Icon
                    name={active() ? (item().activeIcon ?? item().icon) : item().icon}
                    size={24}
                    color={
                      active() ? token("md-on-secondary-container") : token("md-on-surface-variant")
                    }
                  />
                </View>
                <Text
                  class={`text-md-label-md ${active() ? "text-md-on-surface" : "text-md-on-surface-variant"}`}
                  style={typeStyle(TYPESCALE.labelMd)}
                >
                  {item().label}
                </Text>
              </View>
            );
          }}
        </Each>
      </View>
    </View>
  );
}
