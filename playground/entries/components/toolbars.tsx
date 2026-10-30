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

import { Scroll, signal, Text, View } from "nsh";

import {
  Button,
  DockedToolbar,
  Fab,
  FloatingToolbar,
  type FloatingToolbarItem,
} from "../../../src";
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

const MANY_ITEMS: FloatingToolbarItem[] = [
  { id: "edit", label: "Edit", icon: "edit" },
  { id: "photos", label: "Photos", icon: "image" },
  { id: "share", label: "Share", icon: "share" },
  { id: "delete", label: "Delete", icon: "delete" },
  { id: "favorite", label: "Favorite", icon: "favorite" },
  { id: "star", label: "Star", icon: "star" },
];

/** Overflowing floating toolbar: the measured capacity hides the trailing
 * actions behind the official trailing overflow menu (hub Resizing/Floating
 * "If there's not enough space for all items, put them in an overflow menu
 * in the trailing slot"). */
function overflowingDemo(direction: "horizontal" | "vertical") {
  return function OverflowingDemo() {
    const value = signal("edit");
    const hidden = signal(0);
    const testID = `demo-toolbar-overflow-${direction}`;
    return (
      <View class="w-full flex-col gap-3">
        <View
          class={
            direction === "horizontal"
              ? "h-24 w-52 items-center justify-center rounded-md-md border border-md-outline-variant bg-md-surface-container-lowest"
              : "h-40 w-24 items-center justify-center rounded-md-md border border-md-outline-variant bg-md-surface-container-lowest"
          }
        >
          <FloatingToolbar
            items={MANY_ITEMS}
            expanded={false}
            direction={direction}
            value={value()}
            onChange={(id) => value.set(id)}
            overflow="menu"
            maxSize={direction === "horizontal" ? 208 : 160}
            onOverflowChange={(state) => hidden.set(state.hidden)}
            testID={testID}
          />
        </View>
        <Text class="text-md-body-sm text-md-on-surface-variant">
          Hidden behind overflow: {hidden()} · Selected: {labelOf(value())}
        </Text>
      </View>
    );
  };
}

/** Scrollable floating toolbar: the androidx with-FAB content-scroll
 * technique, opted into for the catalog's scrollable row. The hub's
 * overflow-menu rule is the default (see the overflowing demos); scroll
 * is an explicit alternative, never both at once. */
function scrollableDemo(direction: "horizontal" | "vertical") {
  return function ScrollableDemo() {
    const value = signal("edit");
    const testID = `demo-toolbar-scroll-${direction}`;
    return (
      <View class="w-full flex-col gap-3">
        <View
          class={
            direction === "horizontal"
              ? "h-24 w-52 items-center justify-center rounded-md-md border border-md-outline-variant bg-md-surface-container-lowest"
              : "h-40 w-24 items-center justify-center rounded-md-md border border-md-outline-variant bg-md-surface-container-lowest"
          }
        >
          <FloatingToolbar
            items={MANY_ITEMS}
            expanded={false}
            direction={direction}
            value={value()}
            onChange={(id) => value.set(id)}
            overflow="scroll"
            maxSize={direction === "horizontal" ? 208 : 160}
            testID={testID}
          />
        </View>
        <Text class="text-md-body-sm text-md-on-surface-variant">
          Selected: {labelOf(value())} — drag the toolbar to reveal more
        </Text>
      </View>
    );
  };
}

const HorizontalOverflowingDemo = overflowingDemo("horizontal");
const VerticalOverflowingDemo = overflowingDemo("vertical");
const HorizontalScrollableDemo = scrollableDemo("horizontal");
const VerticalScrollableDemo = scrollableDemo("vertical");

function DockedSimpleDemo() {
  const value = signal("edit");
  return (
    <View class="w-full flex-col gap-3">
      <View class="rounded-md-md border border-md-outline-variant">
        <DockedToolbar
          items={TOOLBAR_ITEMS}
          value={value()}
          onChange={(id) => value.set(id)}
          testID="demo-docked-simple"
        />
      </View>
      <Text class="text-md-body-sm text-md-on-surface-variant">
        Selected: {labelOf(value())}
      </Text>
    </View>
  );
}

function DockedWithFabDemo() {
  const value = signal("edit");
  const presses = signal(0);
  return (
    <View class="w-full flex-col gap-3">
      <View class="rounded-md-md border border-md-outline-variant">
        <DockedToolbar
          items={[
            { id: "edit", label: "Edit", icon: "edit" },
            { id: "photos", label: "Photos", icon: "image" },
            { id: "share", label: "Share", icon: "share" },
          ]}
          value={value()}
          onChange={(id) => value.set(id)}
          fab={
            <Fab
              size="small"
              icon="add"
              accessibilityLabel="Create"
              onPress={() => presses.update((n) => n + 1)}
              testID="demo-docked-fab-action"
            />
          }
          testID="demo-docked-fab"
        />
      </View>
      <Text class="text-md-body-sm text-md-on-surface-variant">
        Selected: {labelOf(value())} · FAB pressed: {presses()}
      </Text>
    </View>
  );
}

