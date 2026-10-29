/**
 * Lists — catalog entry (`docs/catalog-rebuild.md` §6 "Containment").
 * Ported from `showcase/pages/lists.tsx`. Only what the real `List` /
 * `ListItem` API supports gets a demo: line counts, press, child action,
 * single/multi selection and the segmented variant. Expansion, long-press
 * mode change and swipe to dismiss have no API in this library, so those
 * examples keep their placeholders.
 */

import { signal, Text, View } from "nsh";

import { IconButton, List, ListItem } from "../../../src";
import type { Entry } from "../../model";

const MAIL = [
  { id: "alice", icon: "person", headline: "Alice Johnson", supporting: "Product designer" },
  { id: "mail", icon: "mail", headline: "Welcome aboard", supporting: "Re: design review notes" },
  { id: "phone", icon: "phone", headline: "Mom", supporting: "Mobile · (555) 010-1234" },
] as const;

const SETTINGS = [
  { id: "inbox", icon: "mail", headline: "Inbox", supporting: "Unread messages" },
  { id: "starred", icon: "star", headline: "Starred", supporting: "Pinned conversations" },
  { id: "archive", icon: "download", headline: "Archive", supporting: "Everything saved" },
] as const;

function OneLineListDemo() {
  return (
    <View class="w-full">
      <List class="overflow-hidden border border-md-outline-variant">
        <ListItem headline="Inbox" leading="mail" testID="demo-list-oneline-inbox" />
        <ListItem headline="Starred" leading="star" testID="demo-list-oneline-starred" />
        <ListItem headline="Archive" leading="download" testID="demo-list-oneline-archive" />
      </List>
    </View>
  );
}

function TwoLineListDemo() {
  return (
    <View class="w-full">
      <List class="overflow-hidden border border-md-outline-variant">
        <Each of={MAIL} key={(item) => item.id}>
          {(item) => (
            <ListItem
              headline={item().headline}
              supporting={item().supporting}
              leading={item().icon}
              testID={`demo-list-twoline-${item().id}`}
            />
          )}
        </Each>
      </List>
    </View>
  );
}

function ThreeLineListDemo() {
  return (
    <View class="w-full">
      <List class="overflow-hidden border border-md-outline-variant">
        <ListItem
          overline="Overline"
          headline="Three-line row"
          supporting="Overline, headline and supporting text"
          trailingText="9:41"
          leading="star"
          testID="demo-list-threeline"
        />
        <ListItem
          overline="Updates"
          headline="Another three-line row"
          supporting="The row grows to the 88dp height"
          trailingText="Now"
          leading="bell"
          testID="demo-list-threeline-2"
        />
      </List>
    </View>
  );
}

function ClickableListDemo() {
  const pressed = signal("nothing yet");

  return (
    <View class="w-full flex-col gap-3">
      <List class="overflow-hidden border border-md-outline-variant">
        <Each of={MAIL} key={(item) => item.id}>
          {(item) => (
            <ListItem
              headline={item().headline}
              supporting={item().supporting}
              leading={item().icon}
              onPress={() => pressed.set(item().headline)}
              testID={`demo-list-clickable-${item().id}`}
            />
          )}
        </Each>
      </List>
      <Text class="text-md-body-sm text-md-on-surface-variant" testID="demo-list-clickable-status">
        Last pressed: {pressed()}
      </Text>
    </View>
  );
}

function ChildActionListDemo() {
  const rowPresses = signal(0);
  const actionPresses = signal(0);

  return (
    <View class="w-full flex-col gap-3">
      <List class="overflow-hidden border border-md-outline-variant">
        <ListItem
          headline="Download report"
          supporting="Press the row or the trailing action"
          leading="download"
          trailing={
            <IconButton
              variant="standard"
              icon="star"
              accessibilityLabel="Star report"
              onPress={() => actionPresses.update((n) => n + 1)}
              testID="demo-list-child-action"
            />
          }
          onPress={() => rowPresses.update((n) => n + 1)}
          testID="demo-list-child-row"
        />
      </List>
      <Text class="text-md-body-sm text-md-on-surface-variant" testID="demo-list-child-row-presses">
        Row pressed {rowPresses()} times
      </Text>
      <Text class="text-md-body-sm text-md-on-surface-variant" testID="demo-list-child-action-presses">
        Action pressed {actionPresses()} times
      </Text>
    </View>
  );
}

