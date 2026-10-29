/**
 * Tabs — catalog entry (`docs/catalog-rebuild.md` §6 "Navigation").
 *
 * Primary/secondary rows, stacked icon rows, the leading-icon composition
 * and both scrollable rows ported from `showcase/pages/navigation.tsx`.
 * The library exposes no custom-indicator slot, so that spec row stays an
 * honest example-level placeholder.
 */

import { signal, Text, View } from "nsh";

import { Tabs, type TabItem, type TabsVariant } from "../../../src";
import type { Entry } from "../../model";

const TEXT_ITEMS: TabItem[] = [
  { id: "home", label: "Home" },
  { id: "favorites", label: "Favorites" },
  { id: "profile", label: "Profile" },
];

const ICON_ITEMS: TabItem[] = [
  { id: "home", label: "Home", icon: "home" },
  { id: "favorites", label: "Favorites", icon: "favorite" },
  { id: "profile", label: "Profile", icon: "person" },
];

const LEADING_ICON_ITEMS: TabItem[] = [
  { id: "map", label: "Map", icon: "event", iconPosition: "leading" },
  { id: "photos", label: "Photos", icon: "image", iconPosition: "leading" },
  { id: "notes", label: "Notes", icon: "edit", iconPosition: "leading" },
];

const SCROLLABLE_ITEMS: TabItem[] = [
  { id: "chocolate", label: "Chocolate" },
  { id: "strawberry", label: "Strawberry" },
  { id: "vanilla", label: "Vanilla" },
  { id: "caramel", label: "Caramel" },
  { id: "pistachio", label: "Pistachio" },
  { id: "coconut", label: "Coconut" },
  { id: "mango", label: "Mango" },
  { id: "raspberry", label: "Raspberry" },
];

function tabsDemo(options: {
  testID: string;
  items: TabItem[];
  variant?: TabsVariant;
  scrollable?: boolean;
}) {
  return function TabsDemo() {
    const value = signal(options.items[0].id);
    const selected = () =>
      options.items.find((item) => item.id === value())?.label ?? options.items[0].label;
    return (
      <View class="w-full flex-col gap-3">
        <View class="w-full overflow-hidden rounded-md-md border border-md-outline-variant">
          <Tabs
            items={options.items}
            value={value()}
            onChange={(id) => value.set(id)}
            variant={options.variant}
            scrollable={options.scrollable}
            testID={options.testID}
          />
          <View class="items-center bg-md-surface px-4 py-6">
            <Text class="text-md-body-lg text-md-on-surface">{selected()} content</Text>
          </View>
        </View>
        <Text class="text-md-body-sm text-md-on-surface-variant">Selected: {selected()}</Text>
      </View>
    );
  };
}

const PrimaryTextDemo = tabsDemo({ testID: "demo-tabs-primary-text", items: TEXT_ITEMS });
const PrimaryIconDemo = tabsDemo({ testID: "demo-tabs-primary-icon", items: ICON_ITEMS });
const SecondaryTextDemo = tabsDemo({
  testID: "demo-tabs-secondary-text",
  items: TEXT_ITEMS,
  variant: "secondary",
});
const SecondaryIconDemo = tabsDemo({
  testID: "demo-tabs-secondary-icon",
  items: ICON_ITEMS,
  variant: "secondary",
});
const TextWithIconDemo = tabsDemo({ testID: "demo-tabs-text-with-icon", items: ICON_ITEMS });
const LeadingIconDemo = tabsDemo({
  testID: "demo-tabs-leading-icon",
  items: LEADING_ICON_ITEMS,
});
const ScrollablePrimaryDemo = tabsDemo({
  testID: "demo-tabs-scrollable-primary",
  items: SCROLLABLE_ITEMS,
  scrollable: true,
});
const ScrollableSecondaryDemo = tabsDemo({
  testID: "demo-tabs-scrollable-secondary",
  items: SCROLLABLE_ITEMS,
  variant: "secondary",
  scrollable: true,
});

export const entry: Entry = {
  id: "tabs",
  section: "components",
  group: "Navigation",
  title: "Tabs",
  description: "Tabs organize content across different screens and views.",
  spec: "components/tabs",
  examples: [
    { id: "primary-text", title: "Primary text", source: "catalog", Demo: PrimaryTextDemo },
    { id: "primary-icon", title: "Primary icon", source: "catalog", Demo: PrimaryIconDemo },
    { id: "secondary-text", title: "Secondary text", source: "catalog", Demo: SecondaryTextDemo },
    { id: "secondary-icon", title: "Secondary icon", source: "catalog", Demo: SecondaryIconDemo },
    { id: "text-with-icon", title: "Text with icon", source: "catalog", Demo: TextWithIconDemo },
    { id: "leading-icon", title: "Leading icon", source: "catalog", Demo: LeadingIconDemo },
    {
      id: "scrollable-primary",
      title: "Scrollable primary",
      source: "catalog",
      Demo: ScrollablePrimaryDemo,
    },
    {
      id: "scrollable-secondary",
      title: "Scrollable secondary",
      source: "catalog",
      Demo: ScrollableSecondaryDemo,
    },
    {
      id: "custom-indicator",
      title: "Custom indicator",
      description: "A custom indicator shape or color in place of the default one.",
      source: "spec",
    },
  ],
};
