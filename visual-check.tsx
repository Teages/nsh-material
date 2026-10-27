/**
 * Visual-QA entry — NOT part of the showcase app; safe to delete.
 *
 * A DETERMINISTIC AUTO-CYCLER for automated screenshots: instead of reading
 * the page URL (the nsh sandbox has no `location`, so hash routing silently
 * fell back to home in the packaged web app), the entry cycles through every
 * screen on a fixed timer. A headless browser driven with
 * `--virtual-time-budget` fast-forwards the cycle deterministically and
 * captures whatever the virtual clock says is on screen.
 *
 * ── Schedule ──────────────────────────────────────────────────────────────
 * PERIOD = 3000 virtual ms per screen, SCHEDULE in order:
 *
 *   screen i is mounted exactly during the virtual-ms window
 *   [i * 3000, (i + 1) * 3000).  Recommended screenshot moment: the END of
 *   each window minus 500 ms, i.e. capture at  i * 3000 + 2500  (run headless
 *   Chrome with --virtual-time-budget=<i * 3000 + 2500> and screenshot after
 *   load). Overlay screens additionally auto-open their overlay 800 ms into
 *   their window, leaving 1700 ms for the entrance spring to settle before
 *   the capture moment. One full cycle is 14 × 3000 = 42000 virtual ms.
 *
 *   i   screen     virtual-ms window      auto-open   capture at
 *   0   home       [     0,  3000)        —            2500
 *   1   buttons    [  3000,  6000)        —            5500
 *   2   selection  [  6000,  9000)        —            8500
 *   3   containers [  9000, 12000)        —           11500
 *   4   inputs     [ 12000, 15000)        —           14500
 *   5   navigation [ 15000, 18000)        —           17500
 *   6   lists      [ 18000, 21000)        —           20500
 *   7   overlays   [ 21000, 24000)        —           23500
 *   8   theme      [ 24000, 27000)        —           26500
 *   9   motion     [ 27000, 30000)        —           29500
 *   10  dialog     [ 30000, 33000)       30800        32500
 *   11  sheet      [ 33000, 36000)       33800        35500
 *   12  snackbar   [ 36000, 39000)       36800        38500
 *   13  menu       [ 39000, 42000)       39800        41500
 * ───────────────────────────────────────────────────────────────────────────
 *
 * Mechanics: a module-level `index` signal is advanced every PERIOD by
 * `setInterval` (documented timer API) inside the root component's effect,
 * with `cleanup` clearing the interval on unmount. The screen subtree is
 * keyed by index (an `<Each>` over `[index()]`), so every screen remounts
 * fresh at its window start — overlay demos' `autoOpenSignal(800)` timers
 * therefore start at i * 3000 and flip open at i * 3000 + 800, and page
 * signals/animations restart cleanly on every visit.
 *
 * Overlay variants replicate their demos from src/showcase/pages/overlays.tsx
 * with the same components, classes and testIDs. The snackbar's `duration`
 * is stretched to 60 s (default 4 s) so an automated screenshot cannot race
 * its auto-dismiss within a 3 s window.
 *
 * The home screen renders `<App />` alone: the shell's root already is a
 * `flex-1 bg-md-surface` view with the safe-area insets applied, and nesting
 * it in another padded root would double them. Every other screen renders
 * its own root with exactly those insets plus the shared chrome (small
 * TopAppBar titled with the screen name + full-height Scroll).
 */

import { cleanup, effect, mount, signal, token } from "nsh";
import type { Component, JSX } from "nsh";
import { Scroll, Text, View } from "nsh";
import { App } from "./src/showcase/shell";
import { CATEGORIES } from "./src/showcase/registry";
import { TopAppBar } from "./src/md3/top-app-bar";
import { Button } from "./src/md3/button";
import { Dialog } from "./src/md3/dialog";
import { BottomSheet } from "./src/md3/bottom-sheet";
import { Snackbar } from "./src/md3/snackbar";
import { Menu, MenuItem } from "./src/md3/menu";
import { List, ListItem } from "./src/md3/list";
import { Icon } from "./src/md3/icon";

/** Virtual ms each screen stays on screen. */
const PERIOD_MS = 3000;

/** Virtual ms after a screen's window starts when overlays auto-open. */
const OPEN_DELAY_MS = 800;

/** The four auto-opened overlay demos. */
type OverlayDemo = "dialog" | "sheet" | "snackbar" | "menu";

/** One schedule entry: the shell, a showcase page, or an overlay demo. */
type ScreenSpec =
  | { id: "home"; kind: "shell" }
  | { id: string; kind: "page"; title: string; Page: Component }
  | { id: OverlayDemo; kind: "overlay"; title: string; demo: OverlayDemo };

