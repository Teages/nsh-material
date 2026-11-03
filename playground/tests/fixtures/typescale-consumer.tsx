/**
 * Theme-scope fixture for the typescale → consumer chain
 * (`tests/foundation/material-theme.test.tsx`).
 *
 * A Button's label typography is the `typeStyleFrom(md, role)` aggregate over
 * the canonical `md.sys.typescale.<role>.<col>` nodes in the reading scope.
 * The two cases pin that:
 * - base: the design data (labelLarge = 14);
 * - typescale: a `sys.typescale.labelLarge` assignment reaches the rendered
 *   label (19, weight 700) through `typeStyleFrom`.
 *
 * Kept small on purpose: one mount has a bounded node budget in the headless
 * engine (see ./material-theme-overrides.tsx).
 */

import { Button, extendSys, MaterialThemeProvider, typeStyleFrom, useMaterialTheme, useMaterialThemeSource } from '@teages/native-shell-material'

import { mount, Text, View } from 'nsh'
import { BaselineTheme } from '../../src/baseline-theme'

function TypeProbe() {
  const md = useMaterialTheme()
  return (
    <Text testID="ts-probe">
      {`probe ${typeStyleFrom(md, 'labelLarge').fontSize}/${md.sys.typescale.labelLarge.size()}`}
    </Text>
  )
}

function App() {
  const parent = useMaterialThemeSource()
  return (
    <View class="flex-col gap-2">
      <Button testID="ts-base" size="sm" label="base" />
      <MaterialThemeProvider
        reference={parent.reference()}
        system={extendSys(parent.system(), {
          typescale: {
            labelLarge: { size: 19, weight: 700 },
          },
        })}
        components={parent.components()}
      >
        <Button testID="ts-ov" size="sm" label="override" />
        <TypeProbe />
      </MaterialThemeProvider>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <App />
  </BaselineTheme>
))
