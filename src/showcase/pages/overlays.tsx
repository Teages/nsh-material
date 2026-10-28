/**
 * Showcase page "Overlays": Dialog, BottomSheet, Snackbar, SnackbarHost,
 * Menu and Tooltip. Every overlay demo sits inside a relative,
 * overflow-hidden preview box so the overlay's absolute positioning
 * resolves against the box instead of the page.
 */

import { Scroll, Text, View, signal, token } from "nsh";
import { Dialog } from "../../md3/dialog";
import { BottomSheet } from "../../md3/bottom-sheet";
import { Snackbar } from "../../md3/snackbar";
import { SnackbarHost } from "../../md3/snackbar-host";
import type { SnackbarEntry } from "../../md3/snackbar-host";
import { Menu, MenuDivider, MenuItem } from "../../md3/menu";
import { Tooltip } from "../../md3/tooltip";
import { RichTooltip } from "../../md3/rich-tooltip";
import { Button, IconButton } from "../../md3/button";
import { List, ListItem } from "../../md3/list";
import { Icon } from "../../md3/icon";
import { DemoSection, Row } from "../ui";

const SNACK_MESSAGES = [
  "Photo archived",
  "Draft saved",
  "Message sent",
  "File uploaded",
  "Playlist updated",
] as const;

export function OverlaysPage() {
  const dialogOpen = signal(false);
  const dialogResult = signal("Nothing deleted yet");
  const sheetOpen = signal(false);
  const sheetPick = signal("No action chosen");
  const snackOpen = signal(false);
  const undos = signal(0);
  const stdPick = signal("Standard dock — inline, no scrim");
  const menuOpen = signal(false);
  const menuPick = signal("List view");
  const likes = signal(0);
  const richUndos = signal(0);
  const hostQueue = signal<SnackbarEntry[]>([]);
  const hostStatus = signal("Queue empty — add a snackbar");
  const hostUndone = signal(0);
  let hostSeq = 0;
  // The host calls onAction BEFORE onDismiss when an action completes an
  // entry (documented in snackbar-host.tsx); remembering the last action id
  // here lets the dismissal caption say “closed via action” vs “timed out”.
  let lastActionId: string | undefined;

  const addSnack = (withAction: boolean) => {
    hostSeq += 1;
    const id = String(hostSeq);
    const message = `${SNACK_MESSAGES[(hostSeq - 1) % SNACK_MESSAGES.length]} (#${id})`;
    hostQueue.update((q) => [
      ...q,
      {
        id,
        message,
        actionLabel: withAction ? "Undo" : undefined,
        withDismissAction: withAction,
        // Actionless → the 4 s Short default; actioned → indefinite
        // (the androidx default rule this rebuild adopted).
        duration: withAction ? undefined : 4000,
      },
    ]);
    hostStatus.set(`Queued #${id} · ${hostQueue().length} in queue`);
  };

  return (
    <Scroll class="flex-1">
      <View class="flex-col gap-8 p-4 pb-8">
        <DemoSection
          title="Dialog"
          description="A modal card over a scrim — Cancel keeps the item, Delete sets the caption."
        >
          <View class="relative h-80 self-stretch overflow-hidden rounded-md-md border border-md-outline-variant">
            <View class="flex-1 items-center justify-center gap-3 px-4">
              <Text class="text-md-body-md text-md-on-surface-variant">{dialogResult()}</Text>
              <Button
                variant="tonal"
                label="Show dialog"
                onPress={() => dialogOpen.set(true)}
                testID="demo-dialog-open"
              />
            </View>
            <Dialog
              open={dialogOpen()}
              onDismiss={() => dialogOpen.set(false)}
              icon={<Icon name="delete" size={24} color={token("md-error")} />}
              headline="Delete item?"
              divider
              confirm={{
                label: "Delete",
                onPress: () => {
                  dialogResult.set("Item deleted");
                  dialogOpen.set(false);
                },
              }}
              dismiss={{
                label: "Cancel",
                onPress: () => {
                  dialogResult.set("Cancelled — item kept");
                  dialogOpen.set(false);
                },
              }}
              testID="demo-dialog"
            >
              This permanently removes the item from your library. This cannot be undone.
            </Dialog>
          </View>
        </DemoSection>

        <DemoSection
          title="Bottom sheet"
          description="A modal sheet docked to the bottom with a drag handle — pick an action."
        >
          <View class="relative h-96 self-stretch overflow-hidden rounded-md-md border border-md-outline-variant">
            <View class="flex-1 items-center justify-center gap-3 px-4">
              <Text class="text-md-body-md text-md-on-surface-variant">{sheetPick()}</Text>
              <Button
                variant="tonal"
                label="Open sheet"
                onPress={() => sheetOpen.set(true)}
                testID="demo-sheet-open"
              />
            </View>
            <BottomSheet
              open={sheetOpen()}
              onDismiss={() => sheetOpen.set(false)}
              testID="demo-sheet"
            >
              <Text class="pb-2 text-md-title-md text-md-on-surface">Actions</Text>
              <List class="rounded-md-md">
                <ListItem
                  headline="Share"
                  leading={<Icon name="share" size={24} color={token("md-on-surface-variant")} />}
                  onPress={() => {
                    sheetPick.set("Shared");
                    sheetOpen.set(false);
                  }}
                  testID="demo-sheet-share"
                />
                <ListItem
                  headline="Edit"
                  leading={<Icon name="edit" size={24} color={token("md-on-surface-variant")} />}
                  onPress={() => {
                    sheetPick.set("Edited");
                    sheetOpen.set(false);
                  }}
                  testID="demo-sheet-edit"
                />
                <ListItem
                  headline="Delete"
                  leading={<Icon name="delete" size={24} color={token("md-error")} />}
                  onPress={() => {
                    sheetPick.set("Deleted");
                    sheetOpen.set(false);
                  }}
                  testID="demo-sheet-delete"
                />
              </List>
            </BottomSheet>
          </View>
        </DemoSection>

        <DemoSection
          title="Bottom sheet (standard dock)"
          description="The standard variant is an always-visible inline dock — no scrim, open is ignored; the handle press is an override hook."
        >
          <View class="self-stretch overflow-hidden rounded-md-md border border-md-outline-variant">
            <View class="items-center gap-1 px-4 py-3">
              <Text class="text-md-body-md text-md-on-surface-variant" testID="demo-sheet-std-status">
                {stdPick()}
              </Text>
            </View>
            <BottomSheet
              variant="standard"
              open
              onHandlePress={() => stdPick.set("Handle pressed")}
              testID="demo-sheet-std"
            >
              <List class="rounded-md-md">
                <ListItem
                  headline="Archive"
                  leading={<Icon name="download" size={24} color={token("md-on-surface-variant")} />}
                  onPress={() => stdPick.set("Archived")}
                  testID="demo-sheet-std-archive"
                />
              </List>
            </BottomSheet>
          </View>
        </DemoSection>

        <DemoSection
          title="Snackbar"
          description="A brief confirmation with an Undo action — this demo pins the 4 s timer (an actioned snackbar defaults to indefinite)."
        >
          <View class="relative h-64 self-stretch overflow-hidden rounded-md-md border border-md-outline-variant">
            <View class="flex-1 items-center justify-center gap-3 px-4">
              <Text class="text-md-body-md text-md-on-surface-variant">
                Undone {undos()} times
              </Text>
              <Button
                variant="tonal"
                label="Show snackbar"
                onPress={() => snackOpen.set(true)}
                testID="demo-snackbar-open"
              />
            </View>
            <Snackbar
              open={snackOpen()}
              message="Photo archived"
              actionLabel="Undo"
              duration={4000}
              onAction={() => {
                undos.update((n) => n + 1);
                snackOpen.set(false);
              }}
              onDismiss={() => snackOpen.set(false)}
              testID="demo-snackbar"
            />
          </View>
        </DemoSection>

        <DemoSection
          title="Snackbar host"
          description="A controlled queue — the host shows the oldest entries (two stacked here) and reports; removal happens in onDismiss. Actionless entries time out after 4 s; actioned ones stay (indefinite) until Undo or the close affordance dismisses them."
        >
          <View class="relative h-72 self-stretch overflow-hidden rounded-md-md border border-md-outline-variant">
            <View class="flex-1 items-center justify-center gap-3 px-4">
              <Text class="text-md-body-md text-md-on-surface-variant">
                Undone {hostUndone()} times
              </Text>
              <Row>
                <Button
                  variant="tonal"
                  label="Add snackbar"
                  onPress={() => addSnack(false)}
                  testID="demo-snackhost-add"
                />
                <Button
                  variant="tonal"
                  label="Add with action"
                  onPress={() => addSnack(true)}
                  testID="demo-snackhost-add-action"
                />
              </Row>
              <Text class="text-md-body-sm text-md-on-surface-variant" testID="demo-snackhost-status">
                {hostStatus()}
              </Text>
            </View>
            <SnackbarHost
              queue={hostQueue()}
              maxVisible={2}
              onAction={(id) => {
                lastActionId = id;
                hostUndone.update((n) => n + 1);
                hostStatus.set(`Action “Undo” pressed on #${id}`);
              }}
              onDismiss={(id) => {
                const viaAction = lastActionId === id;
                lastActionId = undefined;
                hostQueue.update((q) => q.filter((e) => e.id !== id));
                hostStatus.set(
                  viaAction ? `#${id} closed via action` : `#${id} timed out`,
                );
              }}
              testID="demo-snackhost"
            />
          </View>
        </DemoSection>

        <DemoSection
          title="Menu"
          description="An anchored dropdown — the selected row fills with the selection color and carries the check; a divider groups the entries and the last row shows a trailing label."
        >
          <View class="relative h-96 self-stretch overflow-hidden rounded-md-md border border-md-outline-variant">
            <View class="flex-col items-start gap-3 p-4">
              <Text class="text-md-body-md text-md-on-surface-variant">
                Sort by: {menuPick()}
              </Text>
              <View class="relative">
                <Button
                  variant="outlined"
                  label="Open menu"
                  onPress={() => menuOpen.set(true)}
                  testID="demo-menu-open"
                />
                <Menu
                  open={menuOpen()}
                  onDismiss={() => menuOpen.set(false)}
                  testID="demo-menu"
                >
                  <MenuItem
                    label="List view"
                    selected={menuPick() === "List view"}
                    onPress={() => {
                      menuPick.set("List view");
                      menuOpen.set(false);
                    }}
                    testID="demo-menu-list"
                  />
                  <MenuItem
                    label="Grid view"
                    selected={menuPick() === "Grid view"}
                    onPress={() => {
                      menuPick.set("Grid view");
                      menuOpen.set(false);
                    }}
                    testID="demo-menu-grid"
                  />
                  <MenuItem
                    label="Compact view"
                    selected={menuPick() === "Compact view"}
                    onPress={() => {
                      menuPick.set("Compact view");
                      menuOpen.set(false);
                    }}
                    testID="demo-menu-compact"
                  />
                  <MenuDivider testID="demo-menu-divider" />
                  <MenuItem
                    label="Rename"
                    trailingText="F2"
                    onPress={() => menuOpen.set(false)}
                    testID="demo-menu-rename"
                  />
                </Menu>
              </View>
            </View>
          </View>
        </DemoSection>

        <DemoSection
          title="Tooltip"
          description="Hover to reveal the plain tooltip above the heart. The heart is a pressable child, so it consumes taps while the tooltip shows."
        >
          <Row>
            <Tooltip label="Loved it" testID="demo-tooltip">
              <IconButton
                variant="standard"
                icon={<Icon name="favorite" size={24} color={token("md-primary")} />}
                onPress={() => likes.update((n) => n + 1)}
                testID="demo-tooltip-like"
              />
            </Tooltip>
            <Text class="text-md-body-md text-md-on-surface-variant">{likes()} loves</Text>
          </Row>
        </DemoSection>

        <DemoSection
          title="Rich tooltip"
          description="Long-press the archive icon — the rich tooltip stays up and its Undo action is pressable while shown: pressing it increments the counter (Escape also hides; hover won't reveal a persistent tooltip)."
        >
          <Row>
            <RichTooltip
              headline="Photo archived"
              text="Moved to your archive. Changed your mind?"
              action={{ label: "Undo", onPress: () => richUndos.update((n) => n + 1) }}
              testID="demo-richtooltip"
            >
              {/* A NON-pressable trigger: the wrapper owns the long-press — a
                  pressable child (an IconButton) would consume the press and
                  the tooltip could never reveal (the engine's press-host
                  chain is nearest-pressable-first). */}
              <View
                class="h-12 w-12 items-center justify-center"
                testID="demo-richtooltip-trigger"
              >
                <Icon name="image" size={24} color={token("md-on-surface-variant")} />
              </View>
            </RichTooltip>
            <Text class="text-md-body-md text-md-on-surface-variant" testID="demo-richtooltip-count">
              Undone {richUndos()} times
            </Text>
          </Row>
        </DemoSection>
      </View>
    </Scroll>
  );
}
