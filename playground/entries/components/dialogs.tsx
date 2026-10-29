/**
 * Dialogs — catalog entry (`docs/catalog-rebuild.md` §6 "Containment").
 * Ported from `showcase/pages/overlays.tsx` (basic + icon actions) and the
 * root `playground/dialog.tsx` form pattern (custom content). Full-screen is not
 * in this library, so it keeps its example-level placeholder.
 */

import { signal, Text, View } from "nsh";

import { Button, Dialog, TextField } from "../../../src";
import type { Entry } from "../../model";

function BasicDialogDemo() {
  const open = signal(false);
  const result = signal("Nothing deleted yet");

  return (
    <View class="relative h-80 w-full overflow-hidden rounded-md-md border border-md-outline-variant">
      <View class="flex-1 items-center justify-center gap-3 px-4">
        <Text class="text-md-body-md text-md-on-surface-variant" testID="demo-dialog-basic-result">
          {result()}
        </Text>
        <Button
          variant="tonal"
          label="Show dialog"
          onPress={() => open.set(true)}
          testID="demo-dialog-basic-open"
        />
      </View>
      <Dialog
        open={open()}
        onDismiss={() => open.set(false)}
        headline="Delete item?"
        divider
        confirm={{
          label: "Delete",
          onPress: () => {
            result.set("Item deleted");
            open.set(false);
          },
        }}
        dismiss={{
          label: "Cancel",
          onPress: () => {
            result.set("Cancelled — item kept");
            open.set(false);
          },
        }}
        testID="demo-dialog-basic"
      >
        This permanently removes the item from your library. This cannot be undone.
      </Dialog>
    </View>
  );
}

function IconDialogDemo() {
  const open = signal(false);
  const result = signal("Nothing shared yet");

  return (
    <View class="relative h-80 w-full overflow-hidden rounded-md-md border border-md-outline-variant">
      <View class="flex-1 items-center justify-center gap-3 px-4">
        <Text class="text-md-body-md text-md-on-surface-variant" testID="demo-dialog-icon-result">
          {result()}
        </Text>
        <Button
          variant="tonal"
          label="Show icon dialog"
          onPress={() => open.set(true)}
          testID="demo-dialog-icon-open"
        />
      </View>
      <Dialog
        open={open()}
        onDismiss={() => open.set(false)}
        icon="share"
        headline="Share this item?"
        confirm={{
          label: "Share",
          onPress: () => {
            result.set("Shared");
            open.set(false);
          },
        }}
        dismiss={{ label: "Cancel", onPress: () => open.set(false) }}
        testID="demo-dialog-icon"
      >
        Anyone with the link will be able to view this item.
      </Dialog>
    </View>
  );
}

function CustomContentDialogDemo() {
  const open = signal(false);
  const name = signal("");
  const saved = signal("No name saved");

  return (
    <View class="relative h-96 w-full overflow-hidden rounded-md-md border border-md-outline-variant">
      <View class="flex-1 items-center justify-center gap-3 px-4">
        <Text class="text-md-body-md text-md-on-surface-variant" testID="demo-dialog-custom-result">
          {saved()}
        </Text>
        <Button
          variant="tonal"
          label="Edit profile"
          onPress={() => open.set(true)}
          testID="demo-dialog-custom-open"
        />
      </View>
      <Dialog
        open={open()}
        onDismiss={() => open.set(false)}
        headline="Edit profile"
        form={
          <TextField
            variant="outlined"
            label="Display name"
            value={name()}
            onChange={(next) => name.set(next)}
            testID="demo-dialog-custom-field"
          />
        }
        confirm={{
          label: "Save",
          onPress: () => {
            saved.set(name().length > 0 ? `Saved “${name()}”` : "Name is empty");
            open.set(false);
          },
        }}
        dismiss={{ label: "Cancel", onPress: () => open.set(false) }}
        testID="demo-dialog-custom"
      >
        Block content goes in the dialog's form slot, above the actions.
      </Dialog>
    </View>
  );
}

export const entry: Entry = {
  id: "dialogs",
  section: "components",
  group: "Containment",
  title: "Dialogs",
  description: "Dialogs provide important prompts in a user flow.",
  spec: "components/dialogs",
  examples: [
    { id: "basic", title: "Basic", source: "catalog", Demo: BasicDialogDemo },
    { id: "with-icon", title: "With icon", source: "catalog", Demo: IconDialogDemo },
    { id: "custom-content", title: "Custom content", source: "catalog", Demo: CustomContentDialogDemo },
    { id: "full-screen", title: "Full-screen", source: "spec" },
  ],
};
