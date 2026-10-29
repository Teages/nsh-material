/**
 * Button groups — catalog entry (`docs/catalog-rebuild.md` §6 "Actions").
 *
 * Standard group, connected single-select and connected multi-select have
 * demos. Custom item and the vertical arrangement are not exposed by
 * `ConnectedButtonGroup`, so they keep honest placeholders.
 */

import { computed, signal, Text, View } from "nsh";

import { Button, ConnectedButtonGroup, type ButtonGroupOption } from "../../../src";
import type { Entry } from "../../model";

const LIBRARY_ACTIONS: ButtonGroupOption[] = [
  { id: "All", label: "All", icon: "image" },
  { id: "Starred", label: "Starred", icon: "star" },
  { id: "Shared", label: "Shared", icon: "share" },
];

function StandardGroupDemo() {
  const pressed = signal(0);
  return (
    <View class="flex-col gap-3">
      <View class="flex-row flex-wrap items-center gap-2">
        <Button
          variant="filled"
          label="Save"
          testID="demo-buttongroup-standard-save"
          onPress={() => pressed.update((n) => n + 1)}
        />
        <Button
          variant="tonal"
          label="Share"
          testID="demo-buttongroup-standard-share"
          onPress={() => pressed.update((n) => n + 1)}
        />
        <Button
          variant="outlined"
          label="Cancel"
          testID="demo-buttongroup-standard-cancel"
          onPress={() => pressed.update((n) => n + 1)}
        />
      </View>
      <Text class="text-md-body-sm text-md-on-surface-variant">Pressed: {pressed()}</Text>
    </View>
  );
}

function SingleSelectDemo() {
  const value = signal<string[]>(["All"]);
  const selected = computed(() => value()[0] ?? "none");
  return (
    <View class="flex-col gap-3">
      <ConnectedButtonGroup
        options={LIBRARY_ACTIONS}
        value={value()}
        onChange={(next) => value.set(next)}
        testID="demo-buttongroup-single"
      />
      <Text class="text-md-body-sm text-md-on-surface-variant">Selected: {selected()}</Text>
    </View>
  );
}

function MultiSelectDemo() {
  const value = signal<string[]>(["Starred"]);
  const selected = computed(() => (value().length > 0 ? value().join(" + ") : "none"));
  return (
    <View class="flex-col gap-3">
      <ConnectedButtonGroup
        options={LIBRARY_ACTIONS}
        value={value()}
        multiple
        onChange={(next) => value.set(next)}
        testID="demo-buttongroup-multi"
      />
      <Text class="text-md-body-sm text-md-on-surface-variant">Toggled: {selected()}</Text>
    </View>
  );
}

export const entry: Entry = {
  id: "button-groups",
  section: "components",
  group: "Actions",
  title: "Button groups",
  description: "Button groups organize buttons and add interactions between them.",
  spec: "components/button-groups",
  examples: [
    { id: "standard-group", title: "Standard group", source: "catalog", Demo: StandardGroupDemo },
    { id: "custom-item", title: "Custom item", source: "catalog" },
    {
      id: "connected-single-select",
      title: "Connected single-select",
      source: "catalog",
      Demo: SingleSelectDemo,
    },
    {
      id: "connected-multi-select",
      title: "Connected multi-select",
      source: "catalog",
      Demo: MultiSelectDemo,
    },
    { id: "vertical-group", title: "Vertical group", source: "spec" },
  ],
};
