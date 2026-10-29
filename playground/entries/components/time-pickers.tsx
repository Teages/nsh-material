/**
 * Time pickers — catalog entry (`docs/catalog-rebuild.md` §6 "Selection").
 *
 * Ported from `showcase/pages/inputs.tsx`. The library implements the
 * input-mode time field (`TimeInput`, 24h and 12h) and the input-mode modal
 * dialog (`TimePickerDialog`); the clock dial and every vibrant/uncontained
 * style are not implemented, so those rows stay placeholders.
 */

import type { JSX } from "nsh";
import { signal, Text, View } from "nsh";

import { Button, TimeInput, TimePickerDialog } from "../../../src";
import type { Entry } from "../../model";

function Caption(props: { testID?: string; children?: JSX.Element }) {
  return (
    <View testID={props.testID}>
      <Text class="text-md-body-sm text-md-on-surface-variant">{props.children}</Text>
    </View>
  );
}

function TimeInputDemo() {
  const time = signal<string | undefined>("09:30");
  const time12 = signal<string | undefined>(undefined);
  const open = signal(false);
  const committed = signal<string | undefined>(undefined);
  return (
    <View class="flex-col gap-4 self-stretch">
      <View class="flex-col gap-2 self-stretch rounded-md-md border border-md-outline-variant p-4">
        <TimeInput
          value={time()}
          onChange={(next) => time.set(next)}
          minuteStep={5}
          supportingText="24-hour clock · steppers move 5 minutes"
          testID="demo-timeinput"
        />
        <Caption testID="demo-timeinput-value">Time: {time() ?? "none"}</Caption>
      </View>
      <View class="flex-col gap-2 self-stretch rounded-md-md border border-md-outline-variant p-4">
        <TimeInput
          value={time12()}
          onChange={(next) => time12.set(next)}
          variant={12}
          label="Alarm"
          testID="demo-timeinput-12h"
        />
        <Caption testID="demo-timeinput-12h-value">Alarm: {time12() ?? "none"}</Caption>
      </View>
      <View class="relative h-[440px] self-stretch overflow-hidden rounded-md-md border border-md-outline-variant">
        <View class="flex-1 items-center justify-center gap-3 px-4">
          <Text class="text-md-body-md text-md-on-surface-variant">
            Committed: {committed() ?? "none"}
          </Text>
          <Button
            variant="tonal"
            label="Pick a time"
            onPress={() => open.set(true)}
            testID="demo-timepicker-open"
          />
        </View>
        <TimePickerDialog
          open={open()}
          onDismiss={() => open.set(false)}
          value={committed()}
          onChange={(next) => committed.set(next)}
          headline="Select time"
          confirm={{ label: "OK", onPress: () => open.set(false) }}
          testID="demo-timepicker"
        />
      </View>
      <Caption testID="demo-timepicker-value">Committed: {committed() ?? "none"}</Caption>
    </View>
  );
}

export const entry: Entry = {
  id: "time-pickers",
  section: "components",
  group: "Selection",
  title: "Time pickers",
  description: "Time pickers let people select and set a time of day.",
  spec: "components/time-pickers",
  examples: [
    {
      id: "dial",
      title: "Dial",
      description: "The dial face, where the hour and minute are picked by hand.",
      source: "spec",
    },
    { id: "input", title: "Input", source: "catalog", Demo: TimeInputDemo },
    {
      id: "switchable",
      title: "Switchable",
      description: "One picker that toggles between the dial and the input.",
      source: "catalog",
    },
    {
      id: "vibrant",
      title: "Vibrant",
      description: "The vibrant color style applied to the dial.",
      source: "spec",
    },
    {
      id: "vibrant-input",
      title: "Vibrant input",
      description: "The vibrant color style applied to the input.",
      source: "spec",
    },
    {
      id: "vibrant-switchable",
      title: "Vibrant switchable",
      description: "The vibrant color style, switching between dial and input.",
      source: "spec",
    },
    {
      id: "vibrant-scroll",
      title: "Vibrant scroll",
      description: "The vibrant color style on a scrolling field.",
      source: "spec",
    },
    {
      id: "uncontained",
      title: "Uncontained",
      description: "A picker without its container fill or surface.",
      source: "spec",
    },
  ],
};
