/**
 * Toolbars — catalog entry (`docs/catalog-rebuild.md` §2.3/§6
 * "Navigation").
 *
 * The expressive variants are the floating toolbar and the docked toolbar;
 * the catalog's bottom app bar is the docked variant (§2.3, §2.6) and its
 * rows are the ones §6 marks as missing. The floating toolbar only ships
 * the expandable behaviour, so the §6 horizontal/vertical compound rows are
 * split per B.12 into expandable (demo) + overflowing/scrollable
 * (placeholders); docked toolbars have no component and stay demo-less.
 */

import { signal, Text, View } from "nsh";

import { Button, Fab, FloatingToolbar, type FloatingToolbarItem } from "../../../src";
import type { Entry } from "../../model";

const TOOLBAR_ITEMS: FloatingToolbarItem[] = [
  { id: "edit", label: "Edit", icon: "edit" },
  { id: "photos", label: "Photos", icon: "image" },
  { id: "share", label: "Share", icon: "share" },
  { id: "delete", label: "Delete", icon: "delete" },
];

function labelOf(id: string) {
  return TOOLBAR_ITEMS.find((item) => item.id === id)?.label ?? "Edit";
}

/** The horizontal/vertical floating toolbar with its controlled expand
 * toggle — the layout spring morphs the icon pill into the labeled bar. */
function expandableDemo(direction: "horizontal" | "vertical") {
  return function ExpandableDemo() {
    const expanded = signal(false);
    const value = signal("edit");
    const testID = `demo-toolbar-${direction}`;
    return (
      <View class="w-full flex-col gap-3">
        <View
          class={
            direction === "horizontal"
              ? "h-44 w-full items-center justify-center overflow-hidden rounded-md-md border border-md-outline-variant bg-md-surface-container-lowest"
              : "h-80 w-full items-center justify-center overflow-hidden rounded-md-md border border-md-outline-variant bg-md-surface-container-lowest"
          }
        >
          <FloatingToolbar
            items={TOOLBAR_ITEMS}
            expanded={expanded()}
            direction={direction}
            value={value()}
            onChange={(id) => value.set(id)}
            testID={testID}
          />
        </View>
        <View class="flex-row gap-3">
          <Button
            label={expanded() ? "Collapse toolbar" : "Expand toolbar"}
            onPress={() => expanded.update((v) => !v)}
            testID={`${testID}-toggle`}
          />
        </View>
        <Text class="text-md-body-sm text-md-on-surface-variant">
          Expanded: {expanded() ? "yes" : "no"}
        </Text>
        <Text class="text-md-body-sm text-md-on-surface-variant">
          Selected: {labelOf(value())}
        </Text>
      </View>
    );
  };
}

const HorizontalExpandableDemo = expandableDemo("horizontal");
const VerticalExpandableDemo = expandableDemo("vertical");

function WithFabDemo() {
  const value = signal("edit");
  const presses = signal(0);
  return (
    <View class="w-full flex-col gap-3">
      <View class="h-40 w-full flex-row items-center justify-center gap-4 overflow-hidden rounded-md-md border border-md-outline-variant bg-md-surface-container-lowest">
        <FloatingToolbar
          items={TOOLBAR_ITEMS}
          expanded={false}
          value={value()}
          onChange={(id) => value.set(id)}
          testID="demo-toolbar-with-fab"
        />
        <Fab
          size="small"
          icon="add"
          accessibilityLabel="Create"
          onPress={() => presses.update((n) => n + 1)}
          testID="demo-toolbar-with-fab-fab"
        />
      </View>
      <Text class="text-md-body-sm text-md-on-surface-variant">
        Selected: {labelOf(value())} · FAB pressed: {presses()}
      </Text>
    </View>
  );
}

function CenteredWithFabDemo() {
  const value = signal("edit");
  return (
    <View class="w-full flex-col gap-3">
      <View class="h-48 w-full flex-col items-center justify-center gap-4 overflow-hidden rounded-md-md border border-md-outline-variant bg-md-surface-container-lowest">
        <FloatingToolbar
          items={TOOLBAR_ITEMS}
          expanded={true}
          value={value()}
          onChange={(id) => value.set(id)}
          testID="demo-toolbar-centered"
        />
        <Fab size="small" icon="add" accessibilityLabel="Create" testID="demo-toolbar-centered-fab" />
      </View>
      <Text class="text-md-body-sm text-md-on-surface-variant">Selected: {labelOf(value())}</Text>
    </View>
  );
}

export const entry: Entry = {
  id: "toolbars",
  section: "components",
  group: "Navigation",
  title: "Toolbars",
  description: "Toolbars display frequently used actions relevant to the current page.",
  spec: "components/toolbars",
  examples: [
    {
      id: "floating-horizontal-expandable",
      title: "Floating horizontal — expandable",
      description: "A pill of actions that expands into a labeled bar.",
      source: "catalog",
      Demo: HorizontalExpandableDemo,
    },
    {
      id: "floating-horizontal-overflowing",
      title: "Floating horizontal — overflowing",
      description: "Actions that do not fit collapse into an overflow menu.",
      source: "catalog",
    },
    {
      id: "floating-horizontal-scrollable",
      title: "Floating horizontal — scrollable",
      description: "Actions that scroll within the toolbar.",
      source: "catalog",
    },
    {
      id: "floating-vertical-expandable",
      title: "Floating vertical — expandable",
      description: "The same action pill turned on its side, expanding into labels.",
      source: "catalog",
      Demo: VerticalExpandableDemo,
    },
    {
      id: "floating-vertical-overflowing",
      title: "Floating vertical — overflowing",
      description: "Vertical actions that do not fit collapse into an overflow menu.",
      source: "catalog",
    },
    {
      id: "floating-vertical-scrollable",
      title: "Floating vertical — scrollable",
      description: "Vertical actions that scroll within the toolbar.",
      source: "catalog",
    },
    {
      id: "floating-with-fab",
      title: "Floating with FAB",
      description: "A floating toolbar paired with a FAB.",
      source: "catalog",
      Demo: WithFabDemo,
    },
    {
      id: "floating-centered-with-fab",
      title: "Floating centered with FAB",
      description: "A floating toolbar centered above the FAB.",
      source: "catalog",
      Demo: CenteredWithFabDemo,
    },
    { id: "docked-simple", title: "Docked simple", source: "spec" },
    { id: "docked-with-fab", title: "Docked with FAB", source: "spec" },
    { id: "docked-overflow", title: "Docked overflow", source: "spec" },
    { id: "docked-exit-always", title: "Docked exit-always", source: "spec" },
    {
      id: "docked-arrangements",
      title: "Docked arrangements",
      description: "Actions arranged left, centered, or split around the FAB.",
      source: "spec",
    },
    {
      id: "docked-vibrant",
      title: "Docked vibrant",
      description: "The vibrant color style, for greater emphasis.",
      source: "spec",
    },
  ],
};
