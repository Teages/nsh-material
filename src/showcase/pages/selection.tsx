/**
 * Selection showcase page: Checkbox, Radio/RadioGroup, Switch and Slider —
 * every control driven by real signal state, plus a settings-style List
 * showing Switch/Checkbox integrated into ListItem trailing slots.
 */

import { computed, signal, token } from "nsh";
import { Scroll, Text, View } from "nsh";
import { Checkbox } from "../../md3/checkbox";
import { RadioGroup } from "../../md3/radio";
import { Switch } from "../../md3/switch";
import { Slider } from "../../md3/slider";
import { Divider } from "../../md3/divider";
import { List, ListItem } from "../../md3/list";
import { Icon } from "../../md3/icon";
import { DemoSection, Row } from "../ui";

const PLAN_OPTIONS = [
  { id: "planetary", label: "Planetary" },
  { id: "pluto", label: "Pluto" },
  { id: "stars", label: "Stars" },
];

/** "checked" / "unchecked" caption word for a boolean signal read. */
function stateWord(checked: boolean): string {
  return checked ? "checked" : "unchecked";
}

export function SelectionPage() {
  // Checkboxes: the first starts checked.
  const c1 = signal(true);
  const c2 = signal(false);
  const c3 = signal(false);

  // Select-all demo: the parent's checked is derived from three children —
  // all → true, none → false, else "mixed"; pressing a mixed parent
  // resolves to true and selects every child.
  const g1 = signal(true);
  const g2 = signal(false);
  const g3 = signal(false);
  const allState = computed<boolean | "mixed">(() =>
    g1() && g2() && g3() ? true : g1() || g2() || g3() ? "mixed" : false,
  );
  const allCount = computed(() => (g1() ? 1 : 0) + (g2() ? 1 : 0) + (g3() ? 1 : 0));
  const allWord = computed(() =>
    allState() === true ? "on" : allState() === "mixed" ? "mixed" : "off",
  );

  // Radio group.
  const plan = signal("planetary");

  // Switches: off, on, and one with an in-thumb check icon.
  const s1 = signal(false);
  const s2 = signal(true);
  const s3 = signal(false);

  // Slider, stepping by 5.
  const volume = signal(50);

  // Settings list integration.
  const wifi = signal(true);
  const dnd = signal(true);
  const autoUpdate = signal(false);

  return (
    <Scroll class="flex-1">
      <View class="flex-col gap-8 p-4 pb-8">
        <DemoSection
          title="Checkbox"
          description="Controlled 18pt boxes with a springy pop — tap a box to toggle it."
        >
          <Row>
            <View class="flex-row items-center gap-2">
              <Checkbox
                checked={c1()}
                onChange={(next) => c1.set(next)}
                accessibilityLabel="Sync"
                testID="demo-checkbox-1"
              />
              <Text class="text-md-body-lg text-md-on-surface">Sync</Text>
            </View>
            <View class="flex-row items-center gap-2">
              <Checkbox
                checked={c2()}
                onChange={(next) => c2.set(next)}
                accessibilityLabel="Wi-Fi only"
                testID="demo-checkbox-2"
              />
              <Text class="text-md-body-lg text-md-on-surface">Wi-Fi only</Text>
            </View>
            <View class="flex-row items-center gap-2">
              <Checkbox
                checked={c3()}
                onChange={(next) => c3.set(next)}
                accessibilityLabel="Auto-play"
                testID="demo-checkbox-3"
              />
              <Text class="text-md-body-lg text-md-on-surface">Auto-play</Text>
            </View>
          </Row>
          <Text class="text-md-body-sm text-md-on-surface-variant">
            States: Sync {stateWord(c1())} · Wi-Fi only {stateWord(c2())} · Auto-play {stateWord(c3())}
          </Text>
        </DemoSection>

        <DemoSection
          title="Select all"
          description="Tri-state parent derived from its children — all → on, none → off, some → mixed (dash). Pressing a mixed parent selects all."
        >
          <View class="flex-col gap-3">
            <View class="flex-row items-center gap-2">
              <Checkbox
                checked={allState()}
                onChange={(next) => {
                  g1.set(next);
                  g2.set(next);
                  g3.set(next);
                }}
                accessibilityLabel="Select all"
                testID="demo-selectall-parent"
              />
              <Text class="text-md-body-lg text-md-on-surface">Select all</Text>
            </View>
            <View class="flex-row items-center gap-2">
              <Checkbox checked={g1()} onChange={(next) => g1.set(next)} accessibilityLabel="Mail" testID="demo-selectall-mail" />
              <Text class="text-md-body-lg text-md-on-surface">Mail</Text>
            </View>
            <View class="flex-row items-center gap-2">
              <Checkbox checked={g2()} onChange={(next) => g2.set(next)} accessibilityLabel="Contacts" testID="demo-selectall-contacts" />
              <Text class="text-md-body-lg text-md-on-surface">Contacts</Text>
            </View>
            <View class="flex-row items-center gap-2">
              <Checkbox checked={g3()} onChange={(next) => g3.set(next)} accessibilityLabel="Calendar" testID="demo-selectall-calendar" />
              <Text class="text-md-body-lg text-md-on-surface">Calendar</Text>
            </View>
          </View>
          <Text class="text-md-body-sm text-md-on-surface-variant">
            Parent: {allWord()} · Selected: {allCount()}/3
          </Text>
        </DemoSection>

        <DemoSection
          title="Radio group"
          description="One selection at a time — the radio row itself is the press target."
        >
          <RadioGroup
            options={PLAN_OPTIONS}
            value={plan()}
            onChange={(id) => plan.set(id)}
            testID="demo-radio"
          />
          <Text class="text-md-body-sm text-md-on-surface-variant">
            Current: {PLAN_OPTIONS.find((o) => o.id === plan())?.label ?? "none"}
          </Text>
        </DemoSection>

        <DemoSection
          title="Switch"
          description="Off, on, and the expressive form with a check icon inside the on-thumb."
        >
          <View class="flex-col gap-3">
            <View class="flex-row items-center justify-between">
              <Text class="text-md-body-lg text-md-on-surface">Airplane mode</Text>
              <Switch
                checked={s1()}
                onChange={(next) => s1.set(next)}
                accessibilityLabel="Airplane mode"
                testID="demo-switch-1"
              />
            </View>
            <View class="flex-row items-center justify-between">
              <Text class="text-md-body-lg text-md-on-surface">Bluetooth</Text>
              <Switch
                checked={s2()}
                onChange={(next) => s2.set(next)}
                accessibilityLabel="Bluetooth"
                testID="demo-switch-2"
              />
            </View>
            <View class="flex-row items-center justify-between">
              <Text class="text-md-body-lg text-md-on-surface">Dark theme</Text>
              <Switch
                checked={s3()}
                icons
                onChange={(next) => s3.set(next)}
                accessibilityLabel="Dark theme"
                testID="demo-switch-3"
              />
            </View>
          </View>
          <Text class="text-md-body-sm text-md-on-surface-variant">
            States: Airplane {s1() ? "on" : "off"} · Bluetooth {s2() ? "on" : "off"} · Dark theme {s3() ? "on" : "off"}
          </Text>
        </DemoSection>

        <DemoSection
          title="Slider"
          description="An expressive thick track with a handle bar — drag it, or tap anywhere on the track. Steps of 5."
        >
          <Slider
            value={volume()}
            min={0}
            max={100}
            step={5}
            onChange={(next) => volume.set(next)}
            accessibilityLabel="Volume"
            testID="demo-slider"
          />
          <Text class="text-md-body-sm text-md-on-surface-variant">Value: {volume()}</Text>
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
          <Text class="text-md-body-sm text-md-on-surface-variant">
            Wi-Fi {wifi() ? "on" : "off"} · Do not disturb {dnd() ? "on" : "off"} · Auto-update {autoUpdate() ? "checked" : "unchecked"}
          </Text>
        </DemoSection>
      </View>
    </Scroll>
  );
}