/** The cycle order — index i of this array is on screen during
 * [i * PERIOD_MS, (i + 1) * PERIOD_MS). Pages follow the registry's display
 * order; the four overlay demos close the cycle. */
const SCHEDULE: ScreenSpec[] = [
  { id: "home", kind: "shell" },
  ...CATEGORIES.map((category) => ({
    id: category.id,
    kind: "page" as const,
    title: category.title,
    Page: category.Page,
  })),
  { id: "dialog", kind: "overlay", title: "Overlays — Dialog", demo: "dialog" },
  { id: "sheet", kind: "overlay", title: "Overlays — Sheet", demo: "sheet" },
  { id: "snackbar", kind: "overlay", title: "Overlays — Snackbar", demo: "snackbar" },
  { id: "menu", kind: "overlay", title: "Overlays — Menu", demo: "menu" },
];

/** The current schedule index; the cycler's interval advances it. */
const index = signal(0);

/**
 * An `open` signal that flips true `delayMs` after the screen mounts. The
 * setTimeout runs inside an effect in the component's scope; `cleanup`
 * clears the timer if the screen unmounts first (the same pattern
 * md3/snackbar.tsx uses for its auto-dismiss).
 */
function autoOpenSignal(delayMs: number) {
  const open = signal(false);
  effect(() => {
    const id = setTimeout(() => open.set(true), delayMs);
    cleanup(() => clearTimeout(id));
  });
  return open;
}

/** The Overlays page's Dialog demo, auto-opened (same demo, same testIDs). */
function DialogDemo() {
  const open = autoOpenSignal(OPEN_DELAY_MS);
  const result = signal("Nothing deleted yet");
  return (
    <View class="flex-col gap-8 p-4 pb-8">
      <View class="relative h-80 self-stretch overflow-hidden rounded-md-md border border-md-outline-variant">
        <View class="flex-1 items-center justify-center gap-3 px-4">
          <Text class="text-md-body-md text-md-on-surface-variant">{result()}</Text>
          <Button
            variant="tonal"
            label="Show dialog"
            onPress={() => open.set(true)}
            testID="demo-dialog-open"
          />
        </View>
        <Dialog
          open={open()}
          onDismiss={() => open.set(false)}
          icon={<Icon name="delete" size={24} color={token("md-error")} />}
          headline="Delete item?"
          confirm={{
            label: "Delete",
            onPress: () => {
              result.set("Item deleted");
              open.set(false);
            },
          }}
          dismiss={{
            label: "Cancel",
            onPress: () => {
              result.set("Cancelled — item kept");
              open.set(false);
            },
          }}
          testID="demo-dialog"
        >
          This permanently removes the item from your library. This cannot be undone.
        </Dialog>
      </View>
    </View>
  );
}

/** The Overlays page's BottomSheet demo (3 ListItems), auto-opened. */
function SheetDemo() {
  const open = autoOpenSignal(OPEN_DELAY_MS);
  const pick = signal("No action chosen");
  return (
    <View class="flex-col gap-8 p-4 pb-8">
      <View class="relative h-96 self-stretch overflow-hidden rounded-md-md border border-md-outline-variant">
        <View class="flex-1 items-center justify-center gap-3 px-4">
          <Text class="text-md-body-md text-md-on-surface-variant">{pick()}</Text>
          <Button
            variant="tonal"
            label="Open sheet"
            onPress={() => open.set(true)}
            testID="demo-sheet-open"
          />
        </View>
        <BottomSheet open={open()} onDismiss={() => open.set(false)} testID="demo-sheet">
          <Text class="pb-2 text-md-title-md text-md-on-surface">Actions</Text>
          <List class="rounded-md-md">
            <ListItem
              headline="Share"
              leading={<Icon name="share" size={24} color={token("md-on-surface-variant")} />}
              onPress={() => {
                pick.set("Shared");
                open.set(false);
              }}
              testID="demo-sheet-share"
            />
            <ListItem
              headline="Edit"
              leading={<Icon name="edit" size={24} color={token("md-on-surface-variant")} />}
              onPress={() => {
                pick.set("Edited");
                open.set(false);
              }}
              testID="demo-sheet-edit"
            />
            <ListItem
              headline="Delete"
              leading={<Icon name="delete" size={24} color={token("md-error")} />}
              onPress={() => {
                pick.set("Deleted");
                open.set(false);
              }}
              testID="demo-sheet-delete"
            />
          </List>
        </BottomSheet>
      </View>
    </View>
  );
}

/**
 * The Overlays page's Snackbar demo (message + Undo action), auto-opened.
 * `duration` is stretched to 60 s — the demo's default 4 s auto-dismiss
 * would race the screenshot.
 */
