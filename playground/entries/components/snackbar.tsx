/**
 * Snackbar — catalog entry (`docs/catalog-rebuild.md` §6 "Communication").
 *
 * Each demo mounts its own trigger and its own snackbar host inside a
 * relative, clipped stage (the `src/showcase/pages/overlays.tsx`
 * convention: the pill positions itself absolutely against the stage).
 * The "Custom" example has no API (the rebuilt Snackbar owns its anatomy;
 * no content slot) and stays an honest placeholder.
 */

import type { JSX } from "nsh";
import { signal, Text, View } from "nsh";

import { Button, Snackbar } from "../../../src";
import type { Entry } from "../../model";

function Stage(props: { children?: JSX.Element }) {
  return (
    <View class="relative h-64 w-full overflow-hidden rounded-md-md border border-md-outline-variant">
      <View class="flex-1 flex-col items-center justify-center gap-3 px-4">{props.children}</View>
    </View>
  );
}

function SimpleDemo() {
  const open = signal(false);
  return (
    <Stage>
      <Text class="text-md-body-md text-md-on-surface-variant">A brief confirmation</Text>
      <Button
        variant="tonal"
        label="Show snackbar"
        onPress={() => open.set(true)}
        testID="demo-snackbar-simple-open"
      />
      <Snackbar
        open={open()}
        message="Draft saved"
        duration={4000}
        onDismiss={() => open.set(false)}
        testID="demo-snackbar-simple"
      />
    </Stage>
  );
}

function WithActionDemo() {
  const open = signal(false);
  const undos = signal(0);
  return (
    <Stage>
      <Text class="text-md-body-md text-md-on-surface-variant">{`Undone ${undos()} times`}</Text>
      <Button
        variant="tonal"
        label="Show snackbar"
        onPress={() => open.set(true)}
        testID="demo-snackbar-action-open"
      />
      <Snackbar
        open={open()}
        message="Photo archived"
        actionLabel="Undo"
        duration={4000}
        onAction={() => {
          undos.update((n) => n + 1);
          open.set(false);
        }}
        onDismiss={() => open.set(false)}
        testID="demo-snackbar-action"
      />
    </Stage>
  );
}

function IndefiniteDemo() {
  const open = signal(false);
  return (
    <Stage>
      <Text class="text-md-body-md text-md-on-surface-variant">
        Stays until it is dismissed — no timer runs
      </Text>
      <View class="flex-row flex-wrap items-center justify-center gap-3">
        <Button
          variant="tonal"
          label="Show snackbar"
          onPress={() => open.set(true)}
          testID="demo-snackbar-indefinite-open"
        />
        <Button
          variant="outlined"
          label="Dismiss"
          onPress={() => open.set(false)}
          testID="demo-snackbar-indefinite-close"
        />
      </View>
      <Snackbar
        open={open()}
        message="Uploading…"
        duration="indefinite"
        onDismiss={() => open.set(false)}
        testID="demo-snackbar-indefinite"
      />
    </Stage>
  );
}

function MultiLineDemo() {
  const open = signal(false);
  return (
    <Stage>
      <Text class="text-md-body-md text-md-on-surface-variant">A message that wraps</Text>
      <Button
        variant="tonal"
        label="Show snackbar"
        onPress={() => open.set(true)}
        testID="demo-snackbar-multiline-open"
      />
      <Snackbar
        open={open()}
        message="Five files were moved to the archive. You can restore them from the archive for thirty days."
        duration={6000}
        onDismiss={() => open.set(false)}
        testID="demo-snackbar-multiline"
      />
    </Stage>
  );
}

function WithDismissActionDemo() {
  const open = signal(false);
  return (
    <Stage>
      <Text class="text-md-body-md text-md-on-surface-variant">A trailing close affordance</Text>
      <Button
        variant="tonal"
        label="Show snackbar"
        onPress={() => open.set(true)}
        testID="demo-snackbar-dismiss-open"
      />
      <Snackbar
        open={open()}
        message="Message archived"
        duration="indefinite"
        withDismissAction
        onDismiss={() => open.set(false)}
        testID="demo-snackbar-dismiss"
      />
    </Stage>
  );
}

export const entry: Entry = {
  id: "snackbar",
  section: "components",
  group: "Communication",
  title: "Snackbar",
  description: "Snackbars show short updates about app processes at the bottom of the screen.",
  spec: "components/snackbar",
  examples: [
    { id: "simple", title: "Simple", source: "catalog", Demo: SimpleDemo },
    { id: "with-action", title: "With action", source: "catalog", Demo: WithActionDemo },
    { id: "indefinite", title: "Indefinite", source: "catalog", Demo: IndefiniteDemo },
    { id: "multi-line", title: "Multi-line", source: "catalog", Demo: MultiLineDemo },
    { id: "with-dismiss-action", title: "With dismiss action", source: "catalog", Demo: WithDismissActionDemo },
    { id: "custom", title: "Custom", source: "catalog" },
  ],
};