function DockedOverflowDemo() {
  const value = signal("edit");
  const hidden = signal(0);
  return (
    <View class="w-full flex-col gap-3">
      <View class="w-64 rounded-md-md border border-md-outline-variant">
        <DockedToolbar
          items={MANY_ITEMS}
          value={value()}
          onChange={(id) => value.set(id)}
          onOverflowChange={(state) => hidden.set(state.hidden)}
          testID="demo-docked-overflow"
        />
      </View>
      <Text class="text-md-body-sm text-md-on-surface-variant">
        Hidden behind overflow: {hidden()} · Selected: {labelOf(value())}
      </Text>
    </View>
  );
}

function DockedExitAlwaysDemo() {
  const offset = signal(0);
  const visible = signal(true);
  return (
    <View class="w-full flex-col gap-3">
      <View class="h-56 w-full overflow-hidden rounded-md-md border border-md-outline-variant">
        <Scroll
          style={{ height: 148 }}
          onScroll={(e) => offset.set(e.offset.y)}
          testID="demo-docked-exit-scroll"
        >
          <View style={{ height: 600 }} class="bg-md-surface-container-low p-4">
            <Text class="text-md-body-sm text-md-on-surface-variant">
              Scroll down to hide the docked bar, scroll back up to re-enter it.
            </Text>
          </View>
        </Scroll>
        <DockedToolbar
          items={TOOLBAR_ITEMS}
          scrollBehavior="exit-always"
          scrollOffset={offset()}
          onVisibilityChange={(next) => visible.set(next)}
          testID="demo-docked-exit"
        />
      </View>
      <Text class="text-md-body-sm text-md-on-surface-variant">
        Docked bar: {visible() ? "visible" : "hidden"}
      </Text>
    </View>
  );
}

function DockedArrangementsDemo() {
  const value = signal("edit");
  return (
    <View class="w-full flex-col gap-3">
      <View class="rounded-md-md border border-md-outline-variant">
        <DockedToolbar
          items={TOOLBAR_ITEMS.slice(0, 3)}
          arrangement="start"
          value={value()}
          onChange={(id) => value.set(id)}
          testID="demo-docked-arrange-start"
        />
      </View>
      <View class="rounded-md-md border border-md-outline-variant">
        <DockedToolbar
          items={TOOLBAR_ITEMS.slice(0, 3)}
          arrangement="center"
          value={value()}
          onChange={(id) => value.set(id)}
          testID="demo-docked-arrange-center"
        />
      </View>
      <View class="rounded-md-md border border-md-outline-variant">
        <DockedToolbar
          items={TOOLBAR_ITEMS.slice(0, 3)}
          arrangement="end"
          value={value()}
          onChange={(id) => value.set(id)}
          testID="demo-docked-arrange-end"
        />
      </View>
      <Text class="text-md-body-sm text-md-on-surface-variant">
        Selected: {labelOf(value())} — start, center, end
      </Text>
    </View>
  );
}

function DockedVibrantDemo() {
  const value = signal("edit");
  return (
    <View class="w-full flex-col gap-3">
      <View class="rounded-md-md border border-md-outline-variant">
        <DockedToolbar
          items={TOOLBAR_ITEMS}
          value={value()}
          variant="vibrant"
          onChange={(id) => value.set(id)}
          testID="demo-docked-vibrant"
        />
      </View>
      <Text class="text-md-body-sm text-md-on-surface-variant">
        Selected: {labelOf(value())}
      </Text>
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
      Demo: HorizontalOverflowingDemo,
    },
    {
      id: "floating-horizontal-scrollable",
      title: "Floating horizontal — scrollable",
      description: "Actions that scroll within the toolbar.",
      source: "catalog",
      Demo: HorizontalScrollableDemo,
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
      Demo: VerticalOverflowingDemo,
    },
    {
      id: "floating-vertical-scrollable",
      title: "Floating vertical — scrollable",
      description: "Vertical actions that scroll within the toolbar.",
      source: "catalog",
      Demo: VerticalScrollableDemo,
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
    {
      id: "docked-simple",
      title: "Docked simple",
      description: "A full-width 64dp bar of page actions.",
      source: "spec",
      Demo: DockedSimpleDemo,
    },
    {
      id: "docked-with-fab",
      title: "Docked with FAB",
      description: "A docked bar with a high-priority FAB attached.",
      source: "spec",
      Demo: DockedWithFabDemo,
    },
    {
      id: "docked-overflow",
      title: "Docked overflow",
      description: "Trailing docked actions that do not fit move into an overflow menu.",
      source: "spec",
      Demo: DockedOverflowDemo,
    },
    {
      id: "docked-exit-always",
      title: "Docked exit-always",
      description: "The bar animates offscreen on scroll and re-enters when scrolling back.",
      source: "spec",
      Demo: DockedExitAlwaysDemo,
    },
    {
      id: "docked-arrangements",
      title: "Docked arrangements",
      description: "Actions aligned to the leading edge, centered, or to the trailing edge.",
      source: "spec",
      Demo: DockedArrangementsDemo,
    },
    {
      id: "docked-vibrant",
      title: "Docked vibrant",
      description: "The vibrant color style, for greater emphasis.",
      source: "spec",
      Demo: DockedVibrantDemo,
    },
  ],
};
