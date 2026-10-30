/**
 * Divider — catalog entry (`docs/catalog-rebuild.md` §6 "Containment").
 * Ported from `showcase/pages/containers.tsx`. Full-width, the three
 * inset modes and the vertical orientation all have demos (vertical =
 * the library's `orientation="vertical"`: the same 1pt outline-variant
 * rule at a fixed width, stretching with the parent row — androidx
 * VerticalDivider).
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

function VerticalDividerDemo() {
  return (
    <View class="w-full flex-col gap-3">
      <Text class="text-md-body-md text-md-on-surface">
        A vertical rule separates side-by-side content and stretches with the row.
      </Text>
      <View class="flex-row gap-4">
        <View class="flex-1 flex-col gap-2">
          <Text class="text-md-body-md text-md-on-surface">Paragraph</Text>
          <Text class="text-md-body-sm text-md-on-surface-variant">
            The leading column wraps running text.
          </Text>
        </View>
        <Divider orientation="vertical" testID="demo-divider-vertical" />
        <View class="flex-1 flex-col gap-2">
          <Text class="text-md-body-md text-md-on-surface">Media</Text>
          <Text class="text-md-body-sm text-md-on-surface-variant">
            The trailing column holds imagery or a player.
          </Text>
        </View>
      </View>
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
    { id: "vertical", title: "Vertical", source: "catalog", Demo: VerticalDividerDemo },
  ],
};
