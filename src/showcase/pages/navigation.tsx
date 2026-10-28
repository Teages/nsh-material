/**
 * Showcase page "Navigation": TopAppBar sizes (small / medium / large),
 * interactive Tabs — primary tabs with switching content plus a second
 * instance whose `variant` a Primary/Secondary switch flips — then a
 * NavigationBar + NavigationRail
 * pair that share one destination signal — the same state a real adaptive
 * layout would drive — a NavigationDrawer in all three variants (modal
 * overlay over a preview screen + permanent standard dock + an open-gated
 * dismissible dock), sharing one selection signal, and a FloatingToolbar
 * whose controlled `expanded` prop a toggle flips (pill ↔ labeled
 * container, layout spring).
 */

import { Scroll, Text, View, createAnimatedValue, signal, token } from "nsh";
import { TopAppBar } from "../../md3/top-app-bar";
import { Tabs } from "../../md3/tabs";
import { NavigationBar } from "../../md3/navigation-bar";
import { NavigationRail } from "../../md3/navigation-rail";
import { NavigationDrawer } from "../../md3/navigation-drawer";
import { FloatingToolbar } from "../../md3/floating-toolbar";
import { Button, IconButton } from "../../md3/button";
import { Fab } from "../../md3/fab";
import { Badge } from "../../md3/badge";
import { Icon } from "../../md3/icon";
import { DemoSection } from "../ui";

const NAV_ITEMS = [
  { id: "home", label: "Home", icon: "home" },
  { id: "search", label: "Search", icon: "search", alwaysShowLabel: false },
  {
    id: "favorites",
    label: "Favorites",
    icon: "favorite",
    badge: <Badge count={3} />,
  },
  { id: "profile", label: "Profile", icon: "person", alwaysShowLabel: false },
] as const;

/** The disabled-states bar: one enabled + one DISABLED destination whose
 * initial value sits ON the disabled item (androidx treatment: dimmed
 * content, undimmed indicator pill). */
const STATES_BAR_ITEMS = [
  { id: "inbox", label: "Inbox", icon: "mail" },
  { id: "archived", label: "Archived", icon: "delete", disabled: true },
] as const;

const TAB_ITEMS = [
  { id: "home", label: "Home", icon: "home" },
  { id: "favorites", label: "Favorites", icon: "favorite" },
  { id: "profile", label: "Profile", icon: "person" },
] as const;

const VARIANT_TAB_ITEMS = [
  { id: "overview", label: "Overview" },
  { id: "specs", label: "Specs" },
  { id: "reviews", label: "Reviews" },
] as const;

const DRAWER_ITEMS = [
  { id: "inbox", label: "Inbox", icon: "mail" },
  { id: "starred", label: "Starred", icon: "star" },
  { id: "sent", label: "Sent", icon: "arrow-forward" },
  { id: "trash", label: "Trash", icon: "delete" },
] as const;

const TOOLBAR_ITEMS = [
  { id: "edit", label: "Edit", icon: "edit" },
  { id: "photos", label: "Photos", icon: "image" },
  { id: "share", label: "Share", icon: "share" },
  { id: "delete", label: "Delete", icon: "delete" },
] as const;

