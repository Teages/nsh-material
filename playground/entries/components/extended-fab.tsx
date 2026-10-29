/**
 * Extended FAB — catalog entry (`docs/catalog-rebuild.md` §6 "Actions").
 *
 * The labeled small/medium/large forms have demos. `Fab` requires an icon,
 * so "Text only" cannot be rendered and "Animated expand/collapse" has no
 * API — both keep honest placeholders.
 */

import { signal, Text, View } from "nsh";

import { FAB, type FabSize } from "../../../src";
import type { Entry } from "../../model";

/** One labeled form with a press counter. */
function sizeDemo(size: FabSize, label: string, testID: string) {
  return function ExtendedFabDemo() {
    const pressed = signal(0);
    return (
      <View class="flex-col gap-3">
        <FAB
          size={size}
          label={label}
          icon="add"
          testID={testID}
          onPress={() => pressed.update((n) => n + 1)}
        />
        <Text class="text-md-body-sm text-md-on-surface-variant">Pressed: {pressed()}</Text>
      </View>
    );
  };
}

const SmallDemo = sizeDemo("small", "Create", "demo-extended-fab-small");
const MediumDemo = sizeDemo("medium", "Create", "demo-extended-fab-medium");
const LargeDemo = sizeDemo("large", "Create", "demo-extended-fab-large");

export const entry: Entry = {
  id: "extended-fab",
  section: "components",
  group: "Actions",
  title: "Extended FAB",
  description: "Extended FABs carry the most important action of a screen and add a label.",
  spec: "components/extended-fab",
  examples: [
    { id: "small", title: "Small", source: "catalog", Demo: SmallDemo },
    { id: "medium", title: "Medium", source: "catalog", Demo: MediumDemo },
    { id: "large", title: "Large", source: "catalog", Demo: LargeDemo },
    { id: "text-only", title: "Text only", source: "catalog" },
    { id: "animated-expand-collapse", title: "Animated expand/collapse", source: "catalog" },
  ],
};
