/**
 * Navigation drawer — catalog entry (`docs/catalog-rebuild.md` §6
 * "Navigation").
 *
 * Modal, standard (permanent) and dismissible demos ported from
 * `showcase/pages/navigation.tsx`; each owns its own selection signal so
 * the panels stay independent. The Expressive update marks the drawer as
 * no longer recommended in favour of the navigation rail or navigation bar.
 */

import { signal, Text, View } from "nsh";

import { Button, NavigationDrawer, type NavigationDrawerItem } from "../../../src";
import type { Entry } from "../../model";

const DRAWER_ITEMS: NavigationDrawerItem[] = [
  { id: "inbox", label: "Inbox", icon: "mail" },
  { id: "starred", label: "Starred", icon: "star" },
  { id: "sent", label: "Sent", icon: "arrow-forward" },
  { id: "trash", label: "Trash", icon: "delete" },
];

function labelOf(id: string) {
  return DRAWER_ITEMS.find((item) => item.id === id)?.label ?? "Inbox";
}

function DrawerHeader() {
  return <Text class="text-md-title-lg text-md-on-surface">Mail</Text>;
}

function DrawerFooter() {
  return (
    <Text class="text-md-body-sm text-md-on-surface-variant">
      alex@mail.example · 12 unread
    </Text>
  );
}

function ModalDemo() {
  const open = signal(false);
  const value = signal("inbox");
  return (
    <View class="w-full flex-col gap-3">
      <View class="relative h-96 w-full overflow-hidden rounded-md-md border border-md-outline-variant bg-md-surface-container-lowest">
        <View class="flex-1 items-center justify-center p-4">
          <Button
            label="Open drawer"
            onPress={() => open.set(true)}
            testID="demo-drawer-modal-open"
          />
        </View>
        <NavigationDrawer
          variant="modal"
          open={open()}
          onDismiss={() => open.set(false)}
          items={DRAWER_ITEMS}
          value={value()}
          onChange={(id) => value.set(id)}
          header={<DrawerHeader />}
          footer={<DrawerFooter />}
          testID="demo-drawer-modal"
        />
      </View>
      <Text class="text-md-body-sm text-md-on-surface-variant" testID="demo-drawer-modal-selected">
        Selected: {labelOf(value())}
      </Text>
      <Text class="text-md-body-sm text-md-on-surface-variant">
        The modal drawer stays open on select — tap the scrim to dismiss.
      </Text>
    </View>
  );
}

function StandardDemo() {
  const value = signal("inbox");
  return (
    <View class="w-full flex-col gap-3">
      <View class="h-96 w-full flex-row overflow-hidden rounded-md-md border border-md-outline-variant">
        <NavigationDrawer
          variant="standard"
          items={DRAWER_ITEMS}
          value={value()}
          onChange={(id) => value.set(id)}
          header={<DrawerHeader />}
          footer={<DrawerFooter />}
          testID="demo-drawer-standard"
        />
        <View class="flex-1 items-center justify-center bg-md-surface-container-low">
          <Text class="text-md-body-md text-md-on-surface-variant">
            {labelOf(value())} panel
          </Text>
        </View>
      </View>
      <Text class="text-md-body-sm text-md-on-surface-variant">Selected: {labelOf(value())}</Text>
    </View>
  );
}

function DismissibleDemo() {
  const open = signal(true);
  const value = signal("inbox");
  return (
    <View class="w-full flex-col gap-3">
      <View class="flex-row items-center gap-3">
        <Button
          label="Toggle dock"
          onPress={() => open.update((v) => !v)}
          testID="demo-drawer-dismissible-toggle"
        />
        <Text class="flex-1 text-md-body-sm text-md-on-surface-variant">
          Dismissible: the dock gates on open — toggle it.
        </Text>
      </View>
      <View class="h-96 w-full flex-row overflow-hidden rounded-md-md border border-md-outline-variant">
        <NavigationDrawer
          variant="dismissible"
          open={open()}
          items={DRAWER_ITEMS}
          value={value()}
          onChange={(id) => value.set(id)}
          header={<DrawerHeader />}
          testID="demo-drawer-dismissible"
        />
        <View class="flex-1 items-center justify-center bg-md-surface-container-low">
          <Text class="text-md-body-md text-md-on-surface-variant">
            {labelOf(value())} panel
          </Text>
        </View>
      </View>
    </View>
  );
}

export const entry: Entry = {
  id: "navigation-drawer",
  section: "components",
  group: "Navigation",
  title: "Navigation drawer",
  description: "Navigation drawers let people switch between UI views on larger devices.",
  spec: "components/navigation-drawer",
  note:
    "Navigation drawer is no longer recommended in M3 Expressive — prefer the navigation rail on medium and expanded windows, or the navigation bar on compact ones.",
  examples: [
    { id: "modal", title: "Modal", source: "catalog", Demo: ModalDemo },
    { id: "standard", title: "Standard (permanent)", source: "catalog", Demo: StandardDemo },
    { id: "dismissible", title: "Dismissible", source: "catalog", Demo: DismissibleDemo },
  ],
};
