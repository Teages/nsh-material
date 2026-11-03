/**
 * Native animation nodes as component-token VALUES, for
 * `tests/foundation/token-node.test.tsx`.
 *
 * The contract is written in the CONSUMING field's type:
 *
 * - `tint` / `group.fill` are `ViewStyle["backgroundColor"]` — nsh accepts a
 *   `ColorValue` OR an `AnimatedNode` there;
 * - `rule` is `ViewStyle["borderStartColor"]` — a `ColorValue` only (nsh has no
 *   animated form for that slot), the negative type case;
 * - `progress` is an `AnimatedNode` value itself.
 *
 * One animated node (`fillNode`) is the token default of `group.fill`, the app
 * override of `tint`, and the object value read back by `md.group()`. The token
 * layer hands that NODE to `<Text style={{ color: md.tint() }}>` / a `View`'s
 * backgroundColor; it never evaluates or reconstructs it.
 *
 * EVIDENCE BOUNDARY: the headless screen model records the mount-time style
 * batch, so `spanStyle` reports an animated color as the un-animated base
 * (black) and does not follow native frames. The frames themselves are read
 * back through nsh's own `AnimatedValue.getValue()` probe under the manual
 * clock (`app.clock.runFor`), which is the same native graph the style is
 * bound to — not a JS re-evaluation of the token.
 */

import type { ComponentDefaults, DividerTokenContract } from '@teages/native-shell-material'
import type { AnimatedNode, ViewStyle } from 'nsh'

import { createColorScheme, defineMaterialTheme, derive, Divider, DIVIDER_TOKENS, MaterialThemeProvider, schemeTheme, useCompTokens } from '@teages/native-shell-material'
import { colorScheme, createAnimatedValue, mount, signal, Text, View } from 'nsh'
import { BaselineTheme } from '../../src/baseline-theme'

const INNER = createColorScheme('#ff0000')

/** A plain animated value used as a token VALUE (a leaf, not a schema). */
const pulse = createAnimatedValue(0)

/** A static-to-animated color: 0 → black, 1 → white. */
const fillSource = createAnimatedValue(0)
const fillNode = fillSource.interpolate({
  inputRange: [0, 1],
  outputRange: ['#000000', '#ffffff'],
})

/** A consumption-typed contract: each token names the nsh field it feeds. */
interface AnimatedContract {
  /** A native node as the value itself. */
  progress: AnimatedNode
  /** A `derive` that yields a native node. */
  derivedProgress: AnimatedNode
  /** `backgroundColor` accepts `ColorValue | AnimatedNode`. */
  tint: NonNullable<ViewStyle['backgroundColor']>
  /** `borderStartColor` accepts `ColorValue` only: the static exception. */
  rule: NonNullable<ViewStyle['borderStartColor']>
  /** An object whose animated FIELD must stay that same native object. */
  group: {
    label: string
    fill: NonNullable<ViewStyle['backgroundColor']>
  }
}

/** Defaults use all three forms: a literal node, a derivation, a reference. */
const ANIM_TOKENS: ComponentDefaults<AnimatedContract> = {
  progress: pulse,
  derivedProgress: derive(() => pulse),
  tint: '#123456',
  rule: md => md.sys.color.outline,
  group: { label: 'Default group', fill: fillNode },
}

/** The app registers the same defaults under `comp.anim`. */
const app = defineMaterialTheme<{ anim: AnimatedContract, divider: DividerTokenContract }>({
  comp: { anim: ANIM_TOKENS, divider: DIVIDER_TOKENS },
})

/**
 * The provider's override: the whole animated node replaces `tint`, and a
 * partial OBJECT override must leave `group.fill` (the default's animated
 * node) intact.
 */
const OVERRIDES = {
  comp: {
    anim: {
      tint: fillNode,
      group: { label: 'Overridden group' },
    },
    // A REAL library family's contract (Divider's backgroundColor slot) accepts
    // the native node too, through the same app override surface.
    divider: { color: fillNode },
  },
}

/** The native frame the bound value is at, read through nsh's own API. */
const frame = signal('pending')

/**
 * The token handed nsh the node at mount; start the native run and sample it
 * at two points of the manual clock. The promise is kept so the composite
 * stays alive for the whole run.
 */
const run = fillSource.timing(1, { duration: 1000, easing: 'linear' })
setTimeout(() => {
  void fillSource.getValue().then(value => frame.set(value.toFixed(2)))
}, 500)
setTimeout(() => {
  void fillSource.getValue().then(value => frame.set(value.toFixed(2)))
}, 1100)

function Probe() {
  const md = useCompTokens<AnimatedContract>('anim', ANIM_TOKENS)
  const theme = app.useTheme()
  const group = md.group()
  return (
    <View class="flex-col">
      <Text testID="fx-anim-shape">
        {`shape ${md.progress() === pulse}/${md.derivedProgress() === pulse}/${
          group.fill === fillNode
        }/${md.group.fill() === fillNode}/${group.label}`}
      </Text>
      <Text testID="fx-anim-override">
        {`override ${theme.comp.anim.tint() === fillNode}/${theme.comp.anim.rule()}/${
          theme.comp.anim.group.fill() === fillNode
        }/${theme.comp.anim.group.label()}`}
      </Text>
      {/* The consuming slots: a Text color and a View background. Both receive
          the native node itself (the headless base style is documented above). */}
      <View testID="fx-anim-tint">
        <Text style={{
          color: md.tint(),
        }}
        >fx-anim-tint
        </Text>
      </View>
      <View
        testID="fx-anim-fill"
        style={{
          backgroundColor: md.group.fill(),
        }}
      >
        <Text>fx-anim-fill</Text>
      </View>
      {/* A plain static color proves spanStyle reads this fixture's spans. */}
      <View testID="fx-anim-static">
        <Text style={{ color: '#ff0000' }}>fx-anim-static</Text>
      </View>
      <Text testID="fx-anim-frame">{`frame ${frame()}`}</Text>
      <Text testID="fx-anim-library">{`library ${theme.comp.divider.color() === fillNode}`}</Text>
      {/* The real Divider paints the animated node as its rule background. */}
      <Divider testID="fx-anim-divider" />
    </View>
  )
}

function App() {
  return (
    <MaterialThemeProvider
      reference={schemeTheme(INNER, colorScheme() === 'dark'
        ? 'dark'
        : 'light').reference}
      system={schemeTheme(INNER, colorScheme() === 'dark'
        ? 'dark'
        : 'light').system}
      components={OVERRIDES.comp}
    >
      <Probe />
    </MaterialThemeProvider>
  )
}

mount(() => (
  <BaselineTheme>
    <App />
  </BaselineTheme>
))

/** Kept referenced so the native composite is not collected mid-run. */
void run
