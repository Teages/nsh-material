/**
 * Progress indicators — catalog entry (`docs/catalog-rebuild.md` §6
 * "Communication").
 *
 * One demo per family (linear, linear wavy, circular, circular wavy), each
 * showing BOTH the determinate and indeterminate form the description
 * names, as §6/B.12 require. Ported from
 * `src/showcase/pages/containers.tsx` (the Progress section).
 */

import { signal, Text, View } from "nsh";

import {
  Button,
  CircularProgress,
  CircularWavyProgress,
  LinearProgress,
  WavyLinearProgress,
} from "../../../src";
import type { Entry } from "../../model";

function LinearDemo() {
  const value = signal(0.4);
  return (
    <View class="flex-col items-start gap-4">
      <View class="w-full flex-col gap-4">
        <View class="w-full flex-col gap-2">
          <Text class="text-md-label-md text-md-on-surface-variant">
            {`Determinate · ${Math.round(value() * 100)}%`}
          </Text>
          <LinearProgress value={value()} testID="demo-progress-linear-determinate" />
        </View>
        <View class="w-full flex-col gap-2">
          <Text class="text-md-label-md text-md-on-surface-variant">Indeterminate</Text>
          <LinearProgress testID="demo-progress-linear-indeterminate" />
        </View>
      </View>
      <Button
        variant="outlined"
        label="Advance"
        onPress={() => value.update((v) => (v >= 0.95 ? 0.1 : Math.round((v + 0.2) * 100) / 100))}
        testID="demo-progress-advance"
      />
    </View>
  );
}

function LinearWavyDemo() {
  return (
    <View class="w-full flex-col gap-4">
      <View class="w-full flex-col gap-2">
        <Text class="text-md-label-md text-md-on-surface-variant">Determinate · 60%</Text>
        <WavyLinearProgress value={0.6} testID="demo-wavy-linear-determinate" />
      </View>
      <View class="w-full flex-col gap-2">
        <Text class="text-md-label-md text-md-on-surface-variant">Indeterminate</Text>
        <WavyLinearProgress testID="demo-wavy-linear-indeterminate" />
      </View>
    </View>
  );
}

function CircularDemo() {
  return (
    <View class="flex-row flex-wrap items-end gap-8">
      <View class="items-center gap-2">
        <CircularProgress value={0.7} size={48} testID="demo-progress-circular-determinate" />
        <Text class="text-md-label-md text-md-on-surface-variant">Determinate · 70%</Text>
      </View>
      <View class="items-center gap-2">
        <CircularProgress size={48} testID="demo-progress-circular-indeterminate" />
        <Text class="text-md-label-md text-md-on-surface-variant">Indeterminate</Text>
      </View>
    </View>
  );
}

function CircularWavyDemo() {
  return (
    <View class="flex-row flex-wrap items-end gap-8">
      <View class="items-center gap-2">
        <CircularWavyProgress
          indeterminate={false}
          value={0.6}
          testID="demo-wavy-circular-determinate"
        />
        <Text class="text-md-label-md text-md-on-surface-variant">Determinate · 60%</Text>
      </View>
      <View class="items-center gap-2">
        <CircularWavyProgress testID="demo-wavy-circular-indeterminate" />
        <Text class="text-md-label-md text-md-on-surface-variant">Indeterminate</Text>
      </View>
    </View>
  );
}

export const entry: Entry = {
  id: "progress-indicators",
  section: "components",
  group: "Communication",
  title: "Progress indicators",
  description: "Progress indicators show the status of a process in real time.",
  spec: "components/progress-indicators",
  examples: [
    { id: "linear", title: "Linear", description: "Determinate and indeterminate.", source: "catalog", Demo: LinearDemo },
    { id: "linear-wavy", title: "Linear wavy", description: "Determinate and indeterminate.", source: "catalog", Demo: LinearWavyDemo },
    { id: "circular", title: "Circular", description: "Determinate and indeterminate.", source: "catalog", Demo: CircularDemo },
    { id: "circular-wavy", title: "Circular wavy", description: "Determinate and indeterminate.", source: "catalog", Demo: CircularWavyDemo },
  ],
};
