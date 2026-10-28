/**
 * MD3 lists for nsh: `List` (a grouping surface) and `ListItem` — a row of
 * leading content, headline, optional supporting text and trailing content
 * (component-catalog.md §List).
 *
 * A one-line item is 56 high, a two-line item 72, both `px-4` with 16px gaps
 * (leading slot 40 wide, centered). `selected` tints the headline
 * `md-primary` (weight/tracking stay the Body Large row's — the baseline
 * scale has no bold for selected rows; ./typography). A row with `onPress` behaves as a
 * button (`role="button"`, `accessibilityState.selected`) with the MD3 state
 * layer as feedback — an on-surface tint on an overlay clipped to the row,
 * so it also reads over selected/leading content. State layer (audit
 * FIX-1b): full tri-state — hover 8%, focus/pressed 12% (`duration-150` =
 * DURATION.short3) — replacing the pressed-only 8% approximation.
 * Android: native ripple via `android.ripple` (./tokens `rippleColor` — the
 * `md-on-surface` content color at the 12% pressed state-layer alpha);
 * non-Android platforms ignore the `android` bag and keep the state
 * layers.
 * `disabled` dims the row (40%) and removes press handling natively.
 * Dividers between rows are the caller's job (`<Divider />`).
 */

import { Text, View } from "nsh";
import type { JSX, PressEvent } from "nsh";
import { rippleColor } from "./tokens";
import { TYPESCALE, typeStyle } from "./typography";

export interface ListProps {
  /** The rows (usually `ListItem`s, dividers between them). */
  children?: JSX.Element;
  /** Extra classes, merged after the component's own (can override). */
  class?: string;
  /** Extra style, merged over the component's own. */
  style?: any;
  testID?: string;
}

/** The surface that groups list items (rounding is the caller's choice). */
export function List(props: ListProps) {
  return (
    <View
      role="list"
      testID={props.testID}
      class={`w-full bg-md-surface ${props.class ?? ""}`}
      style={props.style}
    >
      {props.children}
    </View>
  );
}

export interface ListItemProps {
  /** The primary text. */
  headline: string;
  /** The secondary text (one line, ellipsized); makes the row 72 high. */
  supporting?: string;
  /** Leading element (icon, avatar) — a 40-wide centered slot. */
  leading?: JSX.Element;
  /** Trailing element (meta text, checkbox, icon). */
  trailing?: JSX.Element;
  /** Makes the row pressable (an implied button). */
  onPress?: (e?: PressEvent) => void;
  /** Blocks presses and dims the row. */
  disabled?: boolean;
  /** Highlights the row and its headline (`md-primary`, medium weight). */
  selected?: boolean;
  /** Extra classes, merged after the component's own (can override). */
  class?: string;
  /** Extra style, merged over the component's own. */
  style?: any;
  testID?: string;
}

/** One row of a list: leading slot, headline (+ supporting) and trailing slot. */
export function ListItem(props: ListItemProps) {
  return (
    <View
      testID={props.testID}
      role={props.onPress ? "button" : undefined}
      disabled={props.disabled}
      onPress={props.onPress}
      accessibilityLabel={props.headline}
      accessibilityState={{ selected: props.selected ?? false, disabled: props.disabled }}
      class={`group relative ${props.supporting != null ? "h-18" : "h-14"} flex-row items-center gap-4 bg-md-surface px-4 disabled:opacity-40 ${
        props.class ?? ""
      }`}
      style={props.style}
      android={
        props.onPress
          ? { ripple: { color: rippleColor("md-on-surface"), foreground: true } }
          : undefined
      }
    >
      {props.onPress ? (
        <View
          pointerEvents="none"
          class="absolute inset-0 bg-md-on-surface/0 transition-colors duration-150 group-hover:bg-md-on-surface/8 group-focus:bg-md-on-surface/12 group-active:bg-md-on-surface/12"
        />
      ) : null}
      {props.leading ? (
        <View class="w-10 items-center justify-center">{props.leading}</View>
      ) : null}
      <View class="flex-1 gap-0.5">
        <Text
          class={`text-md-body-lg ${props.selected ? "text-md-primary" : "text-md-on-surface"}`}
          style={typeStyle(TYPESCALE.bodyLg)}
        >
          {props.headline}
        </Text>
        <If when={props.supporting != null}>
          <Text
            class="text-md-body-sm text-md-on-surface-variant"
            style={typeStyle(TYPESCALE.bodySm)}
            numberOfLines={1}
          >
            {props.supporting}
          </Text>
        </If>
      </View>
      {props.trailing ? <View class="items-center justify-center">{props.trailing}</View> : null}
    </View>
  );
}
