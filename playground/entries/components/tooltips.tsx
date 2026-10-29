/**
 * Tooltips — catalog entry (`docs/catalog-rebuild.md` §6 "Communication").
 *
 * Plain and rich tooltips exist; the plain tooltip has no caret and no
 * manual (controlled) invocation API, and the rich tooltip has no caret —
 * those examples stay honest placeholders. Rich manual invocation maps to
 * `trigger="controlled"`. Ported from `src/showcase/pages/overlays.tsx`.
 */

import { signal, Text, token, View } from "nsh";

import { Button, Icon, IconButton, RichTooltip, Tooltip } from "../../../src";
import type { Entry } from "../../model";

function PlainDemo() {
  const likes = signal(0);
  return (
    <View class="flex-row flex-wrap items-center gap-4 pt-12">
      <Tooltip label="Loved it" testID="demo-tooltip">
        <IconButton
          variant="standard"
          icon={<Icon name="favorite" size={24} color={token("md-primary")} />}
          onPress={() => likes.update((n) => n + 1)}
          testID="demo-tooltip-like"
        />
      </Tooltip>
      <Text class="text-md-body-md text-md-on-surface-variant" testID="demo-tooltip-count">
        {`${likes()} loves`}
      </Text>
    </View>
  );
}

function RichDemo() {
  const undos = signal(0);
  return (
    <View class="flex-row flex-wrap items-center gap-4 pt-24">
      <RichTooltip
        headline="Photo archived"
        text="Moved to your archive. Changed your mind?"
        action={{ label: "Undo", onPress: () => undos.update((n) => n + 1) }}
        testID="demo-richtooltip"
      >
        {/* A NON-pressable trigger: the wrapper owns the long press. */}
        <View class="h-12 w-12 items-center justify-center" testID="demo-richtooltip-trigger">
          <Icon name="image" size={24} color={token("md-on-surface-variant")} />
        </View>
      </RichTooltip>
      <Text class="text-md-body-md text-md-on-surface-variant" testID="demo-richtooltip-count">
        {`Undone ${undos()} times`}
      </Text>
    </View>
  );
}

function RichManualInvocationDemo() {
  const open = signal(false);
  return (
    <View class="flex-col items-start gap-3 pt-24">
      <View class="flex-row flex-wrap items-center gap-3">
        <RichTooltip
          trigger="controlled"
          open={open()}
          onDismiss={() => open.set(false)}
          headline="Photo archived"
          text="Opened from the button, not by a long press."
          action={{ label: "Undo", onPress: () => open.set(false) }}
          testID="demo-richtooltip-manual"
        >
          <View class="h-12 w-12 items-center justify-center" testID="demo-richtooltip-manual-trigger">
            <Icon name="image" size={24} color={token("md-on-surface-variant")} />
          </View>
        </RichTooltip>
        <Button
          variant="tonal"
          label={open() ? "Hide tooltip" : "Show tooltip"}
          onPress={() => open.update((v) => !v)}
          testID="demo-richtooltip-manual-toggle"
        />
      </View>
      <Text class="text-md-body-md text-md-on-surface-variant">
        {open() ? "Tooltip is open" : "Tooltip is closed"}
      </Text>
    </View>
  );
}

export const entry: Entry = {
  id: "tooltips",
  section: "components",
  group: "Communication",
  title: "Tooltips",
  description: "Tooltips display brief labels or messages about other elements.",
  spec: "components/tooltips",
  examples: [
    { id: "plain", title: "Plain", source: "catalog", Demo: PlainDemo },
    { id: "plain-manual-invocation", title: "Plain manual invocation", source: "catalog" },
    { id: "plain-caret-above", title: "Plain with caret above", source: "spec" },
    { id: "plain-caret-below", title: "Plain with caret below", source: "spec" },
    { id: "plain-caret-start", title: "Plain with caret start", source: "spec" },
    { id: "plain-caret-end", title: "Plain with caret end", source: "spec" },
    { id: "rich", title: "Rich", source: "catalog", Demo: RichDemo },
    { id: "rich-manual-invocation", title: "Rich manual invocation", source: "catalog", Demo: RichManualInvocationDemo },
    { id: "rich-with-caret", title: "Rich with caret", source: "spec" },
  ],
};
