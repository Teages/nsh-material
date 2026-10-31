/**
 * Test fixture for src/dialog.test.tsx — a screen exercising the token-stack
 * dialog rebuild: the basic card (headline/supporting text/ confirm + dismiss),
 * the dismiss+confirm press paths with counters, the dismissal paths (scrim tap,
 * Escape, the card's press-swallow), the anatomy dialog (icon NAME slot,
 * divider, form TextField, a DISABLED confirming action) and probe Texts bound
 * to dialogColors (the card and scrim draw on Views, unreadable by spanStyle).
 * Lives in playground/.
 *
 * ROOT-HOSTED OVERLAYS (R7-h ruling; playground/navigation-drawer.tsx
 * precedent): both dialogs mount as SIBLINGS of the Scroll, directly under the
 * app root — press-open mounts of deep-in-Scroll overlay subtrees have blown the
 * engine's JS budget before; the trigger buttons live in the Scroll, the
 * surfaces live at the root. The basic dialog lifts its card off the window's
 * center (`marginBottom: 384`, the library.tsx fx-dialog precedent) so a press
 * at the scrim testID's middle lands on the scrim, not on the card.
 */

import { Button } from "../../src/button";
import { useComponentTokens } from "../../src/component-tokens";
import { DIALOG_TOKENS } from "../../src/dialog-tokens";
import { TextField } from "../../src/text-field";
import { Dialog, dialogColors } from "../../src/dialog";
import type { JSX } from "nsh";
import { Scroll, Text, View, mount, signal } from "nsh";

function Caption(props: { children: string }) {
  return <Text style={{ fontSize: 14, lineHeight: 20, color: "#000000" }}>{props.children}</Text>;
}

/** Press counter Text for one action (the positive control). */
function Count(props: { id: string; counts: () => Record<string, number> }) {
  return (
    <Text testID={`c-${props.id}`} style={{ fontSize: 14, lineHeight: 20, color: "#000000" }}>
      {props.counts()[props.id] ?? 0}
    </Text>
  );
}

/** Probe Texts bound to the colors resolver (light-scheme pins; the real
 * card spans + scrim cover the reactive theme-switch assertions). */
function ProbeRow() {
  const tokens = useComponentTokens(DIALOG_TOKENS);
  const c = () => dialogColors(tokens);
  const probe = (slot: string, color: () => string): JSX.Element => (
    <View testID={`p-${slot}`}>
      <Text style={{ fontSize: 14, lineHeight: 20, color: color() }}>{`p-${slot}`}</Text>
    </View>
  );
  return (
    <View style={{ flexDirection: "column", rowGap: 8 }}>
      {probe("container", () => c().container)}
      {probe("scrim", () => c().scrim)}
      {probe("icon", () => c().icon)}
      {probe("headline", () => c().headline)}
      {probe("supporting", () => c().supporting)}
      {probe("action", () => c().action)}
    </View>
  );
}

function DialogDemoApp() {
  const open = signal(false);
  const anatomyOpen = signal(false);
  const counts = signal<Record<string, number>>({});
  const events = signal<string[]>([]);
  const name = signal("");
  const bump = (id: string) => counts.update((c) => ({ ...c, [id]: (c[id] ?? 0) + 1 }));
  const log = (msg: string) => events.update((e) => [...e, msg]);

  return (
    <View style={{ flex: 1, backgroundColor: "#ffffff" }}>
      <Scroll style={{ flex: 1 }}>
        <View style={{ flexDirection: "column", rowGap: 24, padding: 16 }}>
          {/* Headless screen engine: scroll content ABOVE the content
              origin is clipped (nsh-testing screen.rs shown()) — the
              first row's controls must sit below the scroll origin
              (≥184dp of content above it; fab-menu precedent). */}
          <View style={{ height: 200 }} />

          {/* 1 — basic dialog: triggers + action counters (the surface is
              root-hosted below) */}
          <Caption>Basic dialog (root-hosted overlay)</Caption>
          <View style={{ flexDirection: "row", columnGap: 16, alignItems: "center" }}>
            <Button
              testID="dx-open"
              label="Open dialog"
              onPress={() => {
                open.set(true);
                log("open");
              }}
            />
            <View style={{ flexDirection: "row", columnGap: 8 }}>
              <Count id="confirm" counts={() => counts()} />
              <Count id="dismiss-action" counts={() => counts()} />
            </View>
          </View>

          {/* 2 — anatomy: icon NAME slot, divider, form, disabled confirm */}
          <Caption>Anatomy (icon, divider, form, disabled confirm)</Caption>
          <Button
            testID="dx-anatomy-open"
            label="Open anatomy dialog"
            onPress={() => {
              name.set("");
              anatomyOpen.set(true);
              log("anatomy-open");
            }}
          />

          {/* Colors resolver probes — md.comp.dialog's color rows (see the
              header's evidence boundary). */}
          <Caption>Dialog colors</Caption>
          <ProbeRow />
        </View>
      </Scroll>

      <Text testID="ev" style={{ fontSize: 14, lineHeight: 20, color: "#000000" }}>
        {events().length ? events().join("|"): "no events"}
      </Text>

      {/* The basic dialog, root-hosted as a SIBLING of the Scroll: the
          overlay positions itself against the app root; the later sibling
          stacks over the Scroll while open. The card lifts off the center
          (marginBottom 384 — library.tsx fx-dialog) so the scrim press at
          the overlay's middle lands on the scrim. */}
      <Dialog
        open={open()}
        onDismiss={() => {
          open.set(false);
          log("dismiss");
        }}
        headline="Reset settings?"
        style={{ marginBottom: 384 }}
        confirm={{
          label: "Reset",
          onPress: () => {
            bump("confirm");
            open.set(false);
            log("confirm");
          },
        }}
        dismiss={{
          label: "Cancel",
          onPress: () => {
            bump("dismiss-action");
            open.set(false);
            log("dismiss-action");
          },
        }}
        testID="mx"
      >
        This will reset all settings to their defaults. This cannot be undone.
      </Dialog>

      {/* The anatomy dialog: an icon NAME (rendered at the 24dp token size
          in the secondary token color), the divider above the actions, a
          TextField in the form slot and a DISABLED confirming action (the
          hub's "disable confirming actions until a choice is made"; the
          dismissive action stays enabled). */}
      <Dialog
        open={anatomyOpen()}
        onDismiss={() => {
          anatomyOpen.set(false);
          log("anatomy-dismiss");
        }}
        icon="warning"
        headline="Delete project?"
        divider
        form={
          <TextField
            variant="outlined"
            label="Project name"
            value={name()}
            onChange={(next) => name.set(next)}
            testID="ax-field"
          />
        }
        confirm={{
          label: "Delete",
          disabled: true,
          onPress: () => {
            bump("anatomy-confirm");
            anatomyOpen.set(false);
            log("anatomy-confirm");
          },
        }}
        dismiss={{
          label: "Cancel",
          onPress: () => {
            anatomyOpen.set(false);
            log("anatomy-dismiss-action");
          },
        }}
        testID="ax"
      >
        Deleting removes all of the project's files.
      </Dialog>
    </View>
  );
}

mount(DialogDemoApp);
