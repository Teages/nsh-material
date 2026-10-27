/**
 * MD3 top app bar for nsh: `TopAppBar` in the three M3 sizes
 * (component-catalog.md §App Bar (Top)).
 *
 * - "small" (default): 64 high — a single centered row of the leading icon
 *   (24px slot), the left-aligned `title-large` title and the trailing
 *   actions (8px gaps).
 * - "medium": 112 high, "large": 152 high — the leading icon and actions
 *   stay in a 64-high top row while the `headline-*` title sits at the
 *   bottom left. These are the scrolled-down morph targets of the
 *   expressive spec and are drawn statically here; animating the size
 *   switch (the scroll morph) is the caller's job.
 *
 * The bar is a `header` landmark on `md-surface`. `leading` and `actions`
 * are caller-provided elements (typically `<Icon name="…" />` or
 * `<IconButton>`s from ./button) which draw their own colors — use
 * `md-on-surface` for plain icons.
 */

import type { JSX } from "nsh";
import { Text, View } from "nsh";

export type TopAppBarSize = "small" | "medium" | "large";

export interface TopAppBarProps {
  /** The page title. */
  title: string;
  /** Leading element — usually a menu/back `<Icon name="…" size={24} />`. */
  leading?: JSX.Element;
  /** Trailing action elements (usually icon buttons), spaced with gap-2. */
  actions?: JSX.Element[];
  /** "small" 64 (default), "medium" 112 or "large" 152 high. */
  size?: TopAppBarSize;
  /** Extra classes, merged after the component's own (can override). */
  class?: string;
  /** Extra style, merged over the component's own. */
  style?: any;
  testID?: string;
}

/** Height and title style per size. */
const APP_BAR_SIZES: Record<TopAppBarSize, { height: string; title: string }> = {
  small: { height: "h-16", title: "text-md-title-lg" },
  medium: { height: "h-28", title: "text-md-headline-md" },
  large: { height: "h-38", title: "text-md-headline-lg" },
};

/** The top app bar of a screen: a title with optional leading icon and actions. */
export function TopAppBar(props: TopAppBarProps) {
  return (
    <View
      testID={props.testID}
      role="header"
      class={`${APP_BAR_SIZES[props.size ?? "small"].height} bg-md-surface ${props.class ?? ""}`}
      style={props.style}
    >
      <If
        when={(props.size ?? "small") !== "small"}
        else={
          <View class="flex-1 flex-row items-center gap-2 px-4">
            {props.leading}
            <Text class="flex-1 text-md-title-lg text-md-on-surface" numberOfLines={1}>
              {props.title}
            </Text>
            <View class="flex-row items-center gap-2">
              <Each of={props.actions ?? []}>
                {(action) => <View class="items-center justify-center">{action()}</View>}
              </Each>
            </View>
          </View>
        }
      >
        {/* Medium/large: chrome row on top, headline title at the bottom left. */}
        <View class="flex-1">
          <View class="h-16 flex-row items-center gap-2 px-4">
            {props.leading}
            <View class="flex-1" />
            <View class="flex-row items-center gap-2">
              <Each of={props.actions ?? []}>
                {(action) => <View class="items-center justify-center">{action()}</View>}
              </Each>
            </View>
          </View>
          <View class="flex-1 justify-end px-4 pb-4">
            <Text class={`${APP_BAR_SIZES[props.size ?? "large"].title} text-md-on-surface`}>
              {props.title}
            </Text>
          </View>
        </View>
      </If>
    </View>
  );
}
