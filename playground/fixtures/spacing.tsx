/**
 * Fixture for `tests/foundation/spacing.test.tsx` — the REAL spacing-token pipeline, in
 * both carriers of the same data, each measured through `onLayout` (the
 * only headless observable of a view's geometry: the engine exposes no
 * frame read, see src/CONVENTIONS.md engine ruling 3).
 *
 * - CLASS form: `w-(--md-space-400)` / `p-(--md-space-100)` name the theme
 *   tokens directly (Tailwind 4's `(--name)` shorthand), so the engine
 *   resolves them with no JS; a measured width proves the token reached the
 *   engine's layout (`/theme.json` `cssVars.theme` → the class).
 * - HELPER form: `spacing("md-space-600")` in a style, plus a toggle that
 *   switches the token AFTER mount, so a caption that follows the switch
 *   proves the read is reactive (component bodies run once per mount; a
 *   body-level capture would freeze the frame at space200).
 *
 * Every caption reads `<id> <points>` so each is a unique text selector.
 * Light and dark resolve the same numbers: the tokens are in the shared
 * `cssVars.theme` section, which no appearance overrides.
 */

import { mount, Scroll, signal, Text, View } from "nsh";

import { Button, spacing, SPACING_TOKENS, type SpacingToken } from "../../src";

/** The toggle cycles between two tokens with clearly different sizes. */
const PICK: SpacingToken[] = ["md-space-200", "md-space-700"];

function SpacingFixtureApp() {
  // Each measurement is its own signal: onLayout writes, the caption reads.
  const classBar400 = signal(0);
  const classBar200 = signal(0);
  const padded = signal(0);
  const plain = signal(0);
  const helperBar = signal(0);
  const picked = signal(0);
  const toggledBar = signal(0);

  return (
    <Scroll style={{ flex: 1 }} contentClass="flex-col gap-3 p-4">
      {/* CLASS form: the token as a utility value in both axes. */}
      <View
        testID="sp-bar-400"
        class="h-(--md-space-50) w-(--md-space-400) bg-md-primary"
        onLayout={(bounds) => classBar400.set(Math.round(bounds.size.width))}
      />
      <Text testID="sp-bar-400-caption">{`sp-bar-400 ${classBar400()}`}</Text>

      {/* Negative control for the measurement above: another token, another
          width — an assertion that cannot tell them apart proves nothing. */}
      <View
        testID="sp-bar-200"
        class="h-(--md-space-50) w-(--md-space-200) bg-md-primary"
        onLayout={(bounds) => classBar200.set(Math.round(bounds.size.width))}
      />
      <Text testID="sp-bar-200-caption">{`sp-bar-200 ${classBar200()}`}</Text>

      {/* CLASS form as PADDING around identical content: the measured
          difference is 2 x space100 = the token. */}
      <View class="flex-row items-start">
        <View
          testID="sp-pad-100"
          class="p-(--md-space-100)"
          onLayout={(bounds) => padded.set(Math.round(bounds.size.width))}
        >
          <Text class="text-md-label-md">x</Text>
        </View>
        <View
          testID="sp-pad-0"
          onLayout={(bounds) => plain.set(Math.round(bounds.size.width))}
        >
          <Text class="text-md-label-md">x</Text>
        </View>
      </View>
      <Text testID="sp-pad-diff-caption">{`sp-pad-diff ${padded() - plain()}`}</Text>

      {/* HELPER form: spacing() in a style object (no class involved). */}
      <View
        testID="sp-style-600"
        class="bg-md-primary"
        style={{ height: spacing("md-space-50"), width: spacing("md-space-600") }}
        onLayout={(bounds) => helperBar.set(Math.round(bounds.size.width))}
      />
      <Text testID="sp-style-600-caption">{`sp-style-600 ${helperBar()}`}</Text>

      {/* HELPER form, switched after mount: a frozen (body-level) read would
          leave the caption at space200 forever. */}
      <View
        testID="sp-toggle-bar"
        class="bg-md-primary"
        style={{ height: spacing("md-space-50"), width: spacing(PICK[picked()]) }}
        onLayout={(bounds) => toggledBar.set(Math.round(bounds.size.width))}
      />
      <Text testID="sp-toggle-caption">{`sp-toggle ${toggledBar()}`}</Text>
      <Button
        label="toggle token"
        testID="sp-toggle"
        onPress={() => picked.update((index) => (index + 1) % PICK.length)}
      />

      {/* The helper's plain numbers (no layout involved), one caption per
          official token: the whole scale through the mounted pipeline. */}
      <Text testID="sp-helper-caption">{`sp-helper ${spacing("md-space-200")}`}</Text>
      <Each of={SPACING_TOKENS} key={(row) => row.name}>
        {(row) => (
          <Text testID={`sp-value-${row().name}`}>
            {`sp-helper-${row().name} ${spacing(row().name)}`}
          </Text>
        )}
      </Each>
    </Scroll>
  );
}

mount(SpacingFixtureApp);
