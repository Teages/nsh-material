/**
 * Test fixture for tests/components/side-sheet/side-sheet.test.tsx — standard (inline, open-gated)
 * and modal (scrim overlay) side sheets, their always-present close
 * affordance, leading icon, bottom actions (enabled + disabled), a width
 * override, and probe Texts bound to the side-sheet token nodes with the
 * component token
 * tree (the docks and scrim are Views, unreadable by spanStyle). Lives in
 * playground/.
 *
 * ROOT-HOSTED MODAL (playground/fixtures/bottom-sheet.tsx precedent): the
 * modal sheet mounts as a SIBLING of the Scroll under the app root; the
 * trigger and standard dock live in the Scroll.
 */

import { Scroll, Text, View, mount, signal } from "nsh";
import type { JSX } from "nsh";

import {
  Button,
  useCompTokens,
  SideSheet,
  type AnimatedColor,
  type SideSheetIcon,
  type SideSheetVariant,
  SIDE_SHEET_TOKENS,
} from "../../src";
import type { SideSheetTokenContract } from "../../src";

function Caption(props: { children: string }) {
  return <Text style={{ fontSize: 14, lineHeight: 20, color: "#000000" }}>{props.children}</Text>;
}

/** Probe Texts bound to the color resolver (light-scheme pins; the real
 * docks/scrim are Views). The standard row's scrim slot is null → a fully
 * transparent probe. */
function ProbeRow(props: { id: string; variant: SideSheetVariant }) {
  const tokens = useCompTokens<SideSheetTokenContract>("side-sheet", SIDE_SHEET_TOKENS);
  const probe = (slot: string, color: () => AnimatedColor | null): JSX.Element => (
    <View testID={`p-${props.id}-${slot}`}>
      <Text style={{ fontSize: 14, lineHeight: 20, color: color() ?? "#00000000" }}>
        {`p-${props.id}-${slot}`}
      </Text>
    </View>
  );
  return (
    <View style={{ flexDirection: "column", rowGap: 4 }}>
      {probe("container", () => props.variant === "modal" ? tokens.container.modal() : tokens.container.standard())}
      {probe("headline", () => tokens.headline())}
      {probe("icon", () => tokens.icon())}
      {probe("action", () => tokens.action())}
      {probe("scrim", () => props.variant === "modal" ? tokens.container.scrim() : null)}
    </View>
  );
}

