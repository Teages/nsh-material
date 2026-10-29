/**
 * Menus — catalog entry (`docs/catalog-rebuild.md` §2.3/§6 "Selection").
 *
 * Ported from `showcase/pages/overlays.tsx`. `Menu` + `MenuItem` +
 * `MenuDivider` cover the basic, grouped and exposed-dropdown forms; the
 * panel has no inner scroll or height cap (tokens/menu.json notExposed
 * `scrolling`), no submenu API (cascading), and there is no editable or
 * multi-autocomplete field, so those examples stay placeholders.
 */

import type { JSX } from "nsh";
import { signal, Text, View } from "nsh";

import { Button, Menu, MenuDivider, MenuItem } from "../../../src";
import type { Entry } from "../../model";

function Caption(props: { testID?: string; children?: JSX.Element }) {
  return (
    <View testID={props.testID}>
      <Text class="text-md-body-sm text-md-on-surface-variant">{props.children}</Text>
    </View>
  );
}

function BasicMenuDemo() {
  const open = signal(false);
  const pick = signal("List view");
  return (
    <View class="relative h-96 self-stretch overflow-hidden rounded-md-md border border-md-outline-variant">
      <View class="flex-col items-start gap-3 p-4">
        <Text class="text-md-body-md text-md-on-surface-variant">Sort by: {pick()}</Text>
        <View class="relative">
          <Button
            variant="outlined"
            label="Open menu"
            onPress={() => open.set(true)}
            testID="demo-menu-open"
          />
          <Menu open={open()} onDismiss={() => open.set(false)} testID="demo-menu">
            <MenuItem
              label="List view"
              selected={pick() === "List view"}
              onPress={() => {
                pick.set("List view");
                open.set(false);
              }}
              testID="demo-menu-list"
            />
            <MenuItem
              label="Grid view"
              selected={pick() === "Grid view"}
              onPress={() => {
                pick.set("Grid view");
                open.set(false);
              }}
              testID="demo-menu-grid"
            />
            <MenuItem
              label="Compact view"
              selected={pick() === "Compact view"}
              onPress={() => {
                pick.set("Compact view");
                open.set(false);
              }}
              testID="demo-menu-compact"
            />
          </Menu>
        </View>
        <Caption testID="demo-menu-caption">Selected: {pick()}</Caption>
      </View>
    </View>
  );
}

function GroupedMenuDemo() {
  const open = signal(false);
  const pick = signal("Rename");
  return (
    <View class="relative h-96 self-stretch overflow-hidden rounded-md-md border border-md-outline-variant">
      <View class="flex-col items-start gap-3 p-4">
        <Text class="text-md-body-md text-md-on-surface-variant">Last action: {pick()}</Text>
        <View class="relative">
          <Button
            variant="tonal"
            label="Open grouped menu"
            onPress={() => open.set(true)}
            testID="demo-menu-grouped-open"
          />
          <Menu open={open()} onDismiss={() => open.set(false)} testID="demo-menu-grouped">
            <MenuItem
              label="Cut"
              trailingText="⌘X"
              onPress={() => {
                pick.set("Cut");
                open.set(false);
              }}
              testID="demo-menu-grouped-cut"
            />
            <MenuItem
              label="Copy"
              trailingText="⌘C"
              onPress={() => {
                pick.set("Copy");
                open.set(false);
              }}
              testID="demo-menu-grouped-copy"
            />
            <MenuItem
              label="Paste"
              trailingText="⌘V"
              onPress={() => {
                pick.set("Paste");
                open.set(false);
              }}
              testID="demo-menu-grouped-paste"
            />
            <MenuDivider testID="demo-menu-grouped-divider" />
            <MenuItem
              label="Rename"
              trailingText="F2"
              onPress={() => {
                pick.set("Rename");
                open.set(false);
              }}
              testID="demo-menu-grouped-rename"
            />
            <MenuItem
              label="Delete"
              trailingText="⌫"
              onPress={() => {
                pick.set("Delete");
                open.set(false);
              }}
              testID="demo-menu-grouped-delete"
            />
          </Menu>
        </View>
        <Caption>A divider groups the editing and file commands.</Caption>
      </View>
    </View>
  );
}

export const entry: Entry = {
  id: "menus",
  section: "components",
  group: "Selection",
  title: "Menus",
  description: "Menus display a list of choices on a temporary surface.",
  spec: "components/menus",
  examples: [
    { id: "basic", title: "Basic", source: "catalog", Demo: BasicMenuDemo },
    { id: "grouped", title: "Grouped", source: "catalog", Demo: GroupedMenuDemo },
    {
      id: "cascading",
      title: "Cascading",
      description: "A menu item that opens a submenu.",
      source: "spec",
    },
    { id: "scrollable", title: "Scrollable", source: "catalog" },
    {
      id: "exposed-dropdown",
      title: "Exposed dropdown",
      description: "A text field that opens a menu of choices in place of typing.",
      source: "spec",
    },
    {
      id: "editable-exposed-dropdown",
      title: "Editable exposed dropdown",
      description: "A text field that accepts typing and also opens a menu of choices.",
      source: "spec",
    },
    {
      id: "multi-autocomplete",
      title: "Multi-autocomplete",
      description: "A field that suggests matches and collects several of them as chips.",
      source: "spec",
    },
  ],
};
