/**
 * Test fixture for src/md3/fab.test.tsx — a screen exercising the
 * rebuilt FAB across colorways, sizes, the extended form, the icon
 * contract and the disabled state. Lives at the repo root (like
 * button.demo.tsx) so the bundler applies the app's nsh.json theme when
 * tests open it.
 */

import { Scroll, Text, View, mount, signal } from "nsh";

import { Fab, type FabIcon, type FabSize, type FabVariant } from "./src/md3/fab";

function Counter(props: {
  id: string;
  colorway?: FabVariant;
  size?: FabSize;
  label?: string;
  disabled?: boolean;
  icon?: FabIcon;
}) {
  const count = signal(0);
  return (
    <View style={{ flexDirection: "row", columnGap: 8, alignItems: "center" }}>
      <Fab
        variant={props.colorway}
        size={props.size}
        label={props.label}
        disabled={props.disabled}
        icon={props.icon ?? "add"}
        accessibilityLabel={props.label ?? props.id}
        testID={`f-${props.id}`}
        onPress={() => count.update((c) => c + 1)}
      />
      <Text testID={`c-${props.id}`} style={{ fontSize: 14, lineHeight: 20, color: "#000000" }}>
        {count()}
      </Text>
    </View>
  );
}

function FabDemoApp() {
  return (
    <Scroll style={{ flex: 1, backgroundColor: "#ffffff" }}>
      <View style={{ flexDirection: "column", rowGap: 12, padding: 16 }}>
        {/* Colorways, extended so the content color is a probeable Text span
            (icon-only FABs draw no text; label color = icon color per set) */}
        <Counter id="primary" colorway="primary" label="Create" />
        <Counter id="secondary" colorway="secondary" label="Share" />
        <Counter id="tertiary" colorway="tertiary" label="Edit" />
        <Counter id="surface" colorway="surface" label="Compose" />

        {/* Sizes, icon-only (geometry/data pinned in the test via fab.json +
            the theme helpers the component resolves through) */}
        <Counter id="size-small" size="small" />
        <Counter id="size-medium" size="medium" />
        <Counter id="size-large" size="large" />
        <Counter id="size-extended" size="extended" label="Create" />
        <Counter id="size-large-labeled" size="large" label="Get started" />

        {/* Icon contract: an icon NAME (component sizes + colors it) */}
        <Counter id="icon-name" icon="edit" label="Draft" />

        {/* Disabled: press must not change the counter */}
        <Counter id="disabled" label="Create" disabled />
      </View>
    </Scroll>
  );
}

mount(FabDemoApp);
