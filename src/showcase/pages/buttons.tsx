/**
 * Buttons showcase page: Button (all 5 variants × 5 expressive sizes, the
 * loading state and both shape configurations), IconButton (4 variants ×
 * selected/unselected/disabled, named-icon contract), FAB (all forms and
 * colorways, named icons, the labeled extended forms up to the 96dp
 * labeled large), SegmentedButton (single- and multi-select, sm),
 * the ConnectedButtonGroup (related actions: expressive press-expand,
 * multiple-select, resting sm geometry), the SplitButton (all 4 variants,
 * all 5 sizes, working menu), the FabMenu (a FAB that staggers open
 * into a menu of pill items) and the FloatingToolbar (a controlled
 * contextual pill that expands to reveal labels) — every demo wired to
 * real signal state.
 */

import { cleanup, effect, signal, token } from "nsh";
import { Scroll, Text, View } from "nsh";
import { Button, IconButton } from "../../md3/button";
import { ConnectedButtonGroup, type ButtonGroupOption } from "../../md3/button-group";
import { FAB } from "../../md3/fab";
import { FloatingToolbar, type FloatingToolbarItem } from "../../md3/floating-toolbar";
import { SegmentedButton, type SegmentedButtonOption } from "../../md3/segmented-button";
import { SplitButton } from "../../md3/split-button";
import { FabMenu, type FabMenuItem } from "../../md3/fab-menu";
import { Icon } from "../../md3/icon";
import { DemoSection, Row } from "../ui";

const DAY_OPTIONS: SegmentedButtonOption[] = [
  { id: "Mon", label: "Mon" },
  { id: "Tue", label: "Tue" },
  { id: "Wed", label: "Wed" },
];

/** The compact segmented demo's view modes — named icons (component-colored). */
const VIEW_OPTIONS: SegmentedButtonOption[] = [
  { id: "Grid", label: "Grid", icon: "image" },
  { id: "List", label: "List", icon: "menu" },
];

/** The connected button group demo's related actions. */
const LIBRARY_ACTIONS: ButtonGroupOption[] = [
  { id: "All", label: "All", icon: "image" },
  { id: "Starred", label: "Starred", icon: "star" },
  { id: "Shared", label: "Shared", icon: "share" },
];

/** The split button demo's menu entries. */
const SAVE_ITEMS = [
  { id: "draft", label: "Save as draft", icon: "edit" as const },
  { id: "offline", label: "Save offline", icon: "download" as const },
  { id: "scheduled", label: "Schedule save", icon: "event" as const },
];

/** The FAB menu demo's entries — "live" renders disabled via `itemDisabled`. */
const FAB_MENU_ITEMS: FabMenuItem[] = [
  { id: "post", label: "New post", icon: "edit" },
  { id: "story", label: "New story", icon: "camera" },
  { id: "live", label: "Go live", icon: "play" },
];

/** The floating toolbar demo's contextual actions — "delete" sits in
 * `disabledIds` and takes no presses. */
const TOOLBAR_ACTIONS: FloatingToolbarItem[] = [
  { id: "edit", label: "Edit", icon: "edit" },
  { id: "star", label: "Star", icon: "star" },
  { id: "share", label: "Share", icon: "share" },
  { id: "delete", label: "Delete", icon: "delete" },
];

