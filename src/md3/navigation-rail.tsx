/**
 * MD3 navigation rail for nsh — the side destination switcher of medium and
 * expanded windows, 3–7 destinations (component-catalog.md §Navigation Rail).
 *
 * An 80-wide `md-surface` column, centered: an optional `header` slot (e.g. a
 * FAB or menu icon) above the destinations. Each destination is a 56×32 pill
 * indicator behind a 24px icon with its label below — the same selection
 * colors as the navigation bar (active pill `md-secondary-container`,
 * `md-on-secondary-container` icon, `md-on-surface` label; inactive
 * `md-on-surface-variant`). Press feedback is the MD3 state layer (audit
 * FIX-1b): an active pill carries an `md-on-secondary-container` overlay
 * (hover 8%, focus/pressed 12%, `duration-150` = DURATION.short3); an
 * inactive destination tints its own cell with `md-on-surface` at the same
 * rates. Android: native ripple via `android.ripple` (./tokens
 * `rippleColor` — the item's content color at the 12% pressed state-layer
 * alpha, on-secondary-container active / on-surface inactive); non-Android
 * platforms ignore the `android` bag and keep the state layers. Container
 * has `role="tablist"`, items `role="tab"` reporting `selected`.
 */

import { token } from "nsh";
import type { JSX } from "nsh";
import { Text, View } from "nsh";
import { Icon } from "./icon";
import type { NavigationBarItem } from "./navigation-bar";
import { rippleColor } from "./tokens";
import { TYPESCALE, typeStyle } from "./typography";

export interface NavigationRailProps {
  /** The destinations, in order (3–7). */
  items: NavigationBarItem[];
  /** The selected destination's id. */
  value: string;
  /** Called with the pressed destination's id. */
  onChange?: (id: string) => void;
  /** Slot above the destinations — usually a FAB or a menu `<Icon />`. */
  header?: JSX.Element;
  /** Extra classes, merged after the component's own (can override). */
  class?: string;
  /** Extra style, merged over the component's own. */
  style?: any;
  /** Test id of the rail; each item gets `<testID>-<id>`. */
  testID?: string;
}

/** The side destination rail of wide windows. */
export function NavigationRail(props: NavigationRailProps) {
  return (
    <View
      role="tablist"
      testID={props.testID}
      class={`w-20 items-center gap-3 bg-md-surface py-4 ${props.class ?? ""}`}
      style={props.style}
    >
      {props.header}
      <Each of={props.items} key={(item) => item.id}>
        {(item) => {
          const active = () => props.value === item().id;
          return (
            <View
              role="tab"
              accessibilityLabel={item().label}
              accessibilityState={{ selected: active() }}
              testID={props.testID ? `${props.testID}-${item().id}` : item().id}
              onPress={() => props.onChange?.(item().id)}
              class={`group w-full items-center gap-1 py-1 ${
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
              <View
                class={`relative h-8 w-14 items-center justify-center rounded-md-full ${
                  active() ? "bg-md-secondary-container" : ""
                }`}
              >
                {active() ? (
                  <View
                    pointerEvents="none"
                    class="absolute inset-0 rounded-md-full bg-md-on-secondary-container/0 transition-colors duration-150 group-hover:bg-md-on-secondary-container/8 group-focus:bg-md-on-secondary-container/12 group-active:bg-md-on-secondary-container/12"
                  />
                ) : null}
                <Icon
                  name={item().icon}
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
  );
}
