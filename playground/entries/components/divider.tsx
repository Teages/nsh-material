/**
 * Divider — catalog entry (`docs/catalog-rebuild.md` §6 "Containment").
 * Ported from `showcase/pages/containers.tsx`. The library's `Divider`
 * only draws the 1dp horizontal rule (with the hub's inset margins) and
 * has no vertical orientation, so the vertical example stays a
 * placeholder rather than borrowing a horizontal demo.
 */

import { Text, View } from "nsh";

import { Divider } from "../../../src";
import type { Entry } from "../../model";

function FullWidthDividerDemo() {
  return (
    <View class="w-full flex-col gap-3">
      <Text class="text-md-body-md text-md-on-surface">
        Content above a full-width divider.
      </Text>
      <Divider testID="demo-divider-full" />
      <Text class="text-md-body-md text-md-on-surface">
        Content below it — the rule spans the whole width.
      </Text>
    </View>
  );
}

function InsetDividerDemo() {
  return (
    <View class="w-full flex-col gap-3">
      <Text class="text-md-body-md text-md-on-surface">
        Content above a start-inset divider (16dp on the leading edge).
      </Text>
      <Divider inset="start" testID="demo-divider-inset-start" />
      <Text class="text-md-body-md text-md-on-surface">
        And a middle-inset rule, aligned on both sides.
      </Text>
      <Divider inset="both" testID="demo-divider-inset-both" />
      <Text class="text-md-body-md text-md-on-surface">
        The inset keeps the rule aligned with a list's leading content.
      </Text>
    </View>
  );
}

export const entry: Entry = {
  id: "divider",
  section: "components",
  group: "Containment",
  title: "Divider",
  description: "Dividers are thin lines that group content in lists or other containers.",
  spec: "components/divider",
  examples: [
    {
      id: "horizontal-full-width",
      title: "Horizontal full-width",
      source: "catalog",
      Demo: FullWidthDividerDemo,
    },
    { id: "inset", title: "Inset", source: "catalog", Demo: InsetDividerDemo },
    { id: "vertical", title: "Vertical", source: "catalog" },
  ],
};
