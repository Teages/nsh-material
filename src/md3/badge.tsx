/**
 * MD3 Badge — a small status descriptor on or next to an icon
 * (material-3 component-catalog.md §Badge).
 *
 * Two looks:
 * - dot — 6×6 `md-error` circle; shown when `dot` is set or `count` is left
 *   out;
 * - pill — 16px tall `md-error` capsule with `md-on-error` `text-md-label-sm`
 *   count, capped at "99+".
 *
 * With `children`, the badge is pinned to the child's top-right corner
 * (-4px, per the catalog) and the wrapper sizes itself to the child; without,
 * the badge renders standalone. A count of 0 hides the badge unless
 * `showZero`. Badges never take touches (`pointerEvents="none"`), so a badge
 * on a pressable icon does not block it.
 */

import { Text, View } from "nsh";
import type { JSX } from "nsh";

export type BadgeProps = {
  /** Count shown in a pill (capped at "99+"); leave out for a dot. */
  count?: number;
  /** Show the pill even when the count is 0. */
  showZero?: boolean;
  /** Force the 6px dot regardless of `count`. */
  dot?: boolean;
  /** Element the badge sits on; without it the badge stands alone. */
  children?: JSX.Element;
  testID?: string;
  /** Extra classes, merged after the badge's own (later classes win). */
  class?: string;
  style?: any;
};

export function Badge(props: BadgeProps) {
  // Once-only decision: wrapping a child vs standing alone.
  const wrapped = props.children !== undefined;
  const isDot = () => props.dot === true || props.count === undefined;
  const visible = () => isDot() || props.showZero === true || (props.count ?? 0) > 0;

  return (
    <View
      testID={props.testID}
      class={`${wrapped ? "relative self-start" : ""} ${props.class ?? ""}`}
      style={props.style}
    >
      {props.children}
      {visible() ? (
        isDot() ? (
          <View
            pointerEvents="none"
            class={`${wrapped ? "absolute right-0 top-0" : ""} size-1.5 rounded-md-full bg-md-error`}
          />
        ) : (
          <View
            pointerEvents="none"
            class={`${wrapped ? "absolute right-0 top-0" : ""} flex h-4 min-w-4 items-center justify-center rounded-md-full bg-md-error px-1`}
          >
            <Text class="text-md-label-sm font-medium text-md-on-error">
              {(props.count ?? 0) > 99 ? "99+" : String(Math.max(0, props.count ?? 0))}
            </Text>
          </View>
        )
      ) : null}
    </View>
  );
}
