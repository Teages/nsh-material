/**
 * Navigation bar — catalog entry (`docs/catalog-rebuild.md` §6
 * "Navigation").
 *
 * Standard and with-badges demos ported from
 * `showcase/pages/navigation.tsx` (one selection signal drives the bar and
 * the preview content). The expressive short bar and its horizontal-items
 * form have no API in this library, so those rows stay honest
 * example-level placeholders.
 */

import { signal, Text, View } from "nsh";

import { Badge, NavigationBar, type NavigationBarItem } from "../../../src";
import type { Entry } from "../../model";

const NAV_ITEMS: NavigationBarItem[] = [
  { id: "home", label: "Home", icon: "home" },
  { id: "search", label: "Search", icon: "search", alwaysShowLabel: false },
  { id: "favorites", label: "Favorites", icon: "favorite" },
  { id: "profile", label: "Profile", icon: "person", alwaysShowLabel: false },
];

const BADGE_ITEMS: NavigationBarItem[] = [
  { id: "home", label: "Home", icon: "home" },
  { id: "favorites", label: "Favorites", icon: "favorite", badge: <Badge count={3} /> },
  { id: "inbox", label: "Inbox", icon: "mail", badge: <Badge count={12} /> },
  { id: "profile", label: "Profile", icon: "person" },
];

function labelOf(id: string) {
  return NAV_ITEMS.find((item) => item.id === id)?.label ?? "Home";
}

function StandardDemo() {
  const value = signal("home");
  return (
    <View class="w-full flex-col gap-3">
      <View class="relative h-40 w-full overflow-hidden rounded-md-md border border-md-outline-variant bg-md-surface-container-lowest">
        <View class="flex-1 items-center justify-center pb-20">
          <Text class="text-md-body-md text-md-on-surface-variant">{labelOf(value())} content area</Text>
        </View>
        <NavigationBar
          items={NAV_ITEMS}
          value={value()}
          onChange={(id) => value.set(id)}
          testID="demo-navbar"
          class="absolute bottom-0 left-0 right-0"
        />
      </View>
      <Text class="text-md-body-sm text-md-on-surface-variant">Selected: {labelOf(value())}</Text>
    </View>
  );
}

function WithBadgesDemo() {
  const value = signal("home");
  return (
    <View class="w-full flex-col gap-3">
      <View class="w-full overflow-hidden rounded-md-md border border-md-outline-variant bg-md-surface-container-lowest">
        <NavigationBar
          items={BADGE_ITEMS}
          value={value()}
          onChange={(id) => value.set(id)}
          testID="demo-navbar-badges"
        />
      </View>
      <Text class="text-md-body-sm text-md-on-surface-variant">
        Selected: {BADGE_ITEMS.find((item) => item.id === value())?.label ?? "Home"} · the pill
        counts cap at 99+
      </Text>
    </View>
  );
}

export const entry: Entry = {
  id: "navigation-bar",
  section: "components",
  group: "Navigation",
  title: "Navigation bar",
  description: "Navigation bars let people switch between UI views on smaller devices.",
  spec: "components/navigation-bar",
  examples: [
    { id: "standard", title: "Standard", source: "catalog", Demo: StandardDemo },
    {
      id: "short",
      title: "Short",
      description: "The expressive short bar, with icons only.",
      source: "spec",
    },
    {
      id: "short-with-horizontal-items",
      title: "Short with horizontal items",
      description: "A short bar whose destinations sit side by side.",
      source: "spec",
    },
    { id: "with-badges", title: "With badges", source: "catalog", Demo: WithBadgesDemo },
  ],
};
