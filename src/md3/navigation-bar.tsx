/**
 * MD3 navigation bar for nsh — the bottom destination switcher of phone
 * layouts, 3–5 destinations (component-catalog.md §Navigation Bar).
 *
 * Each destination draws a 64×32 pill indicator behind a 24px icon with the
 * label under it: active pills fill with `md-secondary-container`
 * (`md-on-secondary-container` icon, `md-on-surface` label), inactive ones
 * stay transparent (`md-on-surface-variant` icon and label). Press feedback
 * is the MD3 state layer — an on-surface tint on the pill of the pressed
 * destination (`group-active:`). The container is `md-surface-container`
 * with `role="tablist"`, items are `role="tab"` reporting `selected`.
 *
 * The bar is 80 high with an 8px bottom padding; the caller owns the safe
 * area (add `pb-[env(safe-area-inset-bottom)]` via `class`/`style`, which
 * merge after the component's own classes).
 */

import { token } from "nsh";
import { Text, View } from "nsh";
import { Icon } from "./icon";
import type { IconName } from "./icon";

export interface NavigationBarItem {
  id: string;
  label: string;
  /** Icon name drawn at 24px (`<Icon name={…} />`). */
  icon: IconName;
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

/** The bottom destination bar of phone layouts. */
export function NavigationBar(props: NavigationBarProps) {
  return (
    <View
      role="tablist"
      testID={props.testID}
      class={`h-20 bg-md-surface-container flex-row items-center justify-around px-2 pb-2 ${props.class ?? ""}`}
      style={props.style}
    >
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
              class="group items-center gap-1"
            >
              <View
                class={`h-8 w-16 items-center justify-center rounded-md-full ${
                  active()
                    ? "bg-md-secondary-container group-active:bg-md-secondary-container/80"
                    : "group-active:bg-md-on-surface/8"
                }`}
              >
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
