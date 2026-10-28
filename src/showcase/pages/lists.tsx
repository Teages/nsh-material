/**
 * Showcase page "Lists": a basic pressable contact list, the same list with
 * a selected row (selection follows presses), a settings list with dividers
 * between the rows, and the expressive additions — an overline/trailing-text
 * three-line row, a disabled row and the segmented variant.
 */

import { Scroll, Text, View, signal, token } from "nsh";
import { List, ListItem } from "../../md3/list";
import { Divider } from "../../md3/divider";
import { Icon } from "../../md3/icon";
import { DemoSection } from "../ui";

const CONTACTS = [
  { id: "alice", icon: "person", headline: "Alice Johnson", supporting: "Product designer" },
  { id: "mail", icon: "mail", headline: "Welcome aboard", supporting: "Re: design review notes" },
  { id: "phone", icon: "phone", headline: "Mom", supporting: "Mobile · (555) 010-1234" },
] as const;

export function ListsPage() {
  const pressed = signal("nothing yet");
  const selected = signal("mail");
  const opened = signal("nothing yet");

  const selectedLabel =
    () => CONTACTS.find((c) => c.id === selected())?.headline ?? "—";

  const contactRow = (c: (typeof CONTACTS)[number], mode: "log" | "select") => (
    <ListItem
      headline={c.headline}
      supporting={c.supporting}
      leading={
        <View class="h-10 w-10 items-center justify-center">
          <Icon name={c.icon} size={24} color={token("md-on-surface-variant")} />
        </View>
      }
      trailing={<Text class="text-md-body-lg text-md-on-surface-variant">›</Text>}
      selected={mode === "select" && selected() === c.id}
      onPress={() => {
        if (mode === "select") {
          selected.set(c.id);
        } else {
          pressed.set(c.headline);
        }
      }}
      testID={mode === "select" ? `demo-listitem-select-${c.id}` : `demo-listitem-${c.id}`}
    />
  );

  return (
    <Scroll class="flex-1">
      <View class="flex-col gap-8 p-4 pb-8">
        <DemoSection
          title="Basic list"
          description="Rows with a leading icon, headline, supporting text and a chevron — press one."
        >
          <View class="gap-3 self-stretch">
            <List class="overflow-hidden border border-md-outline-variant">
              <Each of={CONTACTS} key={(c) => c.id}>
                {(c) => contactRow(c(), "log")}
              </Each>
            </List>
            <Text class="text-md-body-sm text-md-on-surface-variant">
              Last pressed: {pressed()}
            </Text>
          </View>
        </DemoSection>

        <DemoSection
          title="Selected"
          description="The same rows with MD3 selection — the highlighted row follows your press."
        >
          <View class="gap-3 self-stretch">
            <List class="overflow-hidden border border-md-outline-variant">
              <Each of={CONTACTS} key={(c) => c.id}>
                {(c) => contactRow(c(), "select")}
              </Each>
            </List>
            <Text class="text-md-body-sm text-md-on-surface-variant">
              Selected: {selectedLabel()}
            </Text>
          </View>
        </DemoSection>

        <DemoSection
          title="With dividers"
          description="A settings-style list with full-width dividers between the rows."
        >
          <View class="gap-3 self-stretch">
            <List class="overflow-hidden border border-md-outline-variant">
              <ListItem
                headline="General"
                supporting="Language, region, units"
                leading={
                  <View class="h-10 w-10 items-center justify-center">
                    <Icon name="settings" size={24} color={token("md-on-surface-variant")} />
                  </View>
                }
                trailing={<Text class="text-md-body-lg text-md-on-surface-variant">›</Text>}
                onPress={() => opened.set("General")}
                testID="demo-listitem-general"
              />
              <Divider />
              <ListItem
                headline="Notifications"
                supporting="Push, email, digests"
                leading={
                  <View class="h-10 w-10 items-center justify-center">
                    <Icon name="bell" size={24} color={token("md-on-surface-variant")} />
                  </View>
                }
                trailing={<Text class="text-md-body-lg text-md-on-surface-variant">›</Text>}
                onPress={() => opened.set("Notifications")}
                testID="demo-listitem-notifications"
              />
              <Divider />
              <ListItem
                headline="Appearance"
                supporting="Theme, accent, icon shape"
                leading={
                  <View class="h-10 w-10 items-center justify-center">
                    <Icon name="palette" size={24} color={token("md-on-surface-variant")} />
                  </View>
                }
                trailing={<Text class="text-md-body-lg text-md-on-surface-variant">›</Text>}
                onPress={() => opened.set("Appearance")}
                testID="demo-listitem-appearance"
              />
            </List>
            <Text class="text-md-body-sm text-md-on-surface-variant">
              Last opened: {opened()}
            </Text>
          </View>
        </DemoSection>

        <DemoSection
          title="Lines, segments & states"
          description="The expressive additions: an overline + trailing-text three-line row, a disabled row, and the segmented variant — non-pressable rows separated by a 2dp gap."
        >
          <View class="gap-3 self-stretch">
            <List class="overflow-hidden border border-md-outline-variant">
              <ListItem
                overline="Over"
                headline="Three-line row"
                supporting="Overline, headline and supporting text"
                trailingText="9:41"
                leading="star"
                testID="demo-listitem-overline"
              />
              <ListItem
                headline="Frozen"
                supporting="Disabled rows reject presses"
                leading="cancel"
                disabled
                testID="demo-listitem-disabled"
              />
            </List>
            <List variant="segmented" class="overflow-hidden border border-md-outline-variant">
              <ListItem headline="Segment A" testID="demo-seg-a" />
              <ListItem headline="Segment B" trailingText="ALT" testID="demo-seg-b" />
            </List>
          </View>
        </DemoSection>
      </View>
    </Scroll>
  );
}
