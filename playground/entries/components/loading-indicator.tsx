/**
 * Loading indicator — catalog entry (`docs/catalog-rebuild.md` §6
 * "Communication"). The component is the indeterminate Expressive
 * shape-morph (plain + contained); determinate loading indicators are not
 * part of its API — see `progress-indicators` for determinate progress —
 * so those two examples stay honest example-level placeholders.
 *
 * Demos ported from `src/showcase/pages/containers.tsx` (the Loading
 * indicator section).
 */

import { signal, Text, View } from "nsh";

import { Button, ContainedLoadingIndicator, LoadingIndicator } from "../../../src";
import type { Entry } from "../../model";

function IndeterminateDemo() {
  const shown = signal(true);
  return (
    <View class="flex-col items-start gap-3">
      <View class="h-20 w-full flex-row items-center justify-center gap-4">
        <If when={shown()}>
          <View class="flex-row items-center gap-4">
            <LoadingIndicator testID="demo-loading-plain" />
            <LoadingIndicator size={32} testID="demo-loading-plain-small" />
          </View>
        </If>
        <If when={!shown()}>
          <Text class="text-md-body-md text-md-on-surface-variant">Indicator hidden</Text>
        </If>
      </View>
      <Button
        variant="outlined"
        label={shown() ? "Hide indicator" : "Show indicator"}
        onPress={() => shown.update((v) => !v)}
        testID="demo-loading-toggle"
      />
    </View>
  );
}

function ContainedDemo() {
  const shown = signal(true);
  return (
    <View class="flex-col items-start gap-3">
      <View class="h-20 w-full flex-row items-center justify-center gap-4">
        <If when={shown()}>
          <View class="flex-row items-center gap-4">
            <ContainedLoadingIndicator testID="demo-loading-contained" />
            <ContainedLoadingIndicator size={32} testID="demo-loading-contained-small" />
          </View>
        </If>
      </View>
      <Button
        variant="outlined"
        label={shown() ? "Hide indicator" : "Show indicator"}
        onPress={() => shown.update((v) => !v)}
        testID="demo-loading-contained-toggle"
      />
    </View>
  );
}

export const entry: Entry = {
  id: "loading-indicator",
  section: "components",
  group: "Communication",
  title: "Loading indicator",
  description: "Loading indicators show the progress of a short wait.",
  spec: "components/loading-indicator",
  examples: [
    { id: "indeterminate", title: "Indeterminate", source: "catalog", Demo: IndeterminateDemo },
    { id: "contained", title: "Contained", source: "catalog", Demo: ContainedDemo },
    { id: "determinate", title: "Determinate", source: "catalog" },
    { id: "determinate-contained", title: "Determinate contained", source: "catalog" },
  ],
};
