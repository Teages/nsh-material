/**
 * Theme-override fixture for
 * tests/components/text-field/text-field.test.tsx (the
 * list-override / navigation-rail-override precedent): the SAME filled and
 * outlined text fields under the spec defaults and under an app theme that
 * registers BOTH hub namespaces (`filledTextField` / `outlinedTextField` —
 * FILLED_TEXT_FIELD_TOKEN_NAME / OUTLINED_TEXT_FIELD_TOKEN_NAME).
 *
 * The point is the consumers, read on the REAL rendered Text spans:
 * - the filled label Text takes `labelText.color` and the floated
 *   `labelText.populated.size` (the label renderer overrides `type().fontSize`
 *   with the populated row, so `labelText.size` alone must NOT be asserted);
 * - the filled supporting Text takes `supportingText.color` and
 *   `supportingText.size` (its `type` aggregate reaches the Text directly);
 * - the outlined label Text takes its own namespace's `labelText.populated.size`
 *   and `labelText.color`, proving the two sets are independent override
 *   addresses.
 *
 * EVIDENCE BOUNDARY: container fills, the active indicator and the outlined
 * notch are not headlessly readable (spanStyle reads TEXT spans only); the
 * spans above are the real component's spans, not resolver probes.
 */

import type { FilledTextFieldTokenContract, OutlinedTextFieldTokenContract } from '@teages/native-shell-material'

import { darkSys, defineMaterialTheme, FILLED_TEXT_FIELD_TOKEN_NAME, FILLED_TEXT_FIELD_TOKENS, lightSys, materialRef, OUTLINED_TEXT_FIELD_TOKEN_NAME, OUTLINED_TEXT_FIELD_TOKENS, TextField, useCompTokens } from '@teages/native-shell-material'
import { colorScheme, mount, Text, View } from 'nsh'
import { BaselineTheme } from '../../src/baseline-theme'

const app = defineMaterialTheme<{
  filledTextField: FilledTextFieldTokenContract
  outlinedTextField: OutlinedTextFieldTokenContract
}>({
  comp: {
    filledTextField: FILLED_TEXT_FIELD_TOKENS,
    outlinedTextField: OUTLINED_TEXT_FIELD_TOKENS,
  },
})

/** Distinctive values so no assertion can coincide with the spec defaults. */
const FILLED_LABEL_SIZE = 19
const FILLED_LABEL_COLOR = '#00ff00ff'
const FILLED_SUPPORT_SIZE = 13
const FILLED_SUPPORT_COLOR = '#0000ffff'
const OUTLINED_LABEL_SIZE = 21
const OUTLINED_LABEL_COLOR = '#ff00ffff'

/** The probes read BOTH trees in the OVERRIDING scope (a child of Provider). */
function Probes() {
  const filled = useCompTokens<FilledTextFieldTokenContract>(
    FILLED_TEXT_FIELD_TOKEN_NAME,
    FILLED_TEXT_FIELD_TOKENS,
  )
  const outlined = useCompTokens<OutlinedTextFieldTokenContract>(
    OUTLINED_TEXT_FIELD_TOKEN_NAME,
    OUTLINED_TEXT_FIELD_TOKENS,
  )
  return (
    <View>
      <Text testID="override-filled-label">{`${filled.labelText.populated.size()}`}</Text>
      <Text testID="override-outlined-label">{`${outlined.labelText.populated.size()}`}</Text>
    </View>
  )
}

function Demo() {
  return (
    <View style={{ flexDirection: 'column', rowGap: 16, padding: 16 }}>
      <app.Provider
        reference={materialRef}
        system={colorScheme() === 'dark'
          ? darkSys
          : lightSys}
        components={{
          filledTextField: {
            labelText: {
              color: FILLED_LABEL_COLOR,
              populated: { size: FILLED_LABEL_SIZE },
            },
            supportingText: {
              color: FILLED_SUPPORT_COLOR,
              size: FILLED_SUPPORT_SIZE,
            },
          },
          outlinedTextField: {
            labelText: {
              color: OUTLINED_LABEL_COLOR,
              populated: { size: OUTLINED_LABEL_SIZE },
            },
          },
        }}
      >
        <TextField
          testID="tfo-filled"
          variant="filled"
          label="Filled label"
          supportingText="Filled support"
          value=""
        />
        <TextField testID="tfo-outlined" variant="outlined" label="Outlined label" value="" />
        <Probes />
      </app.Provider>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <Demo />
  </BaselineTheme>
))
