/**
 * The two "Not implemented" treatments (§4.3).
 *
 * - `PagePlaceholder` — the whole entry is missing: a
 *   surface-container-highest card with an icon, under the detail header.
 *   The example checklist still renders below it, one example-level
 *   placeholder each.
 * - `ExamplePlaceholder` — one example is missing: a dashed outline-variant
 *   panel with the same minimum height as a demo panel, so the page keeps
 *   its rhythm.
 *
 * Both carry the fixed test ids of B.6 (`not-implemented-page`,
 * `not-implemented-<entry>-<example>`, built by the detail page); the
 * wording is fixed too — this is the only place that spells "Not
 * implemented" for a placeholder.
 */

import { Text, token, View } from "nsh";

import { Icon } from "../../src/md3/icon";

export function PagePlaceholder() {
  return (
    <View
      class="w-full flex-col gap-2 rounded-md-md bg-md-surface-container-highest p-4"
      testID="not-implemented-page"
    >
      <View class="flex-row items-center gap-2">
        <Icon name="info" size={20} color={token("md-on-surface-variant")} />
        <Text class="text-md-title-md text-md-on-surface">Not implemented</Text>
      </View>
      <Text class="text-md-body-sm text-md-on-surface-variant">
        This component is part of Material 3 but not yet in this library.
      </Text>
    </View>
  );
}

export function ExamplePlaceholder(props: { testID: string }) {
  return (
    <View
      class="w-full flex-col items-center justify-center rounded-md-md border border-md-outline-variant"
      style={{ borderStyle: "dashed", minHeight: 160 }}
      testID={props.testID}
    >
      <Text class="text-md-body-md text-md-on-surface-variant">Not implemented</Text>
    </View>
  );
}
