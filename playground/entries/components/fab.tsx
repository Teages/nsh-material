/**
 * FAB — catalog entry (`docs/catalog-rebuild.md` §6 "Actions").
 *
 * The three icon-only forms, all four colorways and the Expressive
 * "Animated" example (the shape-morphing FAB — `AnimatedFab`, the circle
 * ↔ cookie press morph) have demos.
 */

import { signal, Text, View } from "nsh";

import { AnimatedFab, FAB, type FabSize, useMaterialTheme } from "../../../src";
import type { Entry } from "../../model";

function sizeDemo(size: FabSize, testID: string) {
  return function FabDemo() {
    const md = useMaterialTheme();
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
        <Text style={{ ...md.sys.type.bodySmall(), color: md.sys.color.onSurfaceVariant() }}>Pressed: {pressed()}</Text>
      </View>
    );
  };
}

const SmallDemo = sizeDemo("small", "demo-fab-small");
const MediumDemo = sizeDemo("medium", "demo-fab-medium");
const LargeDemo = sizeDemo("large", "demo-fab-large");

function ColorVariantsDemo() {
  const md = useMaterialTheme();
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
      <Text style={{ ...md.sys.type.bodySmall(), color: md.sys.color.onSurfaceVariant() }}>Pressed: {pressed()}</Text>
    </View>
  );
}

/** The Expressive "Animated" example: each press morphs the container
 * between the circle and the 9-sided cookie (`AnimatedFab`). */
function AnimatedDemo() {
  const md = useMaterialTheme();
  const pressed = signal(0);
  const cookie = signal(false);
  return (
    <View class="flex-col gap-3">
      <AnimatedFab
        variant="primary"
        shape={cookie() ? "cookie" : "circle"}
        icon="add"
        accessibilityLabel="Animated FAB"
        testID="demo-fab-animated"
        onPress={() => {
          pressed.update((n) => n + 1);
          cookie.update((v) => !v);
        }}
      />
      <Text style={{ ...md.sys.type.bodySmall(), color: md.sys.color.onSurfaceVariant() }}>
        {cookie() ? "Cookie — press to morph back" : "Circle — press to morph"}
      </Text>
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
    { id: "animated", title: "Animated", source: "catalog", Demo: AnimatedDemo },
    {
      id: "color-variants",
      title: "Color variants",
      description: "Primary, secondary, tertiary and surface.",
      source: "catalog",
      Demo: ColorVariantsDemo,
    },
  ],
};
