/**
 * Color-scheme provider fixture for `src/color.test.tsx`.
 *
 * Mounts real library Buttons/Text under nested `ColorSchemeScope`s plus
 * an unscoped baseline region, and echoes every scheme's live source into
 * captions. Two signals drive the outer scope and a "null scheme" toggle,
 * so the tests can prove provider reactivity, nesting and restoration
 * without any test-only branches in the library.
 */

import { computed, mount, signal, Text, View } from "nsh";

import { Button, ColorSchemeScope, createColorScheme } from "../../src/index";
import { role } from "../../src/theme";

/** The inner scope's fixed scheme source (independent of the outer one). */
const INNER_SOURCE = "#ff0000";
const OUTER_SOURCE = "#6750a4";
const NEXT_SOURCE = "#00ff00";

function App() {
  const source = signal(OUTER_SOURCE);
  const outer = computed(() => createColorScheme(source()));
  const inner = computed(() => createColorScheme(INNER_SOURCE));
  // `null` restores the baseline tokens for the subtree.
  const nullScheme = signal(false);

  return (
    <View class="flex-col gap-2">
      <Text testID="fx-outside" style={{ color: role("primary") }}>
        outside
      </Text>
      <Button testID="fx-baseline-button" label="baseline" />

      <ColorSchemeScope scheme={outer()}>
        <Button testID="fx-scoped-button" label="scoped" />
        <Text testID="fx-scoped-text" style={{ color: role("primary") }}>
          scoped
        </Text>
        <Text testID="fx-scoped-source">{`Source ${outer().source}`}</Text>
        <Text testID="fx-scoped-light-primary">{outer().light.primary}</Text>
        <Text testID="fx-scoped-dark-primary">{outer().dark.primary}</Text>

        <Button
          testID="fx-set-source"
          label={`set ${NEXT_SOURCE}`}
          onPress={() => source.set(NEXT_SOURCE)}
        />

        <ColorSchemeScope scheme={inner()}>
          <Button testID="fx-inner-button" label="inner" />
          <Text testID="fx-inner-text" style={{ color: role("primary") }}>
            inner
          </Text>
          <Text testID="fx-inner-source">{`Inner ${inner().source}`}</Text>
        </ColorSchemeScope>

        <ColorSchemeScope scheme={nullScheme() ? null : inner()}>
          <Button testID="fx-nullable-button" label="nullable" />
        </ColorSchemeScope>
        <Text testID="fx-nullable-state">
          {nullScheme() ? "nullable: baseline" : "nullable: inner"}
        </Text>
        <Button
          testID="fx-toggle-null"
          label="toggle null"
          onPress={() => nullScheme.update((v) => !v)}
        />
      </ColorSchemeScope>

      <Button testID="fx-baseline-after-button" label="baseline after" />
    </View>
  );
}

mount(App);
