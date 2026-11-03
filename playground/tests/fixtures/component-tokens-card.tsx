/**
 * Component-token fixture (MULTI-COMPONENT registration) for
 * `tests/foundation/component-tokens.test.tsx`.
 *
 * Kept separate from ./component-tokens.tsx because one headless mount has a
 * bounded node budget (an oversized tree is silently truncated).
 *
 * Shows: an app theme that registers TWO components, each reading its own
 * `md.comp.*` namespace through its own resolver, and an override of one
 * component's leaf staying inside that component.
 */

import type { ButtonTokenContract, CardVariantTokenContract, ComponentDefaults } from '@teages/native-shell-material'

import { Button, BUTTON_TOKENS, Card, CARD_TOKEN_NAMES, CARD_TOKENS, createColorScheme, defineMaterialTheme, schemeTheme, useCompTokens, useMaterialThemeSource, withAlpha } from '@teages/native-shell-material'
import { colorScheme, createAnimatedValue, mount, Text, View } from 'nsh'
import { BaselineTheme } from '../../src/baseline-theme'

/**
 * The Card pilot registers with its EXPLICIT contract, so the app's
 * `md.comp.<variant>Card.*` and `overrides.comp.<variant>Card.*` keep the
 * declared value types
 * (not the narrow types of the defaults' expressions).
 */
const app = defineMaterialTheme<{
  button: ButtonTokenContract
  filledCard: CardVariantTokenContract
  elevatedCard: CardVariantTokenContract
  outlinedCard: CardVariantTokenContract
}>({
  comp: {
    button: BUTTON_TOKENS,
    filledCard: CARD_TOKENS.filled as ComponentDefaults<CardVariantTokenContract>,
    elevatedCard: CARD_TOKENS.elevated as ComponentDefaults<CardVariantTokenContract>,
    outlinedCard: CARD_TOKENS.outlined as ComponentDefaults<CardVariantTokenContract>,
  },
})

const GREEN = '#00ff00'
/**
 * A distinctive focus elevation row: the card's state style reads
 * `focus.container.elevation`, so an override here must resolve through the
 * provider scope (the fixture prints the resolved boxShadow).
 */
const FOCUS_ROW = { dp: 12, boxShadow: 'override-focus-shadow' }
/**
 * A real native graph node used as a Card disabled background/border
 * override; the token layer must hand it back by identity.
 */
const NATIVE = createAnimatedValue(0).interpolate({
  inputRange: [0, 1],
  outputRange: ['#ff0000', '#00ff00'],
})

function CardProbe(props: { prefix: string }) {
  const md = app.useTheme()
  const tokens = useCompTokens<CardVariantTokenContract>(
    CARD_TOKEN_NAMES.filled,
    CARD_TOKENS.filled as ComponentDefaults<CardVariantTokenContract>,
  )
  const outlined = useCompTokens<CardVariantTokenContract>(
    CARD_TOKEN_NAMES.outlined,
    CARD_TOKENS.outlined as ComponentDefaults<CardVariantTokenContract>,
  )
  return (
    <View class="flex-col">
      <Card testID={`fx-${props.prefix}-card`} variant="filled">
        <Text style={{
          color: withAlpha(tokens.pressed.stateLayer.color(), tokens.pressed.stateLayer.opacity()),
        }}
        >{`${props.prefix} card`}
        </Text>
      </Card>
      <Text testID={`fx-${props.prefix}-container`}>{`${props.prefix} container ${tokens.container.color()}`}</Text>
      <Text testID={`fx-${props.prefix}-token`}>
        {`${props.prefix} token ${md.comp.filledCard.container.color()}`}
      </Text>
      <Text testID={`fx-${props.prefix}-focus-elevation`}>
        {`${props.prefix} focus ${md.comp.filledCard.focus.container.elevation().boxShadow}`}
      </Text>
      <Text testID={`fx-${props.prefix}-disabled-native`}>
        {`${props.prefix} native ${outlined.outline.color() === NATIVE}/${
          md.comp.outlinedCard.outline.color() === NATIVE
        }`}
      </Text>
    </View>
  )
}

/** The override branch: it reads the enclosing scheme's layers. */
function OverrideBranch() {
  const parent = useMaterialThemeSource()
  return (
    <app.Provider
      reference={parent.reference()}
      system={parent.system()}
      components={{
        filledCard: {
          container: { color: GREEN },
          focus: {
            container: { elevation: FOCUS_ROW },
          },
        },
        // The ENABLED outline is the animated leaf: a native node
        // override must come back by identity.
        outlinedCard: {
          outline: { color: NATIVE },
        },
      }}
    >
      <CardProbe prefix="ov" />
      {/* The button's leaves are untouched by the card override. */}
      <Button testID="fx-button" label="button" />
    </app.Provider>
  )
}

function App() {
  return (
    <View class="flex-col gap-2">
      <app.Provider
        reference={schemeTheme(createColorScheme('#6750a4'), colorScheme() === 'dark'
          ? 'dark'
          : 'light').reference}
        system={schemeTheme(createColorScheme('#6750a4'), colorScheme() === 'dark'
          ? 'dark'
          : 'light').system}
      >
        <CardProbe prefix="base" />
        <OverrideBranch />
      </app.Provider>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <App />
  </BaselineTheme>
))
