/**
 * FAB — catalog entry (`docs/catalog-rebuild.md` §6 "Actions").
 *
 * The three icon-only forms and all four colorways have demos. The
 * "Animated" example (expanding into an action flow) is not part of the
 * `Fab` API, so it keeps its placeholder.
 */

import { signal, Text, View } from "nsh";

import { FAB, type FabSize } from "../../../src";
import type { Entry } from "../../model";

function sizeDemo(size: FabSize, testID: string) {
  return function FabDemo() {
    const pressed = signal(0);
    return (
      <View class="flex-col gap-3">
        <FAB
          size={size}
          icon="add"
          accessibilityLabel="Add"
          testID={testID}
          onPress={() => pressed.update((n) => n + 1)}
        />
        <Text class="text-md-body-sm text-md-on-surface-variant">Pressed: {pressed()}</Text>
      </View>
    );
  };
}

const SmallDemo = sizeDemo("small", "demo-fab-small");
const MediumDemo = sizeDemo("medium", "demo-fab-medium");
const LargeDemo = sizeDemo("large", "demo-fab-large");

function ColorVariantsDemo() {
  const pressed = signal(0);
  const bump = () => pressed.update((n) => n + 1);
  return (
    <View class="flex-col gap-3">
      <View class="flex-row flex-wrap items-center gap-4">
        <FAB size="medium" variant="primary" icon="add" accessibilityLabel="primary" testID="demo-fab-primary" onPress={bump} />
        <FAB size="medium" variant="secondary" icon="add" accessibilityLabel="secondary" testID="demo-fab-secondary" onPress={bump} />
        <FAB size="medium" variant="tertiary" icon="add" accessibilityLabel="tertiary" testID="demo-fab-tertiary" onPress={bump} />
        <FAB size="medium" variant="surface" icon="add" accessibilityLabel="surface" testID="demo-fab-surface" onPress={bump} />
      </View>
      <Text class="text-md-body-sm text-md-on-surface-variant">Pressed: {pressed()}</Text>
    </View>
  );
}

export const entry: Entry = {
  id: "fab",
  section: "components",
  group: "Actions",
  title: "FAB",
  description: "FABs highlight the most common or important action on a screen.",
  spec: "components/floating-action-button",
  examples: [
    { id: "small", title: "Small", source: "catalog", Demo: SmallDemo },
    { id: "medium", title: "Medium (baseline)", source: "catalog", Demo: MediumDemo },
    { id: "large", title: "Large", source: "catalog", Demo: LargeDemo },
    { id: "animated", title: "Animated", source: "catalog" },
    {
      id: "color-variants",
      title: "Color variants",
      description: "Primary, secondary, tertiary and surface.",
      source: "catalog",
      Demo: ColorVariantsDemo,
    },
  ],
};