function SnackbarDemo() {
  const open = autoOpenSignal(OPEN_DELAY_MS);
  const undos = signal(0);
  return (
    <View class="flex-col gap-8 p-4 pb-8">
      <View class="relative h-64 self-stretch overflow-hidden rounded-md-md border border-md-outline-variant">
        <View class="flex-1 items-center justify-center gap-3 px-4">
          <Text class="text-md-body-md text-md-on-surface-variant">
            Undone {undos()} times
          </Text>
          <Button
            variant="tonal"
            label="Show snackbar"
            onPress={() => open.set(true)}
            testID="demo-snackbar-open"
          />
        </View>
        <Snackbar
          open={open()}
          message="Photo archived"
          actionLabel="Undo"
          duration={60000}
          onAction={() => {
            undos.update((n) => n + 1);
            open.set(false);
          }}
          onDismiss={() => open.set(false)}
          testID="demo-snackbar"
        />
      </View>
    </View>
  );
}

/** The Overlays page's Menu demo (3 MenuItems), auto-opened. */
function MenuDemo() {
  const open = autoOpenSignal(OPEN_DELAY_MS);
  const pick = signal("List view");
  return (
    <View class="flex-col gap-8 p-4 pb-8">
      <View class="relative h-72 self-stretch overflow-hidden rounded-md-md border border-md-outline-variant">
        <View class="flex-col items-start gap-3 p-4">
          <Text class="text-md-body-md text-md-on-surface-variant">
            Sort by: {pick()}
          </Text>
          <View class="relative">
            <Button
              variant="outlined"
              label="Open menu"
              onPress={() => open.set(true)}
              testID="demo-menu-open"
            />
            <Menu open={open()} onDismiss={() => open.set(false)} testID="demo-menu">
              <MenuItem
                label="List view"
                selected={pick() === "List view"}
                onPress={() => {
                  pick.set("List view");
                  open.set(false);
                }}
                testID="demo-menu-list"
              />
              <MenuItem
                label="Grid view"
                selected={pick() === "Grid view"}
                onPress={() => {
                  pick.set("Grid view");
                  open.set(false);
                }}
                testID="demo-menu-grid"
              />
              <MenuItem
                label="Compact view"
                selected={pick() === "Compact view"}
                onPress={() => {
                  pick.set("Compact view");
                  open.set(false);
                }}
                testID="demo-menu-compact"
              />
            </Menu>
          </View>
        </View>
      </View>
    </View>
  );
}

/** The auto-opened overlay demo screens, by demo id. */
const OVERLAY_SCREENS: Record<OverlayDemo, Component> = {
  dialog: DialogDemo,
  sheet: SheetDemo,
  snackbar: SnackbarDemo,
  menu: MenuDemo,
};

/** One schedule entry's screen: `<App />` for the shell; TopAppBar + Scroll
 * chrome around the page or auto-opened overlay demo for everything else. */
function Screen(props: { spec: ScreenSpec }): JSX.Element {
  const spec = props.spec;
  if (spec.kind === "shell") {
    // The shell's root already is a full-height `bg-md-surface` view with
    // the safe-area insets applied — render it alone so they aren't doubled.
    return <App />;
  }
  return (
    <View class="flex-1 bg-md-surface pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)]">
      <View class="flex-1 flex-col">
        <TopAppBar title={spec.title} size="small" />
        <Scroll class="flex-1">
          {spec.kind === "page" ? spec.Page({}) : <OverlayScreen demo={spec.demo} />}
        </Scroll>
      </View>
    </View>
  );
}

/** An overlay demo screen by id (helper keeps the Screen JSX narrow). */
function OverlayScreen(props: { demo: OverlayDemo }): JSX.Element {
  const Demo = OVERLAY_SCREENS[props.demo];
  return <Demo />;
}

function VisualCheck(): JSX.Element {
  // The cycler: advance to the next screen every PERIOD (documented timer
  // API), clearing the interval on unmount.
  effect(() => {
    const id = setInterval(() => {
      index.update((i) => (i + 1) % SCHEDULE.length);
    }, PERIOD_MS);
    cleanup(() => clearInterval(id));
  });
  // Key the screen subtree by index so every window mounts its screen fresh:
  // overlay auto-open timers start at the window's first virtual ms, and
  // page signals/animations restart on every visit.
  return (
    <Each of={[index()]} key={(i) => `screen-${i}`}>
      {() => {
        const spec = SCHEDULE[index() % SCHEDULE.length];
        return <Screen spec={spec} />;
      }}
    </Each>
  );
}

mount(VisualCheck);
