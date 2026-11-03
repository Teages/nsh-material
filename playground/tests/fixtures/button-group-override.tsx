/**
 * Theme-override fixture for
 * tests/components/button-group/button-group.test.tsx (the
 * navigation-rail-override / list-override precedent): the SAME connected
 * button group under the spec defaults and under an app theme that registers
 * `buttonGroup` and overrides the hub's geometry / shape / press rows.
 *
 * The point is the consumers:
 * - `connected.medium.container.height` must reach the real group's layout
 *   (the wrapper's onLayout frame prints 56 default / 64 overridden);
 * - `connected.medium.betweenSpace` must reach the row gap (two identical
 *   groups differ by (20 − 2) × 2 gaps = 36pt of width);
 * - `innerCorner` / `pressed.innerCorner` / `selected.innerCorner` and the
 *   standard `pressed.item.width.*` rows are read back through the SAME tree
 *   the component binds (`useCompTokens`), and `segmentGrow` is called with the
 *   overridden multiplier (the real weight function).
 *
 * Headless span/layout evidence cannot read corner radii or the animated
 * expand frames; those stay UNVERIFIED by pixels (the test header records it).
 */

import type { ButtonGroupTokenContract } from '@teages/native-shell-material'

import { BUTTON_GROUP_TOKEN_NAME, BUTTON_GROUP_TOKENS, ConnectedButtonGroup, darkSys, defineMaterialTheme, lightSys, materialRef, segmentGrow, useCompTokens } from '@teages/native-shell-material'
import { colorScheme, mount, signal, Text, View } from 'nsh'
import { BaselineTheme } from '../../src/baseline-theme'

const app = defineMaterialTheme<{ buttonGroup: ButtonGroupTokenContract }>({
  comp: { buttonGroup: BUTTON_GROUP_TOKENS },
})

/** Distinctive values so no assertion can coincide with the spec defaults. */
const OVERRIDDEN_HEIGHT = 64
const OVERRIDDEN_BETWEEN_SPACE = 20
const OVERRIDDEN_INNER_CORNER = 3
const OVERRIDDEN_PRESSED_INNER_CORNER = 1
const OVERRIDDEN_SELECTED_INNER_CORNER = 6
const OVERRIDDEN_MULTIPLIER = 0.4
const OVERRIDDEN_STIFFNESS = 123
const OVERRIDDEN_DAMPING = 0.5

const OPTIONS = [
  { id: 'a', label: 'Alpha' },
  { id: 'b', label: 'Beta' },
  { id: 'c', label: 'Gamma' },
]

/** The probes read the tree in the OVERRIDING scope (a child of Provider). */
function Probes() {
  const tokens = useCompTokens<ButtonGroupTokenContract>(
    BUTTON_GROUP_TOKEN_NAME,
    BUTTON_GROUP_TOKENS,
  )
  const medium = tokens.connected.medium
  const width = tokens.standard.medium.pressed.item.width
  return (
    <View>
      <Text testID="override-inner">{`${medium.innerCorner.cornerSize()}`}</Text>
      <Text testID="override-pressed-inner">
        {`${medium.pressed.innerCorner.cornerSize()}`}
      </Text>
      <Text testID="override-selected-inner">
        {`${medium.selected.innerCorner.cornerSize()}`}
      </Text>
      <Text testID="override-outer">{`${medium.container.shape()}`}</Text>
      <Text testID="override-multiplier">{`${width.multiplier()}`}</Text>
      <Text testID="override-weight">
        {`${segmentGrow(3, 1, 1, width.multiplier())}`}
      </Text>
      <Text testID="override-spring">
        {`${width.motion.spring.stiffness()}/${width.motion.spring.damping()}`}
      </Text>
    </View>
  )
}

function Demo() {
  const defaultFrame = signal('0x0')
  const overrideFrame = signal('0x0')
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
        <ConnectedButtonGroup options={OPTIONS} value={['a']} testID="bgo-default" />
      </View>
      <Text testID="default-frame">{`default ${defaultFrame()}`}</Text>
      <app.Provider
        reference={materialRef}
        system={colorScheme() === 'dark'
          ? darkSys
          : lightSys}
        components={{
          buttonGroup: {
            connected: {
              medium: {
                container: { height: OVERRIDDEN_HEIGHT },
                betweenSpace: OVERRIDDEN_BETWEEN_SPACE,
                innerCorner: { cornerSize: OVERRIDDEN_INNER_CORNER },
                pressed: {
                  innerCorner: { cornerSize: OVERRIDDEN_PRESSED_INNER_CORNER },
                },
                selected: {
                  innerCorner: { cornerSize: OVERRIDDEN_SELECTED_INNER_CORNER },
                },
              },
            },
            standard: {
              medium: {
                pressed: {
                  item: {
                    width: {
                      multiplier: OVERRIDDEN_MULTIPLIER,
                      motion: {
                        spring: {
                          stiffness: OVERRIDDEN_STIFFNESS,
                          damping: OVERRIDDEN_DAMPING,
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        }}
      >
        <View
          style={{ alignSelf: 'flex-start' }}
          onLayout={e =>
            overrideFrame.set(`${Math.round(e.size.width)}x${Math.round(e.size.height)}`)}
        >
          {/* The standard press rows are still read through the component's
              computed size row (the weight multiplier and the morph spring),
              while the group hugs its content so the betweenSpace override is
              measurable as a width delta against the default group. */}
          <ConnectedButtonGroup options={OPTIONS} value={['a']} testID="bgo-override" />
        </View>
        <Text testID="override-frame">{`override ${overrideFrame()}`}</Text>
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
