/**
 * Direct `useCompTokens<Contract>(name, defaults)` fixture.
 *
 * This is the only public shape: a component owns a plain defaults object and
 * reads it through ONE public call — the component NAME first, then the
 * defaults. No definition wrapper, no registration, no provider change is
 * required, and there is no anonymous form. Every probe below is mounted:
 *
 * - named defaults resolve their literals AND their `ref`/`sys` references in
 *   the nearest theme scope (the reference default `accent` follows the
 *   provider's scheme);
 * - a (scope, name, defaults) triple is the cache identity, so the same
 *   module-level constant under the same name is built once and two calls in
 *   one body return the SAME node;
 * - two inline defaults literals under different names stay distinct, so they
 *   cannot alias each other;
 * - "card" is also REGISTERED by the app (`{ comp: { card: CARD_DEFAULTS } }`):
 *   the component and the app read the same nodes at `comp.card.*`;
 * - whole-object reads (`md.sys.color()`, `md.ref.palette()`) aggregate the
 *   effective object, and the aggregate agrees with the field reads.
 *
 * The fixture is compact on purpose: the headless engine silently truncates an
 * oversized mount, so several values share one Text.
 */

import type { BaseTheme, ComponentDefaults, TokenNode } from '@teages/native-shell-material'
import type { ColorValue, LengthValue, TextStyle } from 'nsh'

import { Button, createColorScheme, defineMaterialTheme, extendRef, extendSys, MaterialThemeProvider, schemeTheme, tokenPath, typeStyleFrom, useCompTokens, useMaterialThemeSource } from '@teages/native-shell-material'
import { colorScheme, mount, signal, Text, View } from 'nsh'
import { BaselineTheme } from '../../src/baseline-theme'

const INNER = createColorScheme('#ff0000')
const OUTER = createColorScheme('#6750a4')
const NEXT = createColorScheme('#00ff00')

/**
 * The contract from the original request: nsh platform value types, and one
 * object-valued token whose fields are read independently.
 */
interface CardToken {
  paddingX: LengthValue
  paddingY: LengthValue
  backgroundColor: ColorValue
  accent: ColorValue
  title: { fontFamily: string, fontWeight: TextStyle['fontWeight'] }
  maybe?: { label: string }
}

/**
 * The definition: literal values plus a `sys` reference. Plain data — no
 * wrapper. The module-level const is the stable identity.
 */
const CARD_DEFAULTS: ComponentDefaults<CardToken> = {
  paddingX: 8,
  paddingY: 12,
  backgroundColor: '#aaaaaa',
  accent: (md: BaseTheme) => md.sys.color.primary,
  title: { fontFamily: 'Direct Sans', fontWeight: '500' },
}

/**
 * The app registers the SAME defaults under `comp.card` (the registration key
 * is the namespace name the component passes below).
 */
const app = defineMaterialTheme({
  comp: { card: CARD_DEFAULTS },
})

/**
 * The object-valued token is passed DOWN as a node: the consumer reads it
 * where it renders, so it stays a live reference.
 */
function TitleProbe(props: { label: string, node: TokenNode<CardToken['title']> }) {
  return (
    <Text testID={`fx-direct-${props.label}`}>
      {`${props.label} ${props.node.fontWeight()}/${props.node().fontFamily}`}
    </Text>
  )
}

/**
 * Plain: a named definition the app never registers. Its `comp.plain.*`
 * address still resolves the defaults (and sys references) in the nearest
 * scope; the app simply has no typed override surface for it.
 */
function PlainProbe() {
  const md = useCompTokens<CardToken>('plain', CARD_DEFAULTS)
  // Both calls resolve to the SAME cached tree for this (scope, name, defaults).
  const again = useCompTokens<CardToken>('plain', CARD_DEFAULTS)
  return (
    <View class="flex-col">
      <Text testID="fx-direct-plain">
        {`plain ${md.paddingX()}/${md.paddingY()}/${md.backgroundColor()}/${md.accent()}`}
      </Text>
      <Text testID="fx-direct-plain-title">
        {`plain title ${md.title.fontWeight()}/${md.title().fontFamily} maybe ${String(md.maybe())}/${
          md.maybe.label() ?? 'none'
        } path ${tokenPath(md.title)}`}
      </Text>
      <Text testID="fx-direct-plain-identity">
        {`plain identity ${md.title === again.title} ${md === again}`}
      </Text>
      <TitleProbe label="plain passed" node={md.title} />
    </View>
  )
}

/**
 * Named: the same defaults object with the `comp.card` override address, read
 * through the component's own call.
 */
function NamedProbe(props: { prefix: string }) {
  const md = useCompTokens<CardToken>('card', CARD_DEFAULTS)
  const theme = app.useTheme()
  return (
    <View class="flex-col">
      <Text testID={`fx-direct-${props.prefix}`}>
        {`${props.prefix} ${md.title.fontWeight()}/${md.accent()}/${theme.comp.card.title.fontWeight()}`}
      </Text>
      <Text testID={`fx-direct-${props.prefix}-identity`}>
        {`${props.prefix} identity ${theme.comp.card.title === md.title} path ${tokenPath(
          md.title,
        )}`}
      </Text>
    </View>
  )
}

/**
 * The ORIGINAL request shape: an inline defaults literal with the contract as
 * the type parameter, mounted directly.
 */
