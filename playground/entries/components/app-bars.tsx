/**
 * App bars — catalog entry (`docs/catalog-rebuild.md` §2.3/§6 "Navigation").
 *
 * Only top app bars live here; page actions belong to `toolbars` (§2.3).
 * The checklist is the §6 "App bars" list, in order, and the page follows
 * the mirror's `components/app-bars` page (the baseline medium and large
 * bars are superseded by the flexible pair in the expressive update, which
 * is why the flexible pair is a spec row rather than a catalog one).
 *
 * Demos ported from `showcase/pages/navigation.tsx` (small / center-aligned
 * and the scroll-collapsing medium / large pair). The library has no
 * adaptive-actions, enter-always or custom-two-rows configuration, and its
 * flexible bars are single-line only, so those rows stay honest
 * example-level placeholders.
 */

import { createAnimatedValue, signal, Text, View } from "nsh";

import { Button, IconButton, TopAppBar } from "../../../src";
import type { Entry } from "../../model";

function SmallDemo() {
  const presses = signal(0);
  return (
    <View class="w-full flex-col gap-3">
      <View class="w-full overflow-hidden rounded-md-md border border-md-outline-variant">
        <TopAppBar
          title="Library"
          leading={
            <IconButton
              variant="standard"
              icon="menu"
              accessibilityLabel="Menu"
              onPress={() => presses.update((n) => n + 1)}
              testID="demo-appbar-small-menu"
            />
          }
          actions={[
            <IconButton
              variant="standard"
              icon="search"
              accessibilityLabel="Search"
              testID="demo-appbar-small-search"
            />,
            <IconButton
              variant="standard"
              icon="more-vert"
              accessibilityLabel="More"
              testID="demo-appbar-small-more"
            />,
          ]}
          testID="demo-appbar-small"
        />
      </View>
      <Text class="text-md-body-sm text-md-on-surface-variant">Menu pressed: {presses()}</Text>
    </View>
  );
}

function SmallWithSubtitleDemo() {
  return (
    <View class="w-full overflow-hidden rounded-md-md border border-md-outline-variant">
      <TopAppBar title="Inbox" subtitle="3 unread messages" testID="demo-appbar-small-subtitle" />
    </View>
  );
}

function CenterAlignedDemo() {
  return (
    <View class="w-full overflow-hidden rounded-md-md border border-md-outline-variant">
      <TopAppBar
        title="Gallery"
        centerAligned
        leading="menu"
        actions={["search"]}
        testID="demo-appbar-center"
      />
    </View>
  );
}

function CenterAlignedWithSubtitleDemo() {
  return (
    <View class="w-full overflow-hidden rounded-md-md border border-md-outline-variant">
      <TopAppBar
        title="Trips"
        subtitle="4 destinations · 12 days"
        centerAligned
        leading="arrow-back"
        actions={["more-vert"]}
        testID="demo-appbar-center-subtitle"
      />
    </View>
  );
}

/** A medium/large bar wired to a demo-owned scroll value through the same
 * `scrollValue` path a real `Scroll` would drive. */
function collapsingDemo(size: "medium" | "large", title: string, testID: string) {
  return function CollapsingDemo() {
    const scroll = createAnimatedValue(0);
    return (
      <View class="w-full flex-col gap-3">
        <View class="h-44 w-full overflow-hidden rounded-md-md border border-md-outline-variant">
          <TopAppBar
            size={size}
            title={title}
            leading="arrow-back"
            collapseOnScroll
            scrollValue={scroll}
            testID={testID}
          />
        </View>
        <View class="flex-row flex-wrap gap-3">
          <Button label="Scroll down" onPress={() => scroll.set(240)} testID={`${testID}-down`} />
          <Button
            variant="outlined"
            label="Back to top"
            onPress={() => scroll.set(0)}
            testID={`${testID}-up`}
          />
        </View>
        <Text class="text-md-body-sm text-md-on-surface-variant">
          Scrolling past the threshold collapses the bar to the small phase.
        </Text>
      </View>
    );
  };
}

const MediumCollapsingDemo = collapsingDemo("medium", "Reading list", "demo-appbar-medium-collapsing");
const LargeCollapsingDemo = collapsingDemo("large", "Trips", "demo-appbar-large-collapsing");

export const entry: Entry = {
  id: "app-bars",
  section: "components",
  group: "Navigation",
  title: "App bars",
  description:
    "App bars are placed at the top of the screen to help people navigate through a product.",
  spec: "components/app-bars",
  examples: [
    { id: "small", title: "Small", source: "catalog", Demo: SmallDemo },
    {
      id: "small-with-subtitle",
      title: "Small with subtitle",
      source: "catalog",
      Demo: SmallWithSubtitleDemo,
    },
    { id: "center-aligned", title: "Center-aligned", source: "catalog", Demo: CenterAlignedDemo },
    {
      id: "center-aligned-with-subtitle",
      title: "Center-aligned with subtitle",
      source: "catalog",
      Demo: CenterAlignedWithSubtitleDemo,
    },
    { id: "adaptive-actions", title: "Adaptive actions", source: "catalog" },
    { id: "pinned-on-scroll", title: "Pinned on scroll", source: "catalog" },
    { id: "enter-always", title: "Enter-always", source: "catalog" },
    {
      id: "medium-collapsing",
      title: "Medium collapsing",
      source: "catalog",
      Demo: MediumCollapsingDemo,
    },
    {
      id: "large-collapsing",
      title: "Large collapsing",
      source: "catalog",
      Demo: LargeCollapsingDemo,
    },
    {
      id: "medium-flexible",
      title: "Medium flexible",
      description: "The expressive medium app bar, which supports multi-line content.",
      source: "spec",
    },
    {
      id: "large-flexible",
      title: "Large flexible",
      description: "The expressive large app bar, which supports multi-line content.",
      source: "spec",
    },
    {
      id: "custom-two-rows",
      title: "Custom two rows",
      description: "A bar of controls, like a row of chips, sharing the top with the app bar.",
      source: "spec",
    },
  ],
};
