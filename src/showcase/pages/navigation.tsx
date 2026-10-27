/**
 * Showcase page "Navigation": TopAppBar sizes (small / medium / large),
 * interactive Tabs — primary tabs with switching content plus a second
 * instance whose `variant` a Primary/Secondary switch flips — then a
 * NavigationBar + NavigationRail
 * pair that share one destination signal — the same state a real adaptive
 * layout would drive — a NavigationDrawer in both variants (modal
 * overlay over a preview screen + dismissible dock beside a content pane),
 * sharing one selection signal, and a FloatingToolbar whose controlled
 * `expanded` prop a toggle flips (pill ↔ labeled container, layout spring).
 */

import { Scroll, Text, View, signal, token } from "nsh";
import { TopAppBar } from "../../md3/top-app-bar";
import { Tabs } from "../../md3/tabs";
import { NavigationBar } from "../../md3/navigation-bar";
import { NavigationRail } from "../../md3/navigation-rail";
import { NavigationDrawer } from "../../md3/navigation-drawer";
import { FloatingToolbar } from "../../md3/floating-toolbar";
import { Button, IconButton } from "../../md3/button";
import { Icon } from "../../md3/icon";
import { DemoSection } from "../ui";

const NAV_ITEMS = [
  { id: "home", label: "Home", icon: "home" },
  { id: "search", label: "Search", icon: "search" },
  { id: "favorites", label: "Favorites", icon: "favorite" },
  { id: "profile", label: "Profile", icon: "person" },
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
  const toolbarExpanded = signal(false);
  const toolbarDirection = signal<"horizontal" | "vertical">("horizontal");
  const toolbarSel = signal("edit");
  const tabVariant = signal<"primary" | "secondary">("primary");
  const variantTab = signal("overview");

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

  return (
    <Scroll class="flex-1">
      <View class="flex-col gap-8 p-4 pb-8">
        <DemoSection
          title="Top app bars"
          description="Small (64), medium (112) and large (152) — the scrolled morph targets of the expressive app bar, shown as static previews."
        >
          <View class="gap-6 self-stretch">
            <View class="gap-2">
              <Text class="text-md-label-md text-md-on-surface-variant">Small</Text>
              <View class="overflow-hidden rounded-md-md border border-md-outline-variant">
                <TopAppBar
                  title="Library"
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
          </View>
        </DemoSection>

        <DemoSection
          title="Bottom navigation"
          description="Phone destinations pinned to the bottom of a preview screen — press an item."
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
          </View>
        </DemoSection>

        <DemoSection
          title="Navigation rail"
          description="The same destinations as a side rail for medium and expanded windows."
        >
          <View class="gap-3 self-stretch">
            <View class="relative h-40 flex-row self-stretch overflow-hidden rounded-md-md border border-md-outline-variant">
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
        </DemoSection>

        <DemoSection
          title="Navigation drawer"
          description="Modal (scrim overlay, slide-in panel) and dismissible (persistent dock) — one selection signal drives both."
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
                  variant="dismissible"
                  open={false} /* ignored by the dismissible variant */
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
                  testID="demo-drawer-dismissible"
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
