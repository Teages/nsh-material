/**
 * Theme-scope fixture for the typescale → consumer chain
 * (`tests/foundation/material-theme.test.tsx`).
 *
 * A Button's label typography is `md.sys.type.<role>` (a component-token
 * REFERENCE), and `md.sys.type` is derived from `md.sys.typescale.<role>.<col>`
 * in the reading scope. The three cases pin that:
 * - base: the design data (labelLarge = 14);
 * - typescale: a `sys.typescale.labelLarge.size` assignment reaches the
 *   rendered label (19) through `md.sys.type`;
 * - direct: a direct `sys.type.labelLarge.fontSize` assignment beats the
 *   typescale-derived row (21) while its sibling typescale columns still merge.
 *
 * Kept small on purpose: one mount has a bounded node budget in the headless
 * engine (see ./material-theme-overrides.tsx).
 */

import { mount, Text, View } from "nsh";

import { Button, MaterialThemeProvider, useMaterialTheme } from "../../src";

function TypeProbe() {
  const md = useMaterialTheme();
  return (
    <Text testID="ts-probe">
      {`probe ${md.sys.type.labelLarge().fontSize}/${md.sys.typescale.labelLarge.size()}`}
    </Text>
  );
}

function App() {
  return (
    <View class="flex-col gap-2">
      <Button testID="ts-base" size="sm" label="base" />
      <MaterialThemeProvider
        overrides={{ sys: { typescale: { labelLarge: { size: 19, weight: 700 } } } }}
      >
        <Button testID="ts-ov" size="sm" label="override" />
        <TypeProbe />
      </MaterialThemeProvider>
      <MaterialThemeProvider
        overrides={{
          sys: {
            typescale: { labelLarge: { size: 19 } },
            type: { labelLarge: { fontSize: 21 } },
          },
        }}
      >
        <Button testID="ts-direct" size="sm" label="direct" />
      </MaterialThemeProvider>
    </View>
  );
}

mount(App);