export function NavigationPage() {
  const tab = signal("home");
  const dest = signal("home");
  const drawerOpen = signal(false);
  const drawerSel = signal("inbox");
  const drawerDmOpen = signal(true);
  const statesTab = signal("badge");
  const toolbarExpanded = signal(false);
  const toolbarDirection = signal<"horizontal" | "vertical">("horizontal");
  const toolbarSel = signal("edit");
  const tabVariant = signal<"primary" | "secondary">("primary");
  const variantTab = signal("overview");
  const statesSel = signal("archived");
  // The page's scroll offset, fed to the collapsible app bars below (the
  // same caller-controlled scrollValue a real screen would wire).
  const pageScroll = createAnimatedValue(0);

  const tabBody = () => {
    switch (tab()) {
      case "favorites":
        return "Favorites — 12 starred demos.";
      case "profile":
        return "Profile — signed in as Alex.";
      default:
        return "Home — the latest from your circles.";
    }
  };
  const destLabel = () => NAV_ITEMS.find((i) => i.id === dest())?.label ?? "Home";
  const variantTabBody = () => {
    switch (variantTab()) {
      case "specs":
        return "Specs — 6.1″ display, 8 GB RAM, 5000 mAh.";
      case "reviews":
        return "Reviews — 4.8 ★ from 2,413 owners.";
      default:
        return "Overview — the headline story at a glance.";
    }
  };
  const variantTabLabel = () =>
    VARIANT_TAB_ITEMS.find((i) => i.id === variantTab())?.label ?? "Overview";
  const drawerLabel = () =>
    DRAWER_ITEMS.find((i) => i.id === drawerSel())?.label ?? "Inbox";
  const toolbarLabel = () =>
    TOOLBAR_ITEMS.find((i) => i.id === toolbarSel())?.label ?? "Edit";
  const statesLabel = () =>
    STATES_BAR_ITEMS.find((i) => i.id === statesSel())?.label ?? "Inbox";

  return (
    <Scroll class="flex-1" scrollValue={pageScroll}>
      <View class="flex-col gap-8 p-4 pb-8">
        <DemoSection
          title="Top app bars"
          description="Small (64), medium (112) and large (120 — 152 with a subtitle; the large title sets display-small) — the scrolled morph targets of the expressive app bar, shown as static previews."
        >
          <View class="gap-6 self-stretch">
            <View class="gap-2">
              <Text class="text-md-label-md text-md-on-surface-variant">Small</Text>
              <View class="overflow-hidden rounded-md-md border border-md-outline-variant">
                <TopAppBar
                  title="Library"
                  testID="demo-appbar-small"
                  leading={
                    <Icon name="menu" size={24} color={token("md-on-surface-variant")} />
                  }
                  actions={[
                    <IconButton
                      variant="standard"
                      icon={
                        <Icon name="search" size={24} color={token("md-on-surface-variant")} />
                      }
                    />,
                    <IconButton
                      variant="standard"
                      icon={
                        <Icon
                          name="more-vert"
                          size={24}
                          color={token("md-on-surface-variant")}
                        />
                      }
                    />,
                  ]}
                />
              </View>
            </View>
            <View class="gap-2">
              <Text class="text-md-label-md text-md-on-surface-variant">Medium</Text>
              <View class="overflow-hidden rounded-md-md border border-md-outline-variant">
                <TopAppBar
                  size="medium"
                  title="Collections"
                  testID="demo-appbar-medium"
                  leading={
                    <Icon
                      name="arrow-back"
                      size={24}
                      color={token("md-on-surface-variant")}
                    />
                  }
                  actions={[
                    <IconButton
                      variant="standard"
                      icon={
                        <Icon
                          name="favorite"
                          size={24}
                          color={token("md-on-surface-variant")}
                        />
                      }
                    />,
                  ]}
                />
              </View>
            </View>
            <View class="gap-2">
              <Text class="text-md-label-md text-md-on-surface-variant">Large</Text>
              <View class="overflow-hidden rounded-md-md border border-md-outline-variant">
                <TopAppBar
                  size="large"
                  title="Your trip"
                  testID="demo-appbar-large"
                  leading={
                    <Icon
                      name="arrow-back"
                      size={24}
                      color={token("md-on-surface-variant")}
                    />
                  }
                  actions={[
                    <IconButton
                      variant="standard"
                      icon={
                        <Icon
                          name="more-vert"
                          size={24}
                          color={token("md-on-surface-variant")}
                        />
                      }
                    />,
                  ]}
                />
              </View>
            </View>
            <View class="gap-2">
              <Text class="text-md-label-md text-md-on-surface-variant">Large + subtitle (152)</Text>
              <View class="overflow-hidden rounded-md-md border border-md-outline-variant">
                <TopAppBar
                  size="large"
                  title="Your trip"
                  subtitle="4 destinations · 12 days"
                  testID="demo-appbar-large-subtitle"
                  leading={
                    <Icon
                      name="arrow-back"
                      size={24}
                      color={token("md-on-surface-variant")}
                    />
                  }
                  actions={[
                    <IconButton
                      variant="standard"
                      icon={
                        <Icon
                          name="more-vert"
                          size={24}
                          color={token("md-on-surface-variant")}
                        />
                      }
                    />,
                  ]}
                />
              </View>
            </View>
            <View class="gap-2">
              <Text class="text-md-label-md text-md-on-surface-variant">Center aligned</Text>
              <View class="overflow-hidden rounded-md-md border border-md-outline-variant">
                <TopAppBar
                  title="Gallery"
                  centerAligned
                  testID="demo-appbar-center"
                  leading={
                    <Icon name="menu" size={24} color={token("md-on-surface-variant")} />
                  }
                  actions={[
                    <IconButton
                      variant="standard"
                      icon={
                        <Icon name="search" size={24} color={token("md-on-surface-variant")} />
                      }
                    />,
                  ]}
                />
              </View>
            </View>
          </View>
        </DemoSection>

        <DemoSection
          title="Collapsible app bars"
          description="Medium and large wired to this page's scroll — scroll down and they tint to surface-container, elevate to level 2 and collapse to the small phase (48 / 56dp past the top); scroll back to the top to restore."
        >
          <View class="gap-6 self-stretch">
            <View class="overflow-hidden rounded-md-md border border-md-outline-variant">
              <TopAppBar
                size="medium"
                title="Reading list"
                leading={
                  <Icon
                    name="arrow-back"
                    size={24}
                    color={token("md-on-surface-variant")}
                  />
                }
                collapseOnScroll
                scrollValue={pageScroll}
                testID="demo-appbar-collapse-medium"
              />
            </View>
            <View class="overflow-hidden rounded-md-md border border-md-outline-variant">
              <TopAppBar
                size="large"
                title="Trips"
                leading={
                  <Icon
                    name="arrow-back"
                    size={24}
                    color={token("md-on-surface-variant")}
                  />
                }
                collapseOnScroll
                scrollValue={pageScroll}
                testID="demo-appbar-collapse-large"
              />
            </View>
          </View>
        </DemoSection>

        <DemoSection
          title="Tabs"
          description="Primary tabs with icons — press one to switch the content below. The Primary/Secondary switch flips a second instance between the two variants."
        >
          <View class="overflow-hidden self-stretch rounded-md-md border border-md-outline-variant">
            <Tabs
              items={[...TAB_ITEMS]}
              value={tab()}
              onChange={(id) => tab.set(id)}
              testID="demo-tabs"
            />
            <View class="items-center bg-md-surface px-4 py-6">
              <Text class="text-md-body-lg text-md-on-surface">{tabBody()}</Text>
            </View>
          </View>
          <View class="gap-3 self-stretch">
            <View class="flex-row gap-3 self-stretch" testID="demo-tabs-variant">
              <Button
                testID="demo-tabs-variant-primary"
                variant={tabVariant() === "primary" ? "filled" : "outlined"}
                label="Primary"
                onPress={() => tabVariant.set("primary")}
              />
              <Button
                testID="demo-tabs-variant-secondary"
                variant={tabVariant() === "secondary" ? "filled" : "outlined"}
                label="Secondary"
                onPress={() => tabVariant.set("secondary")}
              />
            </View>
            <View class="overflow-hidden self-stretch rounded-md-md border border-md-outline-variant">
              <Tabs
                items={[...VARIANT_TAB_ITEMS]}
                value={variantTab()}
                onChange={(id) => variantTab.set(id)}
                variant={tabVariant()}
                testID="demo-tabs-variant-tabs"
              />
              <View class="items-center bg-md-surface px-4 py-6">
                <Text class="text-md-body-lg text-md-on-surface">
                  {variantTabBody()}
                </Text>
              </View>
            </View>
            <Text
              class="text-md-body-sm text-md-on-surface-variant"
              testID="demo-tabs-variant-status"
            >
              Variant: {tabVariant()} · Selected: {variantTabLabel()}
            </Text>
            <View class="overflow-hidden self-stretch rounded-md-md border border-md-outline-variant">
              <Tabs
                items={[
                  { id: "badge", label: "Badge", icon: "mail", badge: <Badge count={3} /> },
                  { id: "plain", label: "Plain", icon: "home" },
                  { id: "off", label: "Off", icon: "cancel", disabled: true },
                ]}
                value={statesTab()}
                onChange={(id) => statesTab.set(id)}
                testID="demo-tabs-states"
              />
              <View class="items-center bg-md-surface px-4 py-4">
                <Text class="text-md-body-md text-md-on-surface-variant" testID="demo-tabs-states-status">
                  States: {statesTab()}
                </Text>
              </View>
            </View>
          </View>
        </DemoSection>

        <DemoSection
          title="Bottom navigation"
          description="Phone destinations pinned to the bottom of a preview screen — press an item and the indicator expands from the icon. Favorites wears a badge; Search and Profile hide their labels until selected."
        >
          <View class="gap-3 self-stretch">
            <View class="relative h-40 self-stretch overflow-hidden rounded-md-md border border-md-outline-variant bg-md-surface-container-lowest">
              <View class="flex-1 items-center justify-center pb-20">
                <Text class="text-md-body-md text-md-on-surface-variant">
                  {destLabel()} content area
                </Text>
              </View>
              <NavigationBar
                items={[...NAV_ITEMS]}
                value={dest()}
                onChange={(id) => dest.set(id)}
                testID="demo-navbar"
                class="absolute bottom-0 left-0 right-0"
              />
            </View>
            <Text class="text-md-body-sm text-md-on-surface-variant">
              Selected: {destLabel()}
            </Text>
            <View class="gap-3 self-stretch">
              <View class="overflow-hidden rounded-md-md border border-md-outline-variant bg-md-surface-container-lowest">
                <NavigationBar
                  items={[...STATES_BAR_ITEMS]}
                  value={statesSel()}
                  onChange={(id) => statesSel.set(id)}
                  testID="demo-navbar-states"
                />
              </View>
              <Text
                class="text-md-body-sm text-md-on-surface-variant"
                testID="demo-navbar-states-status"
              >
                State bar: {statesLabel()}
              </Text>
            </View>
          </View>
        </DemoSection>

        <DemoSection
          title="Navigation rail"
          description="The same destinations as a side rail for medium and expanded windows — collapsed (80 / wide 96), expanded (220–360) and the modal surface, plus a center-aligned destination group."
        >
          <View class="gap-6 self-stretch">
            <View class="gap-3 self-stretch">
              <View class="relative h-96 flex-row self-stretch overflow-hidden rounded-md-md border border-md-outline-variant">
                <NavigationRail
                  items={[...NAV_ITEMS]}
                  value={dest()}
                  onChange={(id) => dest.set(id)}
                  header={
                    <Icon name="menu" size={24} color={token("md-on-surface-variant")} />
                  }
                  testID="demo-rail"
                />
                <View class="flex-1 items-center justify-center bg-md-surface-container-low">
                  <Text class="text-md-body-md text-md-on-surface-variant">
                    {destLabel()} panel
                  </Text>
                </View>
              </View>
              <Text class="text-md-body-sm text-md-on-surface-variant">
                Selected: {destLabel()}
              </Text>
            </View>
            <View class="gap-3 self-stretch">
              <View class="h-96 flex-row items-stretch self-stretch gap-3">
                <View class="flex-row flex-1 overflow-hidden rounded-md-md border border-md-outline-variant">
                  <NavigationRail
                    items={[...NAV_ITEMS]}
                    value={dest()}
                    onChange={(id) => dest.set(id)}
                    width="wide"
                    header={
                      <Fab
                        size="small"
                        icon="add"
                        accessibilityLabel="Compose"
                        onPress={() => {}}
                      />
                    }
                    testID="demo-rail-wide"
                  />
                </View>
                <View class="flex-row flex-1 overflow-hidden rounded-md-md border border-md-outline-variant">
                  <NavigationRail
                    items={[...NAV_ITEMS]}
                    value={dest()}
                    onChange={(id) => dest.set(id)}
                    alignment="center"
                    testID="demo-rail-center"
                  />
                </View>
              </View>
              <Text class="text-md-body-sm text-md-on-surface-variant">
                Wide (96) with a FAB header · center-aligned destinations
              </Text>
            </View>
            <View class="gap-3 self-stretch">
              <View class="h-72 flex-row self-stretch overflow-hidden rounded-md-md border border-md-outline-variant">
                <NavigationRail
                  items={[...NAV_ITEMS]}
                  value={dest()}
                  onChange={(id) => dest.set(id)}
                  variant="expanded"
                  testID="demo-rail-expanded"
                />
                <View class="flex-1 items-center justify-center bg-md-surface-container-low">
                  <Text class="text-md-body-md text-md-on-surface-variant">
                    {destLabel()} panel
                  </Text>
                </View>
              </View>
              <View class="h-72 flex-row self-stretch overflow-hidden rounded-md-md border border-md-outline-variant">
                <NavigationRail
                  items={[...NAV_ITEMS]}
                  value={dest()}
                  onChange={(id) => dest.set(id)}
                  variant="expanded"
                  modal
                  testID="demo-rail-modal"
                />
                <View class="flex-1 items-center justify-center bg-md-surface-container-low">
                  <Text class="text-md-body-md text-md-on-surface-variant">
                    {destLabel()} panel
                  </Text>
                </View>
              </View>
              <Text class="text-md-body-sm text-md-on-surface-variant">
                Expanded (standard) · expanded modal (surface-container, level-2, large corners)
              </Text>
            </View>
          </View>
        </DemoSection>

        <DemoSection
          title="Navigation drawer"
          description="Modal (scrim overlay, slide-in panel) and standard (permanent dock) — one selection signal drives both."
        >
          <View class="gap-6 self-stretch">
            <View class="gap-3 self-stretch">
              <View class="relative h-96 self-stretch overflow-hidden rounded-md-md border border-md-outline-variant bg-md-surface-container-lowest">
                <View class="flex-1 items-center justify-center p-4">
                  <Button
                    testID="demo-drawer-open"
                    label="Open drawer"
                    onPress={() => drawerOpen.set(true)}
                  />
                </View>
                <NavigationDrawer
                  variant="modal"
                  open={drawerOpen()}
                  onDismiss={() => drawerOpen.set(false)}
                  items={[...DRAWER_ITEMS]}
                  value={drawerSel()}
                  onChange={(id) => drawerSel.set(id)}
                  header={
                    <Text class="text-md-title-lg text-md-on-surface">Mail</Text>
                  }
                  footer={
                    <Text class="text-md-body-sm text-md-on-surface-variant">
                      alex@mail.example · 12 unread
                    </Text>
                  }
                  testID="demo-drawer"
                />
              </View>
              <Text class="text-md-body-sm text-md-on-surface-variant">
                Selected: {drawerLabel()} — the modal drawer stays open on
                select; tap the scrim to dismiss.
              </Text>
            </View>

            <View class="gap-3 self-stretch">
              <View class="h-96 flex-row self-stretch overflow-hidden rounded-md-md border border-md-outline-variant">
                <NavigationDrawer
                  variant="standard"
                  items={[...DRAWER_ITEMS]}
                  value={drawerSel()}
                  onChange={(id) => drawerSel.set(id)}
                  header={
                    <Text class="text-md-title-lg text-md-on-surface">Mail</Text>
                  }
                  footer={
                    <Text class="text-md-body-sm text-md-on-surface-variant">
                      alex@mail.example · 12 unread
                    </Text>
                  }
                  testID="demo-drawer-standard"
                />
                <View class="flex-1 items-center justify-center bg-md-surface-container-low">
                  <Text class="text-md-body-md text-md-on-surface-variant">
                    {drawerLabel()} panel
                  </Text>
                </View>
              </View>
              <Text class="text-md-body-sm text-md-on-surface-variant">
                Selected: {drawerLabel()}
              </Text>
            </View>

            <View class="gap-3 self-stretch">
              <View class="flex-row items-center gap-3 self-stretch">
                <Button
                  testID="demo-drawer-dm-toggle"
                  label="Toggle dock"
                  onPress={() => drawerDmOpen.set(!drawerDmOpen())}
                />
                <Text class="flex-1 text-md-body-sm text-md-on-surface-variant">
                  Dismissible: the dock gates on open — toggle it.
                </Text>
              </View>
              <View class="h-96 flex-row self-stretch overflow-hidden rounded-md-md border border-md-outline-variant">
                <NavigationDrawer
                  variant="dismissible"
                  open={drawerDmOpen()}
                  items={[...DRAWER_ITEMS]}
                  value={drawerSel()}
                  onChange={(id) => drawerSel.set(id)}
                  header={
                    <Text class="text-md-title-lg text-md-on-surface">Mail</Text>
                  }
                  testID="demo-drawer-dm"
                />
                <View class="flex-1 items-center justify-center bg-md-surface-container-low">
                  <Text class="text-md-body-md text-md-on-surface-variant">
                    {drawerLabel()} panel
                  </Text>
                </View>
              </View>
            </View>
          </View>
        </DemoSection>

        <DemoSection
          title="Floating toolbar"
          description="Collapses to a FAB-like pill of icons, expands to a labeled action container — the layout spring animates the morph. Press the toggle or an action."
        >
          <View class="gap-3 self-stretch">
            <View class="h-36 items-center justify-center self-stretch overflow-hidden rounded-md-md border border-md-outline-variant bg-md-surface-container-lowest">
              <FloatingToolbar
                items={[...TOOLBAR_ITEMS]}
                expanded={toolbarExpanded()}
                direction={toolbarDirection()}
                value={toolbarSel()}
                onChange={(id) => toolbarSel.set(id)}
                testID="demo-toolbar"
              />
            </View>
            <View class="flex-row gap-3 self-stretch">
              <View class="flex-1">
                <Button
                  testID="demo-toolbar-expand"
                  label="Expand toolbar"
                  onPress={() => toolbarExpanded.set(!toolbarExpanded())}
                />
              </View>
              <Button
                variant="outlined"
                testID="demo-toolbar-direction"
                label="H / V"
                onPress={() =>
                  toolbarDirection.set(
                    toolbarDirection() === "horizontal" ? "vertical" : "horizontal",
                  )
                }
              />
            </View>
            <Text class="text-md-body-sm text-md-on-surface-variant">
              Expanded: {toolbarExpanded() ? "yes" : "no"} · Direction:{" "}
              {toolbarDirection()} · Selected: {toolbarLabel()}
            </Text>
          </View>
        </DemoSection>
      </View>
    </Scroll>
  );
}
