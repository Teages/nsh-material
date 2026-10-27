/**
 * MD3 Divider — a thin 1px `md-outline-variant` rule that groups content.
 *
 * `inset` indents the rule 72 points from the left edge, aligning it with the
 * text of a leading icon/avatar in a list row (material-3 component-catalog.md
 * §Divider, inset-start behavior).
 */

import { View } from "nsh";

export type DividerProps = {
  /** Indent 72 points from the left (list-item alignment). */
  inset?: boolean;
  /** Extra classes, merged after the divider's own (later classes win). */
  class?: string;
  style?: any;
  testID?: string;
};

export function Divider(props: DividerProps) {
  return (
    <View
      testID={props.testID}
      class={`h-px w-full shrink-0 bg-md-outline-variant ${props.inset ? "ml-[72px]" : ""} ${props.class ?? ""}`}
      style={props.style}
    />
  );
}
