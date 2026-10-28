/**
 * Showcase page "Inputs": TextField (outlined / filled / error) driven by
 * signals, a SearchBar that live-filters a small list of planets, the
 * DatePicker (docked) + DatePickerDialog (draft + confirm) demos, the
 * SearchView (expanded full-screen surface, previewed in a clipped box)
 * demo, the DateRangePicker (start→end state machine) demo, and the time
 * demos: TimeInput (24h + 12h) and the TimePickerDialog (input-mode draft
 * + confirm; no clock dial).
 */

import { Scroll, Text, View, signal, token } from "nsh";
import type { JSX } from "nsh";
import { TextField } from "../../md3/text-field";
import { SearchBar } from "../../md3/search-bar";
import { SearchView } from "../../md3/search-view";
import { DatePicker, DatePickerDialog, formatLongISO, todayISO } from "../../md3/date-picker";
import { DateRangePicker } from "../../md3/date-range-picker";
import { TimeInput, TimePickerDialog, format12h } from "../../md3/time-picker";
import { List, ListItem } from "../../md3/list";
import { Button } from "../../md3/button";
import { Icon } from "../../md3/icon";
import { DemoSection } from "../ui";

/** A state caption bound to a stable testID (the CDP probe reads it via
 * data-testid; a bare Text testID registers no DOM hook on web — the
 * selection.tsx convention). */
function Caption(props: { testID: string; children?: JSX.Element }) {
  return (
    <View testID={props.testID}>
      <Text class="text-md-body-sm text-md-on-surface-variant">{props.children}</Text>
    </View>
  );
}

const PLANETS = [
  { id: "mercury", name: "Mercury", note: "Closest to the Sun", icon: "star", color: "md-on-surface-variant" },
  { id: "venus", name: "Venus", note: "Hottest atmosphere", icon: "star", color: "md-primary" },
  { id: "earth", name: "Earth", note: "Home of nsh", icon: "star", color: "md-tertiary" },
  { id: "mars", name: "Mars", note: "The red planet", icon: "star", color: "md-error" },
] as const;

