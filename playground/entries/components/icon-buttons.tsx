/**
 * Icon buttons — catalog entry (`docs/catalog-rebuild.md` §6 "Actions").
 *
 * The four emphasis variants and the four-style toggle set have demos, and
 * the exposed small (S) size gets its own demo. The rebuilt `IconButton`
 * exposes only the small container and no width/tinted prop, so the widths,
 * the other four sizes and "Tinted" stay honest example-level placeholders
 * (B.12 — the compound rows are split per variant).
 */

import { signal, Text, View } from "nsh";

import { IconButton, type IconButtonVariant } from "../../../src";
import type { Entry } from "../../model";

/** Rest, selected and disabled states of one variant. */
function variantDemo(variant: IconButtonVariant, label: string, testID: string) {
  return function IconButtonDemo() {
    return (
      <View class="flex-col gap-3">
        <View class="flex-row flex-wrap items-center gap-3">
          <IconButton variant={variant} icon="favorite" accessibilityLabel={`${label} favorite`} testID={testID} />
          <IconButton
            variant={variant}
            selected
            icon="favorite"
            accessibilityLabel={`${label} selected`}
            testID={`${testID}-selected`}
          />
          <IconButton variant={variant} disabled icon="favorite" accessibilityLabel={`${label} disabled`} />
        </View>
        <Text class="text-md-body-sm text-md-on-surface-variant">
          {label}: unselected, selected, disabled.
        </Text>
      </View>
    );
  };
}

const StandardDemo = variantDemo("standard", "Standard", "demo-iconbutton-standard");
const FilledDemo = variantDemo("filled", "Filled", "demo-iconbutton-filled");
const TonalDemo = variantDemo("tonal", "Tonal", "demo-iconbutton-tonal");
const OutlinedDemo = variantDemo("outlined", "Outlined", "demo-iconbutton-outlined");

function ToggleVersionsDemo() {
  const selected = signal(false);
  const flip = () => selected.update((v) => !v);
  return (
    <View class="flex-col gap-3">
      <View class="flex-row flex-wrap items-center gap-3">
        <IconButton
          variant="standard"
          selected={selected()}
          icon="favorite"
          accessibilityLabel="Toggle standard"
          onPress={flip}
          testID="demo-iconbutton-toggle-standard"
        />
        <IconButton
          variant="filled"
          selected={selected()}
          icon="favorite"
          accessibilityLabel="Toggle filled"
          onPress={flip}
          testID="demo-iconbutton-toggle-filled"
        />
        <IconButton
          variant="tonal"
          selected={selected()}
          icon="favorite"
          accessibilityLabel="Toggle tonal"
          onPress={flip}
          testID="demo-iconbutton-toggle-tonal"
        />
        <IconButton
          variant="outlined"
          selected={selected()}
          icon="favorite"
          accessibilityLabel="Toggle outlined"
          onPress={flip}
          testID="demo-iconbutton-toggle-outlined"
        />
      </View>
      <Text class="text-md-body-sm text-md-on-surface-variant">
        Shared state: {selected() ? "selected" : "not selected"} — one toggle per style.
      </Text>
    </View>
  );
}

function SizeSDemo() {
  return (
    <View class="flex-col gap-3">
      <View class="flex-row flex-wrap items-center gap-3">
        <IconButton variant="filled" icon="add" accessibilityLabel="Add" testID="demo-iconbutton-size-s" />
      </View>
      <Text class="text-md-body-sm text-md-on-surface-variant">
        The exposed 40dp small container (S).
      </Text>
    </View>
  );
}

function AnimatedShapeDemo() {
  const selected = signal(false);
  return (
    <View class="flex-col gap-3">
      <View class="flex-row flex-wrap items-center gap-3">
        <IconButton
          variant="filled"
          selected={selected()}
          icon="star"
          accessibilityLabel="Toggle shape"
          onPress={() => selected.update((v) => !v)}
          testID="demo-iconbutton-animated-shape"
        />
      </View>
      <Text class="text-md-body-sm text-md-on-surface-variant">
        Select to morph the rest shape; pressing morphs it too.
      </Text>
    </View>
  );
}

export const entry: Entry = {
  id: "icon-buttons",
  section: "components",
  group: "Actions",
  title: "Icon buttons",
  description: "Icon buttons help people take minor actions with one tap.",
  spec: "components/icon-buttons",
  examples: [
    { id: "standard", title: "Standard", source: "catalog", Demo: StandardDemo },
    { id: "filled", title: "Filled", source: "catalog", Demo: FilledDemo },
    { id: "tonal", title: "Tonal", source: "catalog", Demo: TonalDemo },
    { id: "outlined", title: "Outlined", source: "catalog", Demo: OutlinedDemo },
    {
      id: "toggle-versions",
      title: "Toggle versions",
      description: "One toggle per style: standard, filled, tonal and outlined.",
      source: "catalog",
      Demo: ToggleVersionsDemo,
    },
    { id: "tinted", title: "Tinted", source: "catalog" },
    { id: "width-narrow", title: "Width: narrow", source: "catalog" },
    { id: "width-uniform", title: "Width: uniform", source: "catalog" },
    { id: "width-wide", title: "Width: wide", source: "catalog" },
    { id: "size-xs", title: "Size XS", source: "catalog" },
    { id: "size-s", title: "Size S", source: "catalog", Demo: SizeSDemo },
    { id: "size-m", title: "Size M", source: "catalog" },
    { id: "size-l", title: "Size L", source: "catalog" },
    { id: "size-xl", title: "Size XL", source: "catalog" },
    { id: "animated-shape", title: "Animated shape", source: "catalog", Demo: AnimatedShapeDemo },
  ],
};