export function ButtonsPage() {
  // Common buttons.
  const pressCount = signal(0);
  const lastPressed = signal("—");

  // Button sizes.
  const lastSize = signal("—");

  // Buttons with icons.
  const iconPresses = signal(0);

  // Live icon-button toggle: four buttons share one state.
  const favorited = signal(false);

  // FABs.
  const fabPresses = signal(0);

  // Loading button: a fake 3 s upload.
  const uploading = signal(false);
  effect(() => {
    if (!uploading()) return;
    const id = setTimeout(() => uploading.set(false), 3000);
    cleanup(() => clearTimeout(id));
  });

  // Segmented buttons.
  const day = signal<string[]>(["Mon"]);
  const extras = signal<string[]>(["Icon"]);
  const viewMode = signal<string[]>(["Grid"]);

  // Connected button groups + split buttons.
  const libraryFilter = signal<string[]>(["All"]);
  const libraryTags = signal<string[]>(["Starred"]);
  const restActions = signal<string[]>(["All"]);
  const splitActions = signal(0);
  const splitPick = signal("none");
  const splitSize = signal("—");

  // FAB menu.
  const fabMenuOpen = signal(false);
  const fabMenuPick = signal("none");

  // Floating toolbar: controlled expansion + selection, caller-owned.
  const toolbarExpanded = signal(false);
  const toolbarValue = signal("edit");
  const toolbarPress = signal("—");
  const extraOptions: SegmentedButtonOption[] = [
    { id: "Icon", label: "Icon", icon: <Icon name="star" size={18} color={token("md-on-surface")} /> },
    { id: "Label", label: "Label", icon: <Icon name="edit" size={18} color={token("md-on-surface")} /> },
  ];

  /** Records a variant press for the caption. */
  const press = (label: string) => () => {
    lastPressed.set(label);
    pressCount.update((n) => n + 1);
  };

  return (
    <Scroll class="flex-1">
      <View class="flex-col gap-8 p-4 pb-8">
        <DemoSection
          title="Common buttons"
          description="The five emphasis variants at the default (md) size — every press is counted below."
        >
          <Row>
            <Button variant="filled" label="Filled" testID="demo-button-filled" onPress={press("Filled")} />
            <Button variant="tonal" label="Tonal" testID="demo-button-tonal" onPress={press("Tonal")} />
            <Button variant="outlined" label="Outlined" testID="demo-button-outlined" onPress={press("Outlined")} />
            <Button variant="text" label="Text" testID="demo-button-text" onPress={press("Text")} />
            <Button variant="elevated" label="Elevated" testID="demo-button-elevated" onPress={press("Elevated")} />
          </Row>
          <Text class="text-md-body-sm text-md-on-surface-variant">
            Last pressed: {lastPressed()} · {pressCount()} {pressCount() === 1 ? "press" : "presses"} total
          </Text>
        </DemoSection>

        <DemoSection
          title="Button sizes"
          description="Expressive heights: xs 32 · sm 40 · md 56 · lg 96 · xl 136. The large steps drop to the next line."
        >
          <Row>
            <Button size="xs" variant="filled" label="SXS" testID="demo-button-size-xs" onPress={() => lastSize.set("XS")} />
            <Button size="sm" variant="filled" label="SSM" testID="demo-button-size-sm" onPress={() => lastSize.set("SM")} />
            <Button size="md" variant="filled" label="SMD" testID="demo-button-size-md" onPress={() => lastSize.set("MD")} />
          </Row>
          <Row>
            <Button size="lg" variant="filled" label="SLG" testID="demo-button-size-lg" onPress={() => lastSize.set("LG")} />
            <Button size="xl" variant="filled" label="SXL" testID="demo-button-size-xl" onPress={() => lastSize.set("XL")} />
          </Row>
          <Text class="text-md-body-sm text-md-on-surface-variant">Last size pressed: {lastSize()}</Text>
        </DemoSection>

        <DemoSection
          title="Shapes"
          description="Every size rests as a round pill by default; the square configuration uses each size's square corner token. Pressing morphs the corner down (md round 28→12, lg square 28→16)."
        >
          <Row>
            <Button size="md" variant="filled" label="Round" shape="round" testID="demo-button-shape-round" onPress={() => lastSize.set("R")} />
            <Button size="md" variant="filled" label="Square" shape="square" testID="demo-button-shape-square" onPress={() => lastSize.set("S")} />
            <Button size="lg" variant="tonal" label="Square large" shape="square" testID="demo-button-shape-square-lg" onPress={() => lastSize.set("SL")} />
          </Row>
        </DemoSection>

        <DemoSection
          title="Disabled"
          description="Disabled buttons swallow presses and use the on-surface/12% container with 38% content."
        >
          <Row>
            <Button variant="filled" label="Filled" disabled testID="demo-button-disabled-filled" />
            <Button variant="outlined" label="Outlined" disabled testID="demo-button-disabled-outlined" />
          </Row>
        </DemoSection>

        <DemoSection
          title="Loading"
          description="While loading, the icon slot shows a variant-colored spinner and presses are gated — the label and size stay put."
        >
          <Row>
            <Button variant="filled" label="Upload" loading={uploading()} testID="demo-button-loading" />
            <Button
              variant="outlined"
              label="Start upload"
              testID="demo-button-load-toggle"
              onPress={() => uploading.set(true)}
            />
          </Row>
          <Text class="text-md-body-sm text-md-on-surface-variant">
            {uploading() ? "Uploading — spinner runs for 3 s, presses ignored" : "Idle — press Start upload to begin"}
          </Text>
        </DemoSection>

        <DemoSection
          title="With icons"
          description="Icon NAMES are the recommended contract: the button sizes and colors them per its variant, size and state. Elements stay available as the escape hatch (the disabled outlined one owns its color)."
        >
          <Row>
            <Button
              variant="filled"
              label="Check"
              icon="check"
              testID="demo-button-icon-leading"
              onPress={() => iconPresses.update((n) => n + 1)}
            />
            <Button
              variant="tonal"
              label="Continue"
              trailingIcon="arrow-forward"
              testID="demo-button-icon-trailing"
              onPress={() => iconPresses.update((n) => n + 1)}
            />
            <Button
              variant="outlined"
              label="Disabled"
              disabled
              icon={<Icon name="check" size={20} color={token("md-on-surface-variant")} />}
            />
          </Row>
          <Text class="text-md-body-sm text-md-on-surface-variant">
            Icon buttons pressed {iconPresses()} {iconPresses() === 1 ? "time" : "times"}
          </Text>
        </DemoSection>

        <DemoSection
          title="Icon buttons"
          description="The four variants, unselected and selected, then disabled — all with NAMED icons the component colors per variant, toggle state and the disabled tokens. Below: a live toggle where four buttons share one state."
        >
          <Row>
            <IconButton variant="standard" icon="favorite" testID="demo-iconbutton-standard" />
            <IconButton variant="standard" selected icon="favorite" testID="demo-iconbutton-standard-selected" />
            <IconButton variant="filled" icon="favorite" testID="demo-iconbutton-filled" />
            <IconButton variant="filled" selected icon="favorite" testID="demo-iconbutton-filled-selected" />
            <IconButton variant="tonal" icon="favorite" testID="demo-iconbutton-tonal" />
            <IconButton variant="tonal" selected icon="favorite" testID="demo-iconbutton-tonal-selected" />
            <IconButton variant="outlined" icon="favorite" testID="demo-iconbutton-outlined" />
            <IconButton variant="outlined" selected icon="favorite" testID="demo-iconbutton-outlined-selected" />
          </Row>
          <Row>
            <IconButton variant="standard" disabled icon="favorite" testID="demo-iconbutton-standard-disabled" />
            <IconButton variant="filled" disabled icon="favorite" testID="demo-iconbutton-filled-disabled" />
            <IconButton variant="tonal" disabled icon="favorite" testID="demo-iconbutton-tonal-disabled" />
            <IconButton variant="outlined" disabled icon="favorite" testID="demo-iconbutton-outlined-disabled" />
          </Row>
          <Row>
            <IconButton
              variant="standard"
              icon="favorite"
              selected={favorited()}
              onPress={() => favorited.update((v) => !v)}
              testID="demo-iconbutton-toggle"
            />
            <IconButton
              variant="filled"
              icon="favorite"
              selected={favorited()}
              onPress={() => favorited.update((v) => !v)}
              testID="demo-iconbutton-toggle-2"
            />
            <IconButton
              variant="tonal"
              icon="favorite"
              selected={favorited()}
              onPress={() => favorited.update((v) => !v)}
              testID="demo-iconbutton-toggle-3"
            />
            <IconButton
              variant="outlined"
              icon="favorite"
              selected={favorited()}
              onPress={() => favorited.update((v) => !v)}
              testID="demo-iconbutton-toggle-4"
            />
          </Row>
          <Text class="text-md-body-sm text-md-on-surface-variant">
            Shared state: {favorited() ? "selected — tap any of the four to unselect" : "not selected — tap any of the four to select"}
          </Text>
        </DemoSection>

        <DemoSection
          title="FABs"
          description="Small, medium and large primary FABs; the secondary, tertiary and surface colorways; the labeled extended forms. Icons are NAMES here — the component sizes them per form (24 for small/medium, 36 for large) and colors them per colorway."
        >
          <Row>
            <FAB size="small" icon="add" testID="demo-fab-small" onPress={() => fabPresses.update((n) => n + 1)} />
            <FAB size="medium" icon="add" testID="demo-fab-medium" onPress={() => fabPresses.update((n) => n + 1)} />
            <FAB size="large" icon="add" testID="demo-fab-large" onPress={() => fabPresses.update((n) => n + 1)} />
          </Row>
          <Row>
            <FAB size="medium" variant="secondary" icon="add" testID="demo-fab-secondary" onPress={() => fabPresses.update((n) => n + 1)} />
            <FAB size="medium" variant="tertiary" icon="add" testID="demo-fab-tertiary" onPress={() => fabPresses.update((n) => n + 1)} />
            <FAB size="medium" variant="surface" icon="add" testID="demo-fab-surface" onPress={() => fabPresses.update((n) => n + 1)} />
          </Row>
          <Row>
            <FAB size="extended" label="Create" icon="add" testID="demo-fab-extended" onPress={() => fabPresses.update((n) => n + 1)} />
            <FAB size="large" label="Create" icon="add" testID="demo-fab-extended-large" onPress={() => fabPresses.update((n) => n + 1)} />
          </Row>
          <Text class="text-md-body-sm text-md-on-surface-variant">
            FABs pressed {fabPresses()} {fabPresses() === 1 ? "time" : "times"} — the labeled large runs the extended-fab.large metrics (96 high, headline-small label).
          </Text>
        </DemoSection>

        <DemoSection
          title="Segmented buttons"
          description="A single-select group picks one day; a multiple-select group toggles extras (element icons — the escape hatch); a compact sm group with named icons. Selected segments show a check."
        >
          <SegmentedButton
            options={DAY_OPTIONS}
            value={day()}
            onChange={(next) => day.set(next)}
            testID="demo-segmented-single"
          />
          <Text class="text-md-body-sm text-md-on-surface-variant">
            Selected day: {day()[0] ?? "none"}
          </Text>
          <SegmentedButton
            options={extraOptions}
            value={extras()}
            multiple
            onChange={(next) => extras.set(next)}
            testID="demo-segmented-multi"
          />
          <Text class="text-md-body-sm text-md-on-surface-variant">
            Extras: {extras().length > 0 ? extras().join(" + ") : "none"}
          </Text>
          <SegmentedButton
            size="sm"
            options={VIEW_OPTIONS}
            value={viewMode()}
            onChange={(next) => viewMode.set(next)}
            testID="demo-segmented-sm"
          />
          <Text class="text-md-body-sm text-md-on-surface-variant">
            View (sm, 40 high): {viewMode()[0] ?? "none"}
          </Text>
        </DemoSection>

        <DemoSection
          title="Button group"
          description="Connected related actions with 2dp between-segment gaps and per-corner shapes. Press and HOLD a segment — it expands by the hub's 15% width multiplier while its neighbors compress; releasing settles it back. Below: the same actions as a multiple-select toggle group, and a resting sm group (no expand — it hugs its content)."
        >
          <ConnectedButtonGroup
            options={LIBRARY_ACTIONS}
            value={libraryFilter()}
            expandOnPress
            onChange={(next) => libraryFilter.set(next)}
            testID="demo-buttongroup"
          />
          <Text class="text-md-body-sm text-md-on-surface-variant">
            Selected: {libraryFilter()[0] ?? "none"}
          </Text>
          <ConnectedButtonGroup
            options={LIBRARY_ACTIONS}
            value={libraryTags()}
            multiple
            expandOnPress
            onChange={(next) => libraryTags.set(next)}
            testID="demo-buttongroup-multi"
          />
          <Text class="text-md-body-sm text-md-on-surface-variant">
            Toggled: {libraryTags().length > 0 ? libraryTags().join(" + ") : "none"} — selected segments keep their icon recolored (no check).
          </Text>
          <ConnectedButtonGroup
            size="sm"
            options={LIBRARY_ACTIONS}
            value={restActions()}
            onChange={(next) => restActions.set(next)}
            testID="demo-buttongroup-sm"
          />
          <Text class="text-md-body-sm text-md-on-surface-variant">
            Resting sm (40 high): {restActions()[0] ?? "none"}
          </Text>
        </DemoSection>

        <DemoSection
          title="Split button"
          description="A filled leading action plus a trailing toggle: the chevron rotates 180° and the attached menu hangs above it. Press the chevron, pick an entry — the menu closes and reports."
        >
          <SplitButton
            label="Save"
            variant="filled"
            items={SAVE_ITEMS}
            menuAlign="top"
            onAction={() => splitActions.update((n) => n + 1)}
            onChange={(id) => splitPick.set(id)}
            testID="demo-splitbutton"
          />
          <Text class="text-md-body-sm text-md-on-surface-variant">
            Last action: {splitActions()} {splitActions() === 1 ? "press" : "presses"} · Menu pick: {splitPick()}
          </Text>
        </DemoSection>

        <DemoSection
          title="Split button variants"
          description="The other three color configurations — tonal, elevated (with a leading icon name) and outlined, whose border rides the joined pill frame. Each opens its own attached menu below it (the default align)."
        >
          <Row>
            <SplitButton label="Tonal" variant="tonal" items={SAVE_ITEMS} testID="demo-splitbutton-tonal" />
            <SplitButton label="Elevated" variant="elevated" icon="download" items={SAVE_ITEMS} testID="demo-splitbutton-elevated" />
            <SplitButton label="Outlined" variant="outlined" items={SAVE_ITEMS} testID="demo-splitbutton-outlined" />
          </Row>
        </DemoSection>

        <DemoSection
          title="Split button sizes"
          description="The remaining Expressive heights — md sits in the demo above; here xs 32 · sm 40 · lg 96 · xl 136, resting on the full pill with morphing inner corners."
        >
          <Row>
            <SplitButton label="XS" size="xs" items={SAVE_ITEMS} testID="demo-split-size-xs" onAction={() => splitSize.set("XS")} />
            <SplitButton label="SM" size="sm" items={SAVE_ITEMS} testID="demo-split-size-sm" onAction={() => splitSize.set("SM")} />
          </Row>
          <Row>
            <SplitButton label="LG" size="lg" items={SAVE_ITEMS} testID="demo-split-size-lg" onAction={() => splitSize.set("LG")} />
            <SplitButton label="XL" size="xl" items={SAVE_ITEMS} testID="demo-split-size-xl" onAction={() => splitSize.set("XL")} />
          </Row>
          <Text class="text-md-body-sm text-md-on-surface-variant">Last size action: {splitSize()}</Text>
        </DemoSection>

        <DemoSection
          title="FAB menu"
          description="A controlled FAB menu: the anchor's add icon rotates into a close sign and the items stagger open above it — “Go live” is disabled and takes no presses."
        >
          <Row>
            <Button
              variant="tonal"
              label={fabMenuOpen() ? "Close menu" : "Open menu"}
              onPress={() => fabMenuOpen.update((v) => !v)}
              testID="demo-fabmenu-toggle"
            />
            <Text class="text-md-body-md text-md-on-surface-variant">
              Last action: {fabMenuPick()}
            </Text>
          </Row>
          <View class="relative h-72 self-stretch overflow-hidden rounded-md-md border border-md-outline-variant">
            <View class="absolute right-4 bottom-4">
              <FabMenu
                items={FAB_MENU_ITEMS}
                open={fabMenuOpen()}
                onChange={(open) => fabMenuOpen.set(open)}
                onAction={(id) => fabMenuPick.set(id)}
                itemDisabled={(id) => id === "live"}
                testID="demo-fabmenu"
              />
            </View>
          </View>
        </DemoSection>

        <DemoSection
          title="Floating toolbar"
          description="A controlled contextual pill — surface-container fill, 64dp tall, corner-full, level-3 shadow at rest. The toggle flips the caller-owned expanded signal: the labels spring in beside the icons (one LayoutAnimation morph). “Delete” is disabled and takes no presses."
        >
          <Row>
            <Button
              variant="text"
              size="sm"
              label={toolbarExpanded() ? "Collapse" : "Expand"}
              onPress={() => toolbarExpanded.update((v) => !v)}
              testID="demo-floatingtoolbar-toggle"
            />
            <Text class="text-md-body-md text-md-on-surface-variant">
              Selected: {toolbarValue()} · Last press: {toolbarPress()}
            </Text>
          </Row>
          <FloatingToolbar
            items={TOOLBAR_ACTIONS}
            expanded={toolbarExpanded()}
            value={toolbarValue()}
            onChange={(id) => toolbarValue.set(id)}
            onItemPress={(id) => toolbarPress.set(id)}
            disabledIds={["delete"]}
            testID="demo-floatingtoolbar"
          />
        </DemoSection>
      </View>
    </Scroll>
  );
}