export function InputsPage() {
  const name = signal("");
  const email = signal("");
  const password = signal("");
  const query = signal("");
  // Visual-verification demos (R7): a prefix/suffix field with its own
  // state, and a dedicated SearchBar instance for the probe (the planets
  // bar above stays driven by `query`).
  const price = signal("");
  const barQuery = signal("");
  const barFocused = signal(false);
  const picked = signal("Tap a planet");
  const date = signal<string | undefined>(undefined);
  const dialogOpen = signal(false);
  const dialogDate = signal<string | undefined>(undefined);
  const range = signal<{ start?: string; end?: string }>({});
  const rangeDisabled = signal(false);

  // Time demos: strict local "HH:MM" strings, undefined = no selection.
  const time = signal<string | undefined>(undefined);
  const time12 = signal<string | undefined>(undefined);
  const tpOpen = signal(false);
  const tpTime = signal<string | undefined>(undefined);

  // Search view demo: full-screen surface, so it renders inside the
  // section's relative overflow-hidden preview box (the overlays.tsx
  // convention — its absolute positioning resolves against the box).
  const svOpen = signal(false);
  const svQuery = signal("");
  const svSubmitted = signal("");
  const svPicked = signal("Tap a result");
  const svFocused = signal(false);

  const dateCaption = () => (date() === undefined ? "No date selected" : `${date()} · ${formatLongISO(date()!)}`);
  const dialogCaption = () =>
    dialogDate() === undefined ? "No date committed" : `${dialogDate()} · ${formatLongISO(dialogDate()!)}`;
  const rangeCaption = () => {
    const fmt = (iso: string | undefined) =>
      iso === undefined ? "—" : `${iso} · ${formatLongISO(iso)}`;
    return `${fmt(range().start)} → ${fmt(range().end)}`;
  };
  const timeCaption = (prefix: string, t: string | undefined) =>
    t === undefined ? prefix : `${t} · ${format12h(t) ?? t}`;

  const emailReady = () => email().includes("@");
  const passwordShort = () => password().length < 8;
  const matches = () => {
    const q = query().trim().toLowerCase();
    return PLANETS.filter((p) => p.name.toLowerCase().includes(q));
  };
  const searchStatus = () => {
    const m = matches();
    return m.length === 0
      ? `No planets match “${query()}”`
      : `${m.length} of ${PLANETS.length} planets · ${picked()}`;
  };
  const svMatches = () => {
    const q = svQuery().trim().toLowerCase();
    return PLANETS.filter((p) => p.name.toLowerCase().includes(q));
  };
  const searchViewStatus = () => {
    const m = svMatches();
    return `${svOpen() ? "Open" : "Closed"} · Query: ${svQuery() || "—"} · ${m.length} of ${
      PLANETS.length
    } planets · Submitted: ${svSubmitted() || "none"} · ${svPicked()}`;
  };

  return (
    <Scroll class="flex-1">
      <View class="flex-col gap-8 p-4 pb-8">
        <DemoSection
          title="Text fields"
          description="Outlined and filled inputs with floating labels, leading/trailing icons, and error + supporting text."
        >
          <View class="gap-4 self-stretch">
            <TextField
              variant="outlined"
              label="Name"
              accessibilityLabel="Name"
              value={name()}
              onChange={(next) => name.set(next)}
              supportingText="What should we call you?"
              testID="demo-textfield-outlined"
            />
            <TextField
              variant="filled"
              label="Email"
              accessibilityLabel="Email"
              value={email()}
              onChange={(next) => email.set(next)}
              leadingIcon={
                <Icon name="mail" size={24} color={token("md-on-surface-variant")} />
              }
              trailingIcon={
                <Icon
                  name={emailReady() ? "check-circle" : "mail"}
                  size={24}
                  color={emailReady() ? token("md-primary") : token("md-on-surface-variant")}
                />
              }
              supportingText={emailReady() ? "Looks like a valid address" : "Include an @ sign"}
              testID="demo-textfield-filled"
            />
            <TextField
              variant="outlined"
              label="Password"
              accessibilityLabel="Password"
              testID="demo-textfield-error"
              value={password()}
              onChange={(next) => password.set(next)}
              error={passwordShort()}
              leadingIcon={
                <Icon
                  name="lock"
                  size={24}
                  color={passwordShort() ? token("md-error") : token("md-on-surface-variant")}
                />
              }
              supportingText={passwordShort() ? "Password is too short" : "Good to go"}
            />
            <TextField
              variant="outlined"
              label="Rent"
              accessibilityLabel="Rent"
              value={price()}
              onChange={(next) => price.set(next)}
              prefix="$"
              suffix=" USD"
              supportingText="Prefix and suffix ride the input-text color rows"
              testID="demo-textfield-prefix"
            />
            <TextField
              variant="filled"
              label="Employee ID"
              accessibilityLabel="Employee ID"
              value="MD3-4242"
              disabled
              supportingText="Filled disabled: container @4%, content @38%"
              testID="demo-textfield-disabled"
            />
            <TextField
              variant="outlined"
              label="Region"
              accessibilityLabel="Region"
              value="EU-West"
              disabled
              supportingText="Outlined disabled: outline @12%, content @38%"
              testID="demo-textfield-disabled-outlined"
            />
            <Text class="text-md-body-sm text-md-on-surface-variant" numberOfLines={1}>
              Name: {name() || "—"} · Email: {email() || "—"} · Password: {password().length} characters
            </Text>
            <Caption testID="demo-textfield-value">{`Typed: ${name() || "—"}`}</Caption>
            <Caption testID="demo-textfield-error-caption">
              {`Password: ${password().length} characters`}
            </Caption>
          </View>
        </DemoSection>

        <DemoSection
          title="Search"
          description="A search bar that live-filters the planet list as you type."
        >
          <View class="gap-4 self-stretch">
            <SearchBar
              value={query()}
              onChange={(next) => query.set(next)}
              placeholder="Search planets"
              testID="demo-search"
            />
            <List class="overflow-hidden rounded-md-md border border-md-outline-variant">
              <Each of={matches()} key={(p) => p.id}>
                {(p) => (
                  <ListItem
                    headline={p().name}
                    supporting={p().note}
                    leading={
                      <View class="h-10 w-10 items-center justify-center">
                        <Icon name={p().icon} size={24} color={token(p().color)} />
                      </View>
                    }
                    trailing={<Text class="text-md-body-lg text-md-on-surface-variant">›</Text>}
                    onPress={() => picked.set(p().name)}
                    testID={`demo-search-item-${p().id}`}
                  />
                )}
              </Each>
            </List>
            <Text class="text-md-body-sm text-md-on-surface-variant">{searchStatus()}</Text>
            <View class="gap-2 self-stretch">
              <SearchBar
                value={barQuery()}
                onChange={(next) => barQuery.set(next)}
                onFocusChange={(focused) => barFocused.set(focused)}
                placeholder="Type to raise the clear affordance"
                accessibilityLabel="Search bar demo"
                testID="demo-searchbar"
              />
              <Caption testID="demo-searchbar-caption">{`query: ${barQuery()}`}</Caption>
              <Caption testID="demo-searchbar-focus">{`focus: ${barFocused() ? "yes" : "no"}`}</Caption>
            </View>
          </View>
        </DemoSection>

        <DemoSection
          title="Date picker"
          description="A docked month grid — dates are local ISO strings (YYYY-MM-DD); tap a day, page months with the chevrons."
        >
          <View class="flex-col gap-4 self-stretch">
            <View class="items-center self-stretch rounded-md-md border border-md-outline-variant py-4">
              <DatePicker
                value={date()}
                onChange={(iso) => date.set(iso)}
                min="2024-01-01"
                max="2030-12-31"
                testID="demo-datepicker"
              />
            </View>
            <Text class="text-md-body-sm text-md-on-surface-variant" testID="demo-datepicker-value">
              {dateCaption()}
            </Text>
          </View>
        </DemoSection>

        <DemoSection
          title="Date picker dialog"
          description="A modal picker with draft semantics — pick days freely, then confirm to commit the selection."
        >
          <View class="relative h-[480px] self-stretch overflow-hidden rounded-md-md border border-md-outline-variant">
            <View class="flex-1 items-center justify-center gap-3 px-4">
              <Text class="text-md-body-md text-md-on-surface-variant">{dialogCaption()}</Text>
              <Button
                variant="tonal"
                label="Pick a date"
                onPress={() => dialogOpen.set(true)}
                testID="demo-datepicker-dialog-open"
              />
            </View>
            <DatePickerDialog
              open={dialogOpen()}
              onDismiss={() => dialogOpen.set(false)}
              value={dialogDate()}
              onChange={(iso) => dialogDate.set(iso)}
              headline="Select date"
              confirm={{
                label: "OK",
                onPress: () => dialogOpen.set(false),
              }}
              testID="demo-datepicker-dialog"
            />
          </View>
        </DemoSection>

        <DemoSection
          title="Search view"
          description="The expanded full-screen search surface over the same planets — type to filter live, submit with the return key, close via the back arrow or Escape."
        >
          <View class="relative h-96 self-stretch overflow-hidden rounded-md-md border border-md-outline-variant">
            <View class="flex-1 items-center justify-center gap-3 px-4">
              <Text class="text-md-body-md text-md-on-surface-variant" testID="demo-searchview-status">
                {searchViewStatus()}
              </Text>
              <Caption testID="demo-searchview-caption">{`query: ${svQuery()}`}</Caption>
              <Caption testID="demo-searchview-focus">{`focus: ${svFocused() ? "yes" : "no"}`}</Caption>
              <Button
                variant="tonal"
                label="Open search"
                onPress={() => svOpen.set(true)}
                testID="demo-searchview-open"
              />
            </View>
            <SearchView
              open={svOpen()}
              onOpenChange={(o) => svOpen.set(o)}
              query={svQuery()}
              onChange={(next) => svQuery.set(next)}
              onFocusChange={(focused) => svFocused.set(focused)}
              placeholder="Search planets"
              onSubmit={(q) => svSubmitted.set(q)}
              results={
                <View class="flex-col">
                  <If when={svMatches().length === 0}>
                    <Text class="p-4 text-md-body-md text-md-on-surface-variant">
                      No planets match “{svQuery()}”
                    </Text>
                  </If>
                  <List>
                    <Each of={svMatches()} key={(p) => p.id}>
                      {(p) => (
                        <ListItem
                          headline={p().name}
                          supporting={p().note}
                          leading={
                            <View class="h-10 w-10 items-center justify-center">
                              <Icon name={p().icon} size={24} color={token(p().color)} />
                            </View>
                          }
                          onPress={() => svPicked.set(p().name)}
                          testID={`demo-searchview-item-${p().id}`}
                        />
                      )}
                    </Each>
                  </List>
                </View>
              }
              testID="demo-searchview"
            />
          </View>
        </DemoSection>

        <DemoSection
          title="Date range picker"
          description="Tap a start day, then an end — an earlier press restarts, the same day clears. Disabled dates can't be endpoints, but a range may span them."
        >
          <View class="flex-col gap-4 self-stretch">
            <View class="items-center self-stretch rounded-md-md border border-md-outline-variant py-4">
              <DateRangePicker
                start={range().start}
                end={range().end}
                onChange={(next) => range.set(next)}
                disabledDates={rangeDisabled() ? [todayISO()] : []}
                testID="demo-daterange"
              />
            </View>
            <Button
              variant="outlined"
              label={rangeDisabled() ? "Today disabled — tap to allow" : "Disable today"}
              onPress={() => rangeDisabled.update((v) => !v)}
              testID="demo-daterange-disable-today"
            />
            <Text class="text-md-body-sm text-md-on-surface-variant" testID="demo-daterange-value">
              {rangeCaption()}
            </Text>
          </View>
        </DemoSection>

        <DemoSection
          title="Time input"
          description="The official input-mode time field on strict local HH:MM strings — type digits, out-of-range input shows an error, blur clamps + zero-pads; the steppers move by minuteStep. No clock dial."
        >
          <View class="flex-col gap-4 self-stretch">
            <View class="flex-col gap-2 self-stretch rounded-md-md border border-md-outline-variant p-4">
              <TimeInput
                value={time()}
                onChange={(t) => time.set(t)}
                minuteStep={5}
                supportingText="24-hour clock · steppers move 5 minutes"
                testID="demo-timeinput"
              />
              <Text class="text-md-body-sm text-md-on-surface-variant" testID="demo-timeinput-value">
                {timeCaption("No time selected", time())}
              </Text>
            </View>
            <View class="flex-col gap-2 self-stretch rounded-md-md border border-md-outline-variant p-4">
              <TimeInput
                value={time12()}
                onChange={(t) => time12.set(t)}
                variant={12}
                label="Alarm"
                testID="demo-timeinput-12h"
              />
              <Text class="text-md-body-sm text-md-on-surface-variant" testID="demo-timeinput-12h-value">
                {timeCaption("No alarm set", time12())}
              </Text>
            </View>
          </View>
        </DemoSection>

        <DemoSection
          title="Time picker dialog"
          description="A modal input-mode picker with draft semantics — type or tap a quick pick, then confirm to commit. Input-mode only: the clock dial is not implemented."
        >
          <View class="relative h-[440px] self-stretch overflow-hidden rounded-md-md border border-md-outline-variant">
            <View class="flex-1 items-center justify-center gap-3 px-4">
              <Text class="text-md-body-md text-md-on-surface-variant">
                {timeCaption("No time committed", tpTime())}
              </Text>
              <Button
                variant="tonal"
                label="Pick a time"
                onPress={() => tpOpen.set(true)}
                testID="demo-timepicker-open"
              />
            </View>
            <TimePickerDialog
              open={tpOpen()}
              onDismiss={() => tpOpen.set(false)}
              value={tpTime()}
              onChange={(t) => tpTime.set(t)}
              headline="Select time"
              confirm={{
                label: "OK",
                onPress: () => tpOpen.set(false),
              }}
              testID="demo-timepicker"
            />
          </View>
        </DemoSection>
      </View>
    </Scroll>
  );
}
