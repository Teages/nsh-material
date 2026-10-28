/**
 * MD3 Divider — a thin 1px `md-outline-variant` rule that groups content.
 *
 * `inset` indents the rule 72 points per side (material-3 component-catalog.md
 * §Divider: `inset-start` / `inset-end` — "Adds inset on start/end side"),
 * aligning it with the text of a leading icon/avatar in a list row. The old
 * boolean `inset` prop is replaced by this union (audit P1: the catalog has
 * start/end/both, not just start); `"start"` keeps the old boolean's
 * geometry (`ml-[72px]`).
 */

import { View } from "nsh";

export type DividerInset = "none" | "start" | "end" | "both";

export type DividerProps = {
  /** Which sides indent the rule 72 points (catalog §Divider `inset-start`
   * / `inset-end`; default `"none"`). `"start"` is the old boolean `inset`'s
   * geometry. */
  inset?: DividerInset;
  /** Extra classes, merged after the divider's own (later classes win). */
  class?: string;
  style?: any;
  testID?: string;
};

export function Divider(props: DividerProps) {
  // 72pt indent from the named side(s); "none"/undefined keeps full width.
  const insetClass =
    props.inset === "start"
      ? "ml-[72px]"
      : props.inset === "end"
        ? "mr-[72px]"
        : props.inset === "both"
          ? "ml-[72px] mr-[72px]"
          : "";
  return (
    <View
      testID={props.testID}
      class={`h-px w-full shrink-0 bg-md-outline-variant ${insetClass} ${props.class ?? ""}`}
      style={props.style}
    />
  );
}
