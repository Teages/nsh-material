/**
 * Selection showcase page: Checkbox, Radio/RadioGroup, Switch and Slider —
 * rebuilt on the token-stack selection components (R2/R5) with the stable
 * demo testID contract from docs/rebuild-waves.md:
 *
 *   demo-checkbox-basic / -checked / -mixed (tri-state select-all parent,
 *     children demo-selectall-mail/-contacts/-calendar) / -error / -disabled
 *   demo-radio-group (+ rows -a/-b/-c from the component)
 *   demo-switch-off / -on / -icons / -disabled
 *   demo-slider + demo-slider-caption, demo-slider-range +
 *     demo-slider-range-caption
 *
 * Every control is driven by real signal state; state captions ride
 * View-wrapped Texts so the CDP probe can read them by data-testid (Text
 * testIDs register no DOM hook on the web target). The trailing "Settings
 * list" section keeps its pre-rebuild List/ListItem integration.
 */

import { computed, signal, token } from "nsh";
import type { JSX } from "nsh";
import { Scroll, Text, View } from "nsh";
import { Checkbox } from "../../md3/checkbox";
import { RadioGroup } from "../../md3/radio";
import { Switch } from "../../md3/switch";
import { Slider } from "../../md3/slider";
import { Divider } from "../../md3/divider";
import { List, ListItem } from "../../md3/list";
import { Icon } from "../../md3/icon";
import { DemoSection, Row } from "../ui";

const RADIO_OPTIONS = [
  { id: "a", label: "Alpha" },
  { id: "b", label: "Beta" },
  { id: "c", label: "Gamma" },
];

/** "checked" / "unchecked" caption word for a boolean signal read. */
function stateWord(checked: boolean): string {
  return checked ? "checked" : "unchecked";
}

/** A state caption bound to a stable testID (the probe reads it via
 * data-testid; a bare Text testID registers no span hook on web). */
function Caption(props: { testID: string; children?: JSX.Element }) {
  return (
    <View testID={props.testID}>
      <Text class="text-md-body-sm text-md-on-surface-variant">{props.children}</Text>
    </View>
  );
}

