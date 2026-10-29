/**
 * Navigation rail — catalog entry (`docs/catalog-rebuild.md` §6
 * "Navigation").
 *
 * Collapsed, expanded, expanded-modal and top/center arrangement demos
 * ported from `showcase/pages/navigation.tsx`. The rail has no standalone
 * modal open/close gate, no window-driven responsive switch, no bottom
 * arrangement and no horizontal orientation, so those rows stay honest
 * example-level placeholders (the §6 arrangements row is split per B.12 so
 * the missing bottom arrangement stays visible).
 */

import { signal, Text, token, View } from "nsh";

import { Icon, NavigationRail, type NavigationRailItem } from "../../../src";
import type { Entry } from "../../model";

const RAIL_ITEMS: NavigationRailItem[] = [
  { id: "home", label: "Home", icon: "home" },
  { id: "search", label: "Search", icon: "search" },
  { id: "favorites", label: "Favorites", icon: "favorite" },
  { id: "profile", label: "Profile", icon: "person" },
];

function labelOf(id: string) {
  return RAIL_ITEMS.find((item) => item.id === id)?.label ?? "Home";
}

function railDemo(props: {
  testID: string;
  variant?: "collapsed" | "expanded";
  modal?: boolean;
  alignment?: "top" | "center";
  width?: "narrow" | "wide";
  header?: boolean;
}) {
  return function RailDemo() {
    const value = signal("home");
    return (
      <View class="w-full flex-col gap-3">
        <View class="h-96 w-full flex-row overflow-hidden rounded-md-md border border-md-outline-variant">
          <NavigationRail
            items={RAIL_ITEMS}
            value={value()}
            onChange={(id) => value.set(id)}
            variant={props.variant}
            modal={props.modal}
            alignment={props.alignment}
            width={props.width}
            header={
              props.header ? (
                <Icon name="menu" size={24} color={token("md-on-surface-variant")} />
              ) : undefined
            }
            testID={props.testID}
          />
          <View class="flex-1 items-center justify-center bg-md-surface-container-low">
            <Text class="text-md-body-md text-md-on-surface-variant">{labelOf(value())} panel</Text>
          </View>
        </View>
        <Text class="text-md-body-sm text-md-on-surface-variant">Selected: {labelOf(value())}</Text>
      </View>
    );
  };
}

const CollapsedDemo = railDemo({ testID: "demo-rail", header: true });
const ExpandedDemo = railDemo({ testID: "demo-rail-expanded", variant: "expanded" });
const ModalDemo = railDemo({ testID: "demo-rail-modal", variant: "expanded", modal: true });
const ArrangementsTopDemo = railDemo({ testID: "demo-rail-top" });
const ArrangementsCenteredDemo = railDemo({
  testID: "demo-rail-centered",
  alignment: "center",
});

export const entry: Entry = {
  id: "navigation-rail",
  section: "components",
  group: "Navigation",
  title: "Navigation rail",
  description: "Navigation rails let people switch between UI views on mid-sized devices.",
  spec: "components/navigation-rail",
  examples: [
    { id: "collapsed", title: "Collapsed", source: "catalog", Demo: CollapsedDemo },
    { id: "expanded", title: "Expanded", source: "catalog", Demo: ExpandedDemo },
    { id: "modal", title: "Modal", source: "catalog", Demo: ModalDemo },
    { id: "dismissible-modal", title: "Dismissible modal", source: "catalog" },
    { id: "responsive", title: "Responsive", source: "catalog" },
    {
      id: "arrangements-top",
      title: "Arrangements — top",
      description: "Destinations aligned to the top of the rail.",
      source: "catalog",
      Demo: ArrangementsTopDemo,
    },
    {
      id: "arrangements-centered",
      title: "Arrangements — centered",
      description: "Destinations centered in the rail, for tablets.",
      source: "catalog",
      Demo: ArrangementsCenteredDemo,
    },
    {
      id: "arrangements-bottom",
      title: "Arrangements — bottom",
      description: "Destinations aligned to the bottom of the rail.",
      source: "catalog",
    },
    { id: "horizontal", title: "Horizontal", source: "catalog" },
  ],
};
