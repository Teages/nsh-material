/**
 * Buttons — catalog entry (`docs/catalog-rebuild.md` §6 "Actions").
 *
 * The five emphasis variants, both shape configurations, all five
 * Expressive sizes and the icon contract have working demos. The `Button`
 * component exposes no toggle/selected state, so the §6 toggle-button row
 * is split per style and left as honest example-level placeholders (B.12).
 */

import type { JSX } from "nsh";
import { signal, Text, View } from "nsh";

import { Button, type ButtonVariant } from "../../md3";
import type { Entry } from "../model";

function Row(props: { children?: JSX.Element }) {
  return <View class="flex-row flex-wrap items-center gap-3">{props.children}</View>;
}

/** One emphasis variant with a press counter. */
function variantDemo(variant: ButtonVariant, label: string, testID: string) {
  return function VariantDemo() {
    const pressed = signal(0);
    return (
      <View class="flex-col gap-3">
        <Row>
          <Button
            variant={variant}
            label={label}
            testID={testID}
            onPress={() => pressed.update((n) => n + 1)}
          />
        </Row>
        <Text class="text-md-body-sm text-md-on-surface-variant">Pressed: {pressed()}</Text>
      </View>
    );
  };
}

const FilledDemo = variantDemo("filled", "Filled", "demo-buttons-filled");
const ElevatedDemo = variantDemo("elevated", "Elevated", "demo-buttons-elevated");
const TonalDemo = variantDemo("tonal", "Tonal", "demo-buttons-tonal");
const OutlinedDemo = variantDemo("outlined", "Outlined", "demo-buttons-outlined");
const TextDemo = variantDemo("text", "Text", "demo-buttons-text");

function SquareShapeDemo() {
  return (
    <View class="flex-col gap-3">
      <Row>
        <Button variant="filled" shape="square" label="Square filled" testID="demo-buttons-square" />
        <Button variant="tonal" shape="square" label="Square tonal" testID="demo-buttons-square-tonal" />
        <Button variant="outlined" shape="square" label="Square outlined" testID="demo-buttons-square-outlined" />
      </Row>
      <Text class="text-md-body-sm text-md-on-surface-variant">
        Square uses each size's per-size corner token instead of the resting pill.
      </Text>
    </View>
  );
}

function AnimatedShapeDemo() {
  const pressed = signal(0);
  return (
    <View class="flex-col gap-3">
      <Row>
        <Button
          variant="filled"
          size="lg"
          label="Press to morph"
          testID="demo-buttons-animated-shape"
          onPress={() => pressed.update((n) => n + 1)}
        />
      </Row>
      <Text class="text-md-body-sm text-md-on-surface-variant">
        Pressed: {pressed()} — holding the button morphed its corners to the pressed shape.
      </Text>
    </View>
  );
}

function SizesDemo() {
  const last = signal("—");
  const pick = (size: string) => () => last.set(size);
  return (
    <View class="flex-col gap-3">
      <Row>
        <Button size="xs" variant="filled" label="XS" testID="demo-buttons-size-xs" onPress={pick("XS")} />
        <Button size="sm" variant="filled" label="S" testID="demo-buttons-size-sm" onPress={pick("S")} />
        <Button size="md" variant="filled" label="M" testID="demo-buttons-size-md" onPress={pick("M")} />
      </Row>
      <Row>
        <Button size="lg" variant="filled" label="L" testID="demo-buttons-size-lg" onPress={pick("L")} />
        <Button size="xl" variant="filled" label="XL" testID="demo-buttons-size-xl" onPress={pick("XL")} />
      </Row>
      <Text class="text-md-body-sm text-md-on-surface-variant">Last size pressed: {last()}</Text>
    </View>
  );
}

function WithIconDemo() {
  const pressed = signal(0);
  return (
    <View class="flex-col gap-3">
      <Row>
        <Button
          variant="filled"
          label="Check"
          icon="check"
          testID="demo-buttons-icon-leading"
          onPress={() => pressed.update((n) => n + 1)}
        />
        <Button
          variant="tonal"
          label="Continue"
          trailingIcon="arrow-forward"
          testID="demo-buttons-icon-trailing"
          onPress={() => pressed.update((n) => n + 1)}
        />
        <Button variant="outlined" label="Disabled" icon="check" disabled />
      </Row>
      <Text class="text-md-body-sm text-md-on-surface-variant">Icon buttons pressed: {pressed()}</Text>
    </View>
  );
}

export const entry: Entry = {
  id: "buttons",
  section: "components",
  group: "Actions",
  title: "Buttons",
  description: "Buttons prompt most actions in a UI, with an optional leading icon.",
  spec: "components/buttons",
  examples: [
    { id: "filled", title: "Filled", source: "catalog", Demo: FilledDemo },
    { id: "elevated", title: "Elevated", source: "catalog", Demo: ElevatedDemo },
    { id: "tonal", title: "Tonal", source: "catalog", Demo: TonalDemo },
    { id: "outlined", title: "Outlined", source: "catalog", Demo: OutlinedDemo },
    { id: "text", title: "Text", source: "catalog", Demo: TextDemo },
    { id: "square-shape", title: "Square shape", source: "catalog", Demo: SquareShapeDemo },
    {
      id: "animated-shape",
      title: "Animated shape",
      description: "The button morphs its corners while pressed.",
      source: "catalog",
      Demo: AnimatedShapeDemo,
    },
    { id: "sizes", title: "Sizes", description: "XS, S, M, L, XL.", source: "catalog", Demo: SizesDemo },
    { id: "with-icon", title: "With icon", source: "catalog", Demo: WithIconDemo },
    {
      id: "toggle-filled",
      title: "Toggle filled",
      description: "A filled button that keeps a selected state.",
      source: "catalog",
    },
    {
      id: "toggle-elevated",
      title: "Toggle elevated",
      description: "An elevated button that keeps a selected state.",
      source: "catalog",
    },
    {
      id: "toggle-tonal",
      title: "Toggle tonal",
      description: "A tonal button that keeps a selected state.",
      source: "catalog",
    },
    {
      id: "toggle-outlined",
      title: "Toggle outlined",
      description: "An outlined button that keeps a selected state.",
      source: "catalog",
    },
    {
      id: "toggle-with-icon",
      title: "Toggle with icon",
      description: "Toggle buttons with a leading icon.",
      source: "catalog",
    },
    {
      id: "toggle-sizes",
      title: "Toggle sizes",
      description: "Toggle buttons at XS, S, M, L and XL.",
      source: "catalog",
    },
  ],
};