function SingleSelectionListDemo() {
  const selected = signal("inbox");

  return (
    <View class="w-full flex-col gap-3">
      <List class="overflow-hidden border border-md-outline-variant">
        <Each of={SETTINGS} key={(item) => item.id}>
          {(item) => (
            <ListItem
              headline={item().headline}
              supporting={item().supporting}
              leading={item().icon}
              selected={selected() === item().id}
              onPress={() => selected.set(item().id)}
              testID={`demo-list-single-${item().id}`}
            />
          )}
        </Each>
      </List>
      <Text class="text-md-body-sm text-md-on-surface-variant" testID="demo-list-single-status">
        Selected: {selected()}
      </Text>
    </View>
  );
}

function MultiSelectionListDemo() {
  const chosen = signal<string[]>(["inbox"]);

  const toggle = (id: string) => {
    chosen.update((list) =>
      list.includes(id) ? list.filter((entry) => entry !== id) : [...list, id],
    );
  };

  return (
    <View class="w-full flex-col gap-3">
      <List class="overflow-hidden border border-md-outline-variant">
        <Each of={SETTINGS} key={(item) => item.id}>
          {(item) => (
            <ListItem
              headline={item().headline}
              supporting={item().supporting}
              leading={item().icon}
              selected={chosen().includes(item().id)}
              onPress={() => toggle(item().id)}
              testID={`demo-list-multi-${item().id}`}
            />
          )}
        </Each>
      </List>
      <Text class="text-md-body-sm text-md-on-surface-variant" testID="demo-list-multi-status">
        {chosen().length} selected: {chosen().join(", ")}
      </Text>
    </View>
  );
}

function SegmentedListDemo() {
  return (
    <View class="w-full">
      <List
        variant="segmented"
        class="overflow-hidden border border-md-outline-variant"
        testID="demo-list-segmented"
      >
        <ListItem headline="Segment A" testID="demo-list-segmented-a" />
        <ListItem headline="Segment B" trailingText="ALT" testID="demo-list-segmented-b" />
      </List>
    </View>
  );
}

export const entry: Entry = {
  id: "lists",
  section: "components",
  group: "Containment",
  title: "Lists",
  description: "Lists are continuous, vertical indexes of text or images.",
  spec: "components/lists",
  examples: [
    { id: "one-line", title: "One-line", source: "catalog", Demo: OneLineListDemo },
    { id: "two-line", title: "Two-line", source: "catalog", Demo: TwoLineListDemo },
    { id: "three-line", title: "Three-line", source: "catalog", Demo: ThreeLineListDemo },
    { id: "clickable", title: "Clickable", source: "catalog", Demo: ClickableListDemo },
    {
      id: "clickable-with-child-action",
      title: "Clickable with child action",
      source: "catalog",
      Demo: ChildActionListDemo,
    },
    { id: "single-selection", title: "Single selection", source: "catalog", Demo: SingleSelectionListDemo },
    { id: "multi-selection", title: "Multi selection", source: "catalog", Demo: MultiSelectionListDemo },
    { id: "segmented", title: "Segmented", source: "spec", Demo: SegmentedListDemo },
    { id: "segmented-with-expansion", title: "Segmented with expansion", source: "spec" },
    { id: "long-press-mode-change", title: "Long-press mode change", source: "spec" },
    { id: "swipe-to-dismiss", title: "Swipe to dismiss", source: "spec" },
  ],
};