function LiteralProbe() {
  const md = useCompTokens<CardToken>('literal-inline', {
    paddingX: 4,
    paddingY: 6,
    backgroundColor: '#eeeeee',
    accent: '#000000',
    title: { fontFamily: 'Literal Sans', fontWeight: '700' },
  })
  return (
    <Text testID="fx-direct-literal">
      {`literal ${md.paddingX()}/${md.paddingY()}/${md.title.fontWeight()}/${md.title().fontFamily}`}
    </Text>
  )
}

/**
 * Two inline definitions with the same keys, different names AND values: the
 * (name, defaults) identity keeps them apart (no first-consumer aliasing).
 */
function InlineProbe() {
  const one = useCompTokens<{ value: number }>('inline-one', { value: 1 })
  const two = useCompTokens<{ value: number }>('inline-two', { value: 2 })
  return <Text testID="fx-direct-inline">{`inline ${one.value()}/${two.value()}`}</Text>
}

/** Whole-object reads: the aggregate and the field read one resolved value. */
function GroupProbe() {
  const md = app.useTheme()
  const colors = md.sys.color()
  const palette = md.ref.palette()
  const type = typeStyleFrom(md, 'bodyLarge')
  return (
    <Text testID="fx-direct-group">
      {`group ${colors.primary}/${palette.primary40}/${type.fontWeight} ${
        colors.primary === md.sys.color.primary() && palette.primary40 === md.ref.palette.primary40()
      } keys ${Object.keys(colors).length > 20}/${Object.keys(palette).length > 20}`}
    </Text>
  )
}

/**
 * Counts reference evaluations (see LazyProbe): a repeatable probe that
 * building/reaching nodes is free and only a CALL evaluates a default.
 */
let lazyEvals = 0
interface LazyContract {
  ref: ColorValue
  title: { label: string }
}
const LAZY_DEFAULTS: ComponentDefaults<LazyContract> = {
  ref: (md: BaseTheme) => {
    lazyEvals += 1
    return md.sys.color.primary
  },
  title: { label: 'lazy' },
}

function LazyProbe() {
  const md = useCompTokens<LazyContract>('lazy', LAZY_DEFAULTS)
  const report = signal('lazy pending')
  const probe = () => {
    lazyEvals = 0
    // 100 builds and 100 child reaches must evaluate nothing.
    for (let index = 0; index < 100; index += 1) {
      const node = md.title
      void node.label
      void md.ref
    }
    const built = lazyEvals
    const value = md.ref()
    report.set(`lazy ${built}/${lazyEvals} ${value !== undefined}`)
  }
  return (
    <View class="flex-col">
      <Text testID="fx-direct-lazy-report">{report()}</Text>
      <Button testID="fx-direct-lazy" label="lazy" onPress={probe} />
    </View>
  )
}

/** A nearer override is added/removed reactively: the same nodes re-resolve. */
function ReactiveSection() {
  const overrideOn = signal(false)
  const theme = () => schemeTheme(NEXT, colorScheme() === 'dark'
    ? 'dark'
    : 'light')
  return (
    <View class="flex-col">
      <app.Provider
        reference={theme().reference}
        system={theme().system}
        components={overrideOn()
          ? {
              card: {
                title: { fontWeight: 700 },
              },
            }
          : null}
      >
        <NamedProbe prefix="toggle" />
      </app.Provider>
      <app.Provider
        reference={theme().reference}
        system={theme().system}
      >
        <PlainProbe />
      </app.Provider>
      <Button
        testID="fx-direct-toggle"
        label="toggle"
        onPress={() => overrideOn.set(!overrideOn())}
      />
    </View>
  )
}

/** The outer scheme's subtree: the nearer card override reads it. */
function OuterBranch() {
  const parent = useMaterialThemeSource()
  return (
    <>
      <NamedProbe prefix="base" />
      <app.Provider
        reference={parent.reference()}
        system={parent.system()}
        components={{
          card: {
            title: { fontWeight: 700 },
          },
        }}
      >
        <NamedProbe prefix="ov" />
      </app.Provider>
    </>
  )
}

function App() {
  const parent = useMaterialThemeSource()
  return (
    <View class="flex-col gap-2">
      {/* No registration at all. */}
      <MaterialThemeProvider
        reference={schemeTheme(INNER, colorScheme() === 'dark'
          ? 'dark'
          : 'light').reference}
        system={schemeTheme(INNER, colorScheme() === 'dark'
          ? 'dark'
          : 'light').system}
      >
        <PlainProbe />
      </MaterialThemeProvider>

      <app.Provider
        reference={schemeTheme(OUTER, colorScheme() === 'dark'
          ? 'dark'
          : 'light').reference}
        system={schemeTheme(OUTER, colorScheme() === 'dark'
          ? 'dark'
          : 'light').system}
      >
        <OuterBranch />
      </app.Provider>

      <MaterialThemeProvider
        reference={extendRef(parent.reference(), {
          palette: { primary40: '#654321' },
        })}
        system={extendSys(parent.system(), {
          color: { primary: '#123456' },
        })}
        components={parent.components()}
      >
        <GroupProbe />
      </MaterialThemeProvider>

      <LiteralProbe />
      <InlineProbe />
      <ReactiveSection />
      <LazyProbe />
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <App />
  </BaselineTheme>
))