export function SelectionPage() {
  // Checkboxes: basic starts unchecked, the second starts checked, the
  // error set is its own toggleable control.
  const sync = signal(false);
  const autoplay = signal(true);
  const terms = signal(false);

  // Select-all demo: the parent's checked is derived from three children —
  // all → true, none → false, else "mixed"; pressing a mixed parent
  // resolves to true and selects every child.
  const mail = signal(true);
  const contacts = signal(false);
  const calendar = signal(false);
  const allState = computed<boolean | "mixed">(() =>
    mail() && contacts() && calendar() ? true : mail() || contacts() || calendar() ? "mixed" : false,
  );
  const allCount = computed(() => (mail() ? 1 : 0) + (contacts() ? 1 : 0) + (calendar() ? 1 : 0));
  const allWord = computed(() =>
    allState() === true ? "on" : allState() === "mixed" ? "mixed" : "off",
  );

  // Radio group: starts on Beta so selection is provably data-driven.
  const speed = signal("b");

  // Switches: off, on, the icons variant (starts on, showing the check),
  // and a disabled one.
  const airplane = signal(false);
  const notifications = signal(true);
  const darkTheme = signal(true);
  const guestMode = signal(false);

  // Sliders: single (steps of 5, labeled), a range with both slots, and
  // an untouched third instance the probe drives as its VERY FIRST
  // gesture (the R5a first-interaction path — no warm-up allowed there).
  const volume = signal(50);
  const range = signal<[number, number]>([25, 75]);
  const fresh = signal(20);

  // Settings list integration (legacy pre-rebuild section, kept as-is).
  const wifi = signal(true);
  const dnd = signal(true);
  const autoUpdate = signal(false);

  return (
    <Scroll class="flex-1">
      <View class="flex-col gap-8 p-4 pb-8">
        <DemoSection
          title="Checkbox"
          description="Controlled 18dp boxes on a 40dp state-layer circle — tap a box to toggle it."
        >
          <View class="flex-col gap-2">
            <View class="flex-row items-center justify-between gap-3">
              <Row>
                <Checkbox
                  checked={sync()}
                  onChange={(next) => sync.set(next)}
                  accessibilityLabel="Sync"
                  testID="demo-checkbox-basic"
                />
                <Text class="text-md-body-lg text-md-on-surface">Sync</Text>
              </Row>
              <Caption testID="demo-checkbox-basic-caption">{stateWord(sync())}</Caption>
            </View>
            <View class="flex-row items-center justify-between gap-3">
              <Row>
                <Checkbox
                  checked={autoplay()}
                  onChange={(next) => autoplay.set(next)}
                  accessibilityLabel="Autoplay"
                  testID="demo-checkbox-checked"
                />
                <Text class="text-md-body-lg text-md-on-surface">Autoplay</Text>
              </Row>
              <Caption testID="demo-checkbox-checked-caption">{stateWord(autoplay())}</Caption>
            </View>
            <View class="flex-row items-center justify-between gap-3">
              <Row>
                <Checkbox
                  checked={terms()}
                  onChange={(next) => terms.set(next)}
                  error
                  accessibilityLabel="Terms"
                  testID="demo-checkbox-error"
                />
                <Text class="text-md-body-lg text-md-on-surface">Terms (error)</Text>
              </Row>
              <Caption testID="demo-checkbox-error-caption">{stateWord(terms())}</Caption>
            </View>
            <View class="flex-row items-center justify-between gap-3">
              <Row>
                <Checkbox
                  checked={false}
                  disabled
                  accessibilityLabel="Managed by policy"
                  testID="demo-checkbox-disabled"
                />
                <Text class="text-md-body-lg text-md-on-surface">Managed</Text>
              </Row>
              <Caption testID="demo-checkbox-disabled-caption">unchecked</Caption>
            </View>
          </View>
        </DemoSection>

        <DemoSection
          title="Select all"
          description="Tri-state parent derived from its children — all → on, none → off, some → mixed (dash). Pressing a mixed parent selects all."
        >
          <View class="flex-col gap-2">
            <Row>
              <Checkbox
                checked={allState()}
                onChange={(next) => {
                  mail.set(next);
                  contacts.set(next);
                  calendar.set(next);
                }}
                accessibilityLabel="Select all"
                testID="demo-checkbox-mixed"
              />
              <Text class="text-md-body-lg text-md-on-surface">Select all</Text>
            </Row>
            <Row>
              <Checkbox
                checked={mail()}
                onChange={(next) => mail.set(next)}
                accessibilityLabel="Mail"
                testID="demo-selectall-mail"
              />
              <Text class="text-md-body-lg text-md-on-surface">Mail</Text>
            </Row>
            <Row>
              <Checkbox
                checked={contacts()}
                onChange={(next) => contacts.set(next)}
                accessibilityLabel="Contacts"
                testID="demo-selectall-contacts"
              />
              <Text class="text-md-body-lg text-md-on-surface">Contacts</Text>
            </Row>
            <Row>
              <Checkbox
                checked={calendar()}
                onChange={(next) => calendar.set(next)}
                accessibilityLabel="Calendar"
                testID="demo-selectall-calendar"
              />
              <Text class="text-md-body-lg text-md-on-surface">Calendar</Text>
            </Row>
          </View>
          <Caption testID="demo-checkbox-mixed-caption">
            {allWord()} · {allCount()} of 3
          </Caption>
        </DemoSection>

        <DemoSection
          title="Radio group"
          description="One selection at a time — the whole row is the press target, and a selected row stays selected."
        >
          <RadioGroup
            options={RADIO_OPTIONS}
            value={speed()}
            onChange={(id) => speed.set(id)}
            testID="demo-radio-group"
          />
          <Caption testID="demo-radio-caption">
            Current: {RADIO_OPTIONS.find((o) => o.id === speed())?.label ?? "none"}
          </Caption>
        </DemoSection>

        <DemoSection
          title="Switch"
          description="Off, on, the expressive form with icons inside the handles, and the disabled set."
        >
          <View class="flex-col gap-3">
            <View class="flex-row items-center justify-between gap-3">
              <Text class="text-md-body-lg text-md-on-surface">Airplane mode</Text>
              <Switch
                checked={airplane()}
                onChange={(next) => airplane.set(next)}
                accessibilityLabel="Airplane mode"
                testID="demo-switch-off"
              />
            </View>
            <View class="flex-row items-center justify-between gap-3">
              <Text class="text-md-body-lg text-md-on-surface">Notifications</Text>
              <Switch
                checked={notifications()}
                onChange={(next) => notifications.set(next)}
                accessibilityLabel="Notifications"
                testID="demo-switch-on"
              />
            </View>
            <View class="flex-row items-center justify-between gap-3">
              <Text class="text-md-body-lg text-md-on-surface">Dark theme</Text>
              <Switch
                checked={darkTheme()}
                icons
                onChange={(next) => darkTheme.set(next)}
                accessibilityLabel="Dark theme"
                testID="demo-switch-icons"
              />
            </View>
            <View class="flex-row items-center justify-between gap-3">
              <Text class="text-md-body-lg text-md-on-surface">Guest mode</Text>
              <Switch
                checked={guestMode()}
                disabled
                onChange={(next) => guestMode.set(next)}
                accessibilityLabel="Guest mode"
                testID="demo-switch-disabled"
              />
            </View>
          </View>
          <Caption testID="demo-switch-caption">{`Airplane ${airplane() ? "on" : "off"} · Notifications ${notifications() ? "on" : "off"} · Dark theme ${darkTheme() ? "on" : "off"} · Guest ${guestMode() ? "on" : "off"}`}</Caption>
        </DemoSection>

        <DemoSection
          title="Slider"
          description="An expressive thick track with a handle bar — drag it, or tap anywhere on the track. Steps of 5; the value indicator rides a drag."
        >
          <Text class="text-md-body-md text-md-on-surface">Volume</Text>
          <Slider
            value={volume()}
            min={0}
            max={100}
            step={5}
            labeled
            onChange={(next) => volume.set(next)}
            accessibilityLabel="Volume"
            testID="demo-slider"
          />
          <Caption testID="demo-slider-caption">Value: {volume()}</Caption>

          <Text class="text-md-body-md text-md-on-surface">Price range</Text>
          <Slider
            value={range()[0]}
            value2={range()[1]}
            min={0}
            max={100}
            step={5}
            onChangeRange={(next) => range.set(next)}
            accessibilityLabel="Price range"
            testID="demo-slider-range"
          />
          <Caption testID="demo-slider-range-caption">
            Range: {range()[0]} · {range()[1]}
          </Caption>

          <Text class="text-md-body-md text-md-on-surface">Sensitivity</Text>
          <Slider
            value={fresh()}
            min={0}
            max={100}
            step={5}
            onChange={(next) => fresh.set(next)}
            accessibilityLabel="Sensitivity"
            testID="demo-slider-fresh"
          />
          <Caption testID="demo-slider-fresh-caption">Fresh: {fresh()}</Caption>
        </DemoSection>

        <DemoSection
          title="Settings list"
          description="Selection controls integrated into ListItem trailing slots, with dividers between rows."
        >
          <List class="overflow-hidden rounded-md-lg border border-md-outline-variant">
            <ListItem
              headline="Wi-Fi"
              supporting="Connected to Pantheon-5G"
              leading={<Icon name="home" size={24} color={token("md-on-surface-variant")} />}
              trailing={
                <Switch
                  checked={wifi()}
                  onChange={(next) => wifi.set(next)}
                  accessibilityLabel="Wi-Fi"
                  testID="demo-settings-switch-1"
                />
              }
            />
            <Divider inset="start" />
            <ListItem
              headline="Do not disturb"
              supporting="Silences calls and alerts"
              leading={<Icon name="bell" size={24} color={token("md-on-surface-variant")} />}
              trailing={
                <Switch
                  checked={dnd()}
                  onChange={(next) => dnd.set(next)}
                  accessibilityLabel="Do not disturb"
                  testID="demo-settings-switch-2"
                />
              }
            />
            <Divider inset="start" />
            <ListItem
              headline="Auto-update apps"
              supporting="Download updates in the background"
              leading={<Icon name="download" size={24} color={token("md-on-surface-variant")} />}
              trailing={
                <Checkbox
                  checked={autoUpdate()}
                  onChange={(next) => autoUpdate.set(next)}
                  accessibilityLabel="Auto-update apps"
                  testID="demo-settings-checkbox-1"
                />
              }
            />
          </List>
          <Caption testID="demo-settings-caption">
            Wi-Fi {wifi() ? "on" : "off"} · Do not disturb {dnd() ? "on" : "off"} · Auto-update{" "}
            {autoUpdate() ? "checked" : "unchecked"}
          </Caption>
        </DemoSection>
      </View>
    </Scroll>
  );
}
