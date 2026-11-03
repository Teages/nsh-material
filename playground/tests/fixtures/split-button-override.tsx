/**
 * Theme-override fixture for
 * tests/components/split-button/split-button.test.tsx (the
 * button-group-override / navigation-rail-override precedent): the SAME split
 * button under the spec defaults and under an app theme that registers
 * `splitButton` (SPLIT_BUTTON_TOKEN_NAME) and `button` (the namespace the hub
 * reuses verbatim for its color/state/label rows).
 *
 * The point is the consumers:
 * - `medium.container.height` is the real action/chevron View height, so the
 *   wrapper's onLayout frame prints 56 default / 72 overridden;
 * - `button.filled.labelText.color` is the real action label Text's color
 *   through `splitButtonColors` (asserted on the rendered span), proving the
 *   component's second, one-way `button` binding resolves the same theme;
 * - `medium.betweenSpace` is the real row gap: the same button is measured
 *   with the spec default, with 0 and with 12, so the width deltas prove both
 *   the 2dp default and a theme override (androidx SplitButtonLayout's
 *   `spacingPx`), without relying on any span read.
 *
 * EVIDENCE BOUNDARY: corner radii, dividers and container fills are not
 * headlessly readable (spanStyle reads TEXT spans only), so they stay outside
 * this fixture.
 */

import type { ButtonTokenContract, SplitButtonTokenContract } from '@teages/native-shell-material'

import { BUTTON_TOKENS, darkSys, defineMaterialTheme, lightSys, materialRef, SPLIT_BUTTON_TOKEN_NAME, SPLIT_BUTTON_TOKENS, SplitButton, useCompTokens } from '@teages/native-shell-material'
import { colorScheme, mount, signal, Text, View } from 'nsh'
import { BaselineTheme } from '../../src/baseline-theme'

const app = defineMaterialTheme<{
  splitButton: SplitButtonTokenContract
  button: ButtonTokenContract
}>({
  comp: { splitButton: SPLIT_BUTTON_TOKENS, button: BUTTON_TOKENS },
})

/** Distinctive values so no assertion can coincide with the spec defaults. */
const OVERRIDDEN_HEIGHT = 72
const OVERRIDDEN_LABEL_COLOR = '#00ff00ff'

const ITEMS = [
  { id: 'draft', label: 'Save as draft', icon: 'edit' as const },
  { id: 'offline', label: 'Save offline', icon: 'download' as const },
]

/** The probes read the trees in the OVERRIDING scope (a child of Provider). */
function Probes() {
  const split = useCompTokens<SplitButtonTokenContract>(
    SPLIT_BUTTON_TOKEN_NAME,
    SPLIT_BUTTON_TOKENS,
  )
  const button = useCompTokens<ButtonTokenContract>('button', BUTTON_TOKENS)
  return (
    <View>
      <Text testID="override-height">{`${split.medium.container.height()}`}</Text>
      <Text testID="override-label-color">{button.filled.labelText.color()}</Text>
    </View>
  )
}

function Demo() {
  const defaultFrame = signal('0x0')
  const overrideFrame = signal('0x0')
  const zeroGapFrame = signal('0x0')
  const wideGapFrame = signal('0x0')
  return (
    <View style={{
      flexDirection: 'column',
      rowGap: 8,
      alignItems: 'flex-start',
      padding: 16,
    }}
    >
      <View
        style={{ alignSelf: 'flex-start' }}
        onLayout={e =>
          defaultFrame.set(`${Math.round(e.size.width)}x${Math.round(e.size.height)}`)}
      >
        <SplitButton label="Save" variant="filled" items={ITEMS} testID="sbo-default" />
      </View>
      <Text testID="default-frame">{`default ${defaultFrame()}`}</Text>
      <app.Provider
        reference={materialRef}
        system={colorScheme() === 'dark'
          ? darkSys
          : lightSys}
        components={{
          splitButton: {
            medium: {
              container: { height: OVERRIDDEN_HEIGHT },
            },
          },
          button: {
            filled: {
              labelText: { color: OVERRIDDEN_LABEL_COLOR },
            },
          },
        }}
      >
        <View
          style={{ alignSelf: 'flex-start' }}
          onLayout={e =>
            overrideFrame.set(`${Math.round(e.size.width)}x${Math.round(e.size.height)}`)}
        >
          <SplitButton label="Save" variant="filled" items={ITEMS} testID="sbo-override" />
        </View>
        <Text testID="override-frame">{`override ${overrideFrame()}`}</Text>
        <Probes />
      </app.Provider>
      <app.Provider
        reference={materialRef}
        system={colorScheme() === 'dark'
          ? darkSys
          : lightSys}
        components={{
          splitButton: {
            medium: { betweenSpace: 0 },
          },
        }}
      >
        <View
          style={{ alignSelf: 'flex-start' }}
          onLayout={e =>
            zeroGapFrame.set(`${Math.round(e.size.width)}x${Math.round(e.size.height)}`)}
        >
          <SplitButton label="Save" variant="filled" items={ITEMS} testID="sbo-gap-zero" />
        </View>
        <Text testID="gap-zero-frame">{`zero ${zeroGapFrame()}`}</Text>
      </app.Provider>
      <app.Provider
        reference={materialRef}
        system={colorScheme() === 'dark'
          ? darkSys
          : lightSys}
        components={{
          splitButton: {
            medium: { betweenSpace: 12 },
          },
        }}
      >
        <View
          style={{ alignSelf: 'flex-start' }}
          onLayout={e =>
            wideGapFrame.set(`${Math.round(e.size.width)}x${Math.round(e.size.height)}`)}
        >
          <SplitButton label="Save" variant="filled" items={ITEMS} testID="sbo-gap-wide" />
        </View>
        <Text testID="gap-wide-frame">{`wide ${wideGapFrame()}`}</Text>
      </app.Provider>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <Demo />
  </BaselineTheme>
))
