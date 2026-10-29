/**
 * Bottom sheets — catalog entry (`docs/catalog-rebuild.md` §6
 * "Containment"). The modal and standard variants come from the legacy
 * `showcase/pages/overlays.tsx` demos; the nested-scroll example is the
 * same modal sheet with its own bounded `Scroll` inside the sheet.
 */

import { Scroll, signal, Text, View } from "nsh";

import { BottomSheet, Button, List, ListItem } from "../../../src";
import type { Entry } from "../../model";

function ModalSheetDemo() {
  const open = signal(false);
  const pick = signal("No action chosen");

  return (
    <View class="relative h-96 w-full overflow-hidden rounded-md-md border border-md-outline-variant">
      <View class="flex-1 items-center justify-center gap-3 px-4">
        <Text class="text-md-body-md text-md-on-surface-variant">{pick()}</Text>
        <Button
          variant="tonal"
          label="Open sheet"
          onPress={() => open.set(true)}
          testID="demo-sheet-modal-open"
        />
      </View>
      <BottomSheet
        open={open()}
        onDismiss={() => open.set(false)}
        testID="demo-sheet-modal"
      >
        <Text class="pb-2 text-md-title-md text-md-on-surface">Actions</Text>
        <List class="rounded-md-md">
          <ListItem
            headline="Share"
            leading="share"
            onPress={() => {
              pick.set("Shared");
              open.set(false);
            }}
            testID="demo-sheet-modal-share"
          />
          <ListItem
            headline="Edit"
            leading="edit"
            onPress={() => {
              pick.set("Edited");
              open.set(false);
            }}
            testID="demo-sheet-modal-edit"
          />
          <ListItem
            headline="Delete"
            leading="delete"
            onPress={() => {
              pick.set("Deleted");
              open.set(false);
            }}
            testID="demo-sheet-modal-delete"
          />
        </List>
      </BottomSheet>
    </View>
  );
}

function StandardSheetDemo() {
  const pick = signal("Standard dock — inline, no scrim");

  return (
    <View class="w-full overflow-hidden rounded-md-md border border-md-outline-variant">
      <View class="items-center gap-1 px-4 py-3">
        <Text class="text-md-body-md text-md-on-surface-variant" testID="demo-sheet-standard-status">
          {pick()}
        </Text>
      </View>
      <BottomSheet
        variant="standard"
        open
        onHandlePress={() => pick.set("Handle pressed")}
        testID="demo-sheet-standard"
      >
        <List class="rounded-md-md">
          <ListItem
            headline="Archive"
            leading="download"
            onPress={() => pick.set("Archived")}
            testID="demo-sheet-standard-archive"
          />
          <ListItem
            headline="Duplicate"
            leading="add"
            onPress={() => pick.set("Duplicated")}
            testID="demo-sheet-standard-duplicate"
          />
        </List>
      </BottomSheet>
    </View>
  );
}

const NESTED_ROWS = [
  "Inbox",
  "Starred",
  "Snoozed",
  "Sent",
  "Drafts",
  "Archive",
  "Spam",
  "Trash",
  "Labels",
  "Settings",
] as const;

function NestedScrollSheetDemo() {
  const open = signal(false);
  const pick = signal("Nothing picked yet");

  return (
    <View class="relative h-96 w-full overflow-hidden rounded-md-md border border-md-outline-variant">
      <View class="flex-1 items-center justify-center gap-3 px-4">
        <Text class="text-md-body-md text-md-on-surface-variant">{pick()}</Text>
        <Button
          variant="tonal"
          label="Open scrolling sheet"
          onPress={() => open.set(true)}
          testID="demo-sheet-nested-open"
        />
      </View>
      <BottomSheet
        open={open()}
        onDismiss={() => open.set(false)}
        testID="demo-sheet-nested"
      >
        <Text class="pb-2 text-md-title-md text-md-on-surface">Mailboxes</Text>
        <Scroll class="h-56" contentClass="gap-0">
          <List class="rounded-md-md">
            {NESTED_ROWS.map((row) => (
              <ListItem
                headline={row}
                leading="mail"
                onPress={() => {
                  pick.set(`Opened ${row}`);
                  open.set(false);
                }}
                testID={`demo-sheet-nested-${row.toLowerCase()}`}
              />
            ))}
          </List>
        </Scroll>
      </BottomSheet>
    </View>
  );
}

export const entry: Entry = {
  id: "bottom-sheets",
  section: "components",
  group: "Containment",
  title: "Bottom sheets",
  description: "Bottom sheets show secondary content anchored to the bottom of the screen.",
  spec: "components/bottom-sheets",
  examples: [
    { id: "modal", title: "Modal", source: "catalog", Demo: ModalSheetDemo },
    { id: "standard", title: "Standard", source: "catalog", Demo: StandardSheetDemo },
    { id: "nested-scroll", title: "Nested scroll", source: "catalog", Demo: NestedScrollSheetDemo },
  ],
};