function SideSheetDemoApp() {
  const standardOpen = signal(true);
  const modalOpen = signal(false);
  // Runtime leadingIcon toggle on ONE mounted SideSheet (never remounted):
  // undefined → "settings" → undefined. The header onLayout caption makes
  // the reactive 24/16 start-padding shift observable headlessly.
  const runtimeIcon = signal<SideSheetIcon | undefined>(undefined);
  const runtimeHeader = signal("header:unmeasured");
  const counts = signal<Record<string, number>>({});
  const events = signal<string[]>([]);
  const bump = (id: string) => counts.update((c) => ({ ...c, [id]: (c[id] ?? 0) + 1 }));
  const log = (msg: string) => events.update((e) => [...e, msg]);

  return (
    <View style={{ flex: 1, backgroundColor: "#ffffff" }}>
      <Scroll style={{ flex: 1 }}>
        <View style={{ flexDirection: "column", rowGap: 20, padding: 16 }}>
          {/* Headless screen engine: keep the first controls below the
              scroll origin (bottom-sheet/fab-menu precedent). */}
          <View style={{ height: 200 }} />

          <Caption>Standard side sheet (inline dock, open-gated)</Caption>
          <View style={{ flexDirection: "row", columnGap: 12, alignItems: "center" }}>
            <Button
              testID="ss-std-toggle"
              label="Toggle standard"
              onPress={() => standardOpen.update((v) => !v)}
            />
            <Text testID="ss-std-open" style={{ fontSize: 14, lineHeight: 20, color: "#000000" }}>
              {standardOpen() ? "standard-open" : "standard-closed"}
            </Text>
          </View>
          <View style={{ flexDirection: "row", height: 360, columnGap: 12 }}>
            <View
              style={{
                flex: 1,
                padding: 12,
                backgroundColor: "#f7f2fa",
                flexDirection: "column",
                rowGap: 8,
              }}
            >
              <Text style={{ fontSize: 14, lineHeight: 20, color: "#000000" }}>
                Primary content pane
              </Text>
              <Text testID="ss-std-echo" style={{ fontSize: 14, lineHeight: 20, color: "#000000" }}>
                {`Apply pressed ${counts()["std-apply"] ?? 0}`}
              </Text>
            </View>
            <SideSheet
              variant="standard"
              open={standardOpen()}
              onDismiss={() => standardOpen.set(false)}
              headline="Filters"
              leadingIcon="settings"
              actions={[
                {
                  label: "Apply",
                  onPress: () => {
                    bump("std-apply");
                    log("std-apply");
                  },
                },
                {
                  label: "Reset",
                  onPress: () => {
                    bump("std-reset");
                    log("std-reset");
                  },
                },
                {
                  label: "Unavailable",
                  disabled: true,
                  onPress: () => bump("std-disabled"),
                },
              ]}
              width={300}
              testID="ss-std"
            >
              <View style={{ flexDirection: "column", rowGap: 8 }}>
                <Text testID="ss-std-body" style={{ fontSize: 14, lineHeight: 20, color: "#000000" }}>
                  Standard sheet body
                </Text>
                <Text style={{ fontSize: 14, lineHeight: 20, color: "#000000" }}>
                  Secondary content stays beside the primary pane.
                </Text>
              </View>
            </SideSheet>
          </View>

          <Caption>Runtime leadingIcon toggle (same mounted sheet)</Caption>
          <View style={{ flexDirection: "row", columnGap: 12, alignItems: "center" }}>
            <Button
              testID="ss-rt-add"
              label="Add icon"
              onPress={() => runtimeIcon.set("settings")}
            />
            <Button
              testID="ss-rt-remove"
              label="Remove icon"
              onPress={() => runtimeIcon.set(undefined)}
            />
            <Text testID="ss-rt-header" style={{ fontSize: 14, lineHeight: 20, color: "#000000" }}>
              {runtimeHeader()}
            </Text>
          </View>
          <View style={{ flexDirection: "row", height: 220, columnGap: 12 }}>
            <View style={{ flex: 1, padding: 12, backgroundColor: "#f7f2fa" }}>
              <Text style={{ fontSize: 14, lineHeight: 20, color: "#000000" }}>
                The sheet below stays mounted while its leadingIcon prop changes.
              </Text>
            </View>
            <SideSheet
              variant="standard"
              open
              headline="Runtime header"
              leadingIcon={runtimeIcon()}
              onHeaderLayout={(frame) =>
                runtimeHeader.set(`header:${frame.origin.x}x${frame.size.width}`)
              }
              testID="ss-rt"
            >
              <Text testID="ss-rt-body" style={{ fontSize: 14, lineHeight: 20, color: "#000000" }}>
                Runtime sheet body
              </Text>
            </SideSheet>
          </View>

          <Caption>Modal side sheet (scrim overlay, root-hosted)</Caption>
          <View style={{ flexDirection: "row", columnGap: 12, alignItems: "center" }}>
            <Button
              testID="ss-modal-open"
              label="Open modal"
              onPress={() => {
                modalOpen.set(true);
                log("open");
              }}
            />
            <Text testID="ss-modal-echo" style={{ fontSize: 14, lineHeight: 20, color: "#000000" }}>
              {`Save pressed ${counts()["modal-save"] ?? 0}`}
            </Text>
            <Text testID="ss-events" style={{ fontSize: 14, lineHeight: 20, color: "#000000" }}>
              {events().join("|")}
            </Text>
          </View>

          <Caption>Resolver probes</Caption>
          <View style={{ flexDirection: "row", columnGap: 24 }}>
            <ProbeRow id="std" variant="standard" />
            <ProbeRow id="modal" variant="modal" />
          </View>
        </View>
      </Scroll>

      {/* Root-hosted modal (the trigger lives in the Scroll above). */}
      <SideSheet
        variant="modal"
        open={modalOpen()}
        onDismiss={() => {
          modalOpen.set(false);
          log("dismiss");
        }}
        headline="Photo details"
        leadingIcon="image"
        actions={[
          {
            label: "Save",
            onPress: () => {
              bump("modal-save");
              log("save");
            },
          },
          {
            label: "Cancel",
            onPress: () => {
              modalOpen.set(false);
              log("cancel");
            },
          },
        ]}
        testID="ss-modal"
      >
        <View style={{ flexDirection: "column", rowGap: 8 }}>
          <Text testID="ss-modal-body" style={{ fontSize: 14, lineHeight: 20, color: "#000000" }}>
            Modal sheet body
          </Text>
          <Text style={{ fontSize: 14, lineHeight: 20, color: "#000000" }}>
            The sheet must be dismissed before the content behind can be used.
          </Text>
        </View>
      </SideSheet>
    </View>
  );
}

mount(SideSheetDemoApp);
