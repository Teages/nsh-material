/**
 * Side sheets — catalog entry (`docs/catalog-rebuild.md` §6
 * "Containment"). The standard demo docks the real `SideSheet` beside a
 * primary content pane; the modal demo opens the real overlay from a
 * trigger and previews the dismissed state in the pane behind it.
 */

import { signal, Text, View } from "nsh";

import { Button, SideSheet } from "../../../src";
import type { Entry } from "../../model";

function StandardSideSheetDemo() {
  const applied = signal(0);
  const dismissed = signal(0);
  const open = signal(true);
  const bodyFrame = signal("Body 0x0");
  const hostHeight = signal(0);

  return (
    // A determinate host height: the dock's height:100% and the body's
    // flex Scroll need allocatable space. Without it the header + actions
    // consume the whole collapsed host and the body is clipped away.
    <View class="h-96 w-full flex-row items-stretch overflow-hidden rounded-md-md border border-md-outline-variant">
      <View class="flex-1 flex-col gap-2 bg-md-surface-container-lowest p-4">
        <Text class="text-md-title-md text-md-on-surface">Primary content</Text>
        <Text class="text-md-body-md text-md-on-surface-variant">
          The standard side sheet stays visible beside this pane while people work with the
          content it complements.
        </Text>
        <Text class="text-md-body-sm text-md-on-surface-variant" testID="demo-side-sheet-standard-echo">
          {`Applied ${applied()} times · dismissed ${dismissed()} times`}
        </Text>
        <Text class="text-md-body-sm text-md-on-surface-variant" testID="demo-side-sheet-standard-body-frame">
          {bodyFrame()}
        </Text>
        <Text class="text-md-body-sm text-md-on-surface-variant" testID="demo-side-sheet-standard-host-frame">
          {`Host ${hostHeight()}`}
        </Text>
        {!open() ? (
          <Button
            variant="tonal"
            size="sm"
            label="Reopen side sheet"
            onPress={() => open.set(true)}
            testID="demo-side-sheet-standard-reopen"
          />
        ) : null}
      </View>
      <View
        style={{ alignSelf: "stretch" }}
        testID="demo-side-sheet-standard-host"
        onLayout={(frame) => hostHeight.set(Math.round(frame.size.height))}
      >
        <SideSheet
          variant="standard"
          open={open()}
          headline="Filters"
          leadingIcon="settings"
          actions={[
            { label: "Apply", onPress: () => applied.update((n) => n + 1) },
            { label: "Reset", onPress: () => applied.set(0) },
          ]}
          onDismiss={() => {
            dismissed.update((n) => n + 1);
            open.set(false);
          }}
          testID="demo-side-sheet-standard"
        >
          <View
            testID="demo-side-sheet-standard-body"
            onLayout={(frame) =>
              bodyFrame.set(`Body ${Math.round(frame.size.width)}x${Math.round(frame.size.height)}`)
            }
            class="flex-col gap-2"
          >
            <Text
              class="text-md-body-md text-md-on-surface"
              testID="demo-side-sheet-standard-body-text"
            >
              Choose the photos and albums this view should include.
            </Text>
            <Text class="text-md-body-sm text-md-on-surface-variant">
              The close affordance stays in the header, as the accessibility guidance requires.
            </Text>
          </View>
        </SideSheet>
      </View>
    </View>
  );
}

function ModalSideSheetDemo() {
  const open = signal(false);
  const choice = signal("No choice yet");

  return (
    <View
      testID="demo-side-sheet-modal"
      class="relative h-96 w-full flex-col overflow-hidden rounded-md-md border border-md-outline-variant bg-md-surface-container-lowest"
    >
      <View class="flex-1 items-center justify-center gap-3 px-4">
        <Text class="text-md-body-md text-md-on-surface-variant" testID="demo-side-sheet-modal-echo">
          {choice()}
        </Text>
        <Button
          variant="tonal"
          label="Open side sheet"
          onPress={() => open.set(true)}
          testID="demo-side-sheet-open"
        />
      </View>
      {/* The wrapper carries the modal demo id; the dock's own testID
          keeps the close affordance at demo-side-sheet-close. */}
      <SideSheet
        variant="modal"
        open={open()}
        onDismiss={() => open.set(false)}
        headline="Photo details"
        leadingIcon="image"
        actions={[
          {
            label: "Save",
            onPress: () => {
              choice.set("Saved to the album");
              open.set(false);
            },
          },
          {
            label: "Cancel",
            onPress: () => {
              choice.set("Cancelled");
              open.set(false);
            },
          },
        ]}
        testID="demo-side-sheet"
      >
        <View class="flex-col gap-2">
          <Text class="text-md-body-md text-md-on-surface">
            This modal sheet is anchored to the side of the screen above a scrim. Dismiss it with
            the close button, the scrim, or Escape before using the content behind it.
          </Text>
        </View>
      </SideSheet>
    </View>
  );
}

export const entry: Entry = {
  id: "side-sheets",
  section: "components",
  group: "Containment",
  title: "Side sheets",
  description: "Side sheets show secondary content anchored to the side of the screen.",
  spec: "components/side-sheets",
  examples: [
    { id: "standard", title: "Standard", source: "spec", Demo: StandardSideSheetDemo },
    { id: "modal", title: "Modal", source: "spec", Demo: ModalSideSheetDemo },
  ],
};
