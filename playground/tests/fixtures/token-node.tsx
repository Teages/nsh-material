/**
 * Token-node fixture for `tests/foundation/token-node.test.tsx`.
 *
 * Pins the node model end to end: a component definition covers every shape a
 * default may have (scalar, object, plain array, tuple, optional field,
 * reference, derive, and fields named `path`/`name`/`length`), and the probes
 * read those nodes inside a mounted app — the only place a value exists.
 *
 * The lazy probe deliberately reads nodes WITHOUT calling them first: building
 * a path and reaching a child must not evaluate a reference. The undeclared
 * panel is button-driven so its root fallback cannot disturb the lazy counter.
 *
 * The probes are compact on purpose: the headless engine silently truncates an
 * oversized mount, so several values share one Text instead of one each.
 */

import type { BaseTheme, ComponentDefaults, TokenNode } from '@teages/native-shell-material'

import { Button, createColorScheme, darkSys, defineMaterialTheme, derive, extendSys, lightSys, materialRef, MaterialThemeProvider, schemeTheme, tokenPath, useCompTokens, useMaterialThemeSource } from '@teages/native-shell-material'
import { colorScheme, computed, mount, signal, Text, View } from 'nsh'
import { BaselineTheme } from '../../src/baseline-theme'

const INNER = createColorScheme('#ff0000')
const OUTER = createColorScheme('#6750a4')
const NEXT_SOURCE = '#00ff00'
const SYS_OVERRIDE = '#b00020'

/** Counts lazy reference evaluations (see LazyPanel). */
let lazyCalls = 0

/**
 * The fixture's own public contract (the test-local definition follows the
 * same contract-first rule as the library families).
 */
interface NodeContract {
  title: { fontFamily: string, fontWeight: number, fontStyle: string }
  sizes: number[]
  tuple: readonly [number, number]
  list: string[]
  opt: { label?: string }
  optEmpty: { label?: string }
  ref: string
  objRef: ReturnType<BaseTheme['sys']['color']>
  derived: { label: string, color: string }
  derivedScalar: string
  names: { path: string, name: string, length: number }
  lazyObj: ReturnType<BaseTheme['sys']['color']>
}

const NODE_TOKENS: ComponentDefaults<NodeContract> = {
  title: { fontFamily: 'Fixture Sans', fontWeight: 500, fontStyle: 'normal' },
  sizes: [16, 24, 32],
  tuple: [8, 12] as const,
  list: ['alpha', 'beta', 'gamma'],
  opt: { label: 'optional label' } as { label?: string },
  optEmpty: {} as { label?: string },
  ref: (md: BaseTheme) => md.sys.color.primary,
  objRef: (md: BaseTheme) => md.sys.color,
  derived: derive(md => ({
    label: `derived ${md.sys.color.primary()}`,
    color: md.sys.color.primary(),
  })),
  derivedScalar: derive(md => md.sys.color.secondary()),
  names: { path: 'path-token', name: 'name-token', length: 7 },
  lazyObj: (md: BaseTheme) => {
    lazyCalls += 1
    return md.sys.color
  },
}

const app = defineMaterialTheme<{ node: NodeContract }>({
  comp: { node: NODE_TOKENS },
})

const DEF_SNAPSHOT = JSON.stringify(NODE_TOKENS)
const TITLE_OVERRIDES = {
  comp: {
    node: {
      title: { fontWeight: 700, fontStyle: 'italic' },
    },
  },
}
const OVERRIDE_SNAPSHOT = JSON.stringify(TITLE_OVERRIDES)

/**
 * Unregistered: `useCompTokens` renders the defaults with no app theme (the
 * name keeps the probes' `comp.node.*` paths while nothing is registered).
 */
function DefaultProbe() {
  const md = useCompTokens<NodeContract>('node', NODE_TOKENS)
  return (
    <View class="flex-col">
      <Text testID="fx-unreg-a">
        {`unreg a ${md.title.fontWeight()}/${md.title.fontFamily()}/${md.title().fontWeight}/${
          md.title().fontFamily
        }/${md.title().fontStyle}`}
      </Text>
      <Text testID="fx-unreg-b">
        {`unreg b sizes ${md.sizes().join(',')} tuple ${md.tuple().join(',')} list ${md
          .list()
          .join(',')}`}
      </Text>
      <Text testID="fx-unreg-c">
        {`unreg c opt ${md.opt.label?.() ?? 'none'}/${md.optEmpty.label?.() ?? 'none'} ref ${md.ref()} obj ${md.objRef.primary()}/${md.objRef.secondary()}`}
      </Text>
      <Text testID="fx-unreg-d">
        {`unreg d derived ${md.derived.label()}/${md.derived.color()}/${md.derivedScalar()} names ${md.names.path()}/${md.names.name()}/${md.names.length()} path ${tokenPath(
          md.names.path,
        )}`}
      </Text>
      <Text testID="fx-unreg-e">
        {`unreg e ${Object.is(md.title, md.title)} ${tokenPath(md.title)} stable ${
          JSON.stringify(NODE_TOKENS) === DEF_SNAPSHOT
        }`}
      </Text>
    </View>
  )
}

/**
 * A NULLABLE object value: `null` is a REAL assignment (not "no override"),
 * so it replaces the object and every field below it reads `undefined`.
 */
interface HudContract {
  hud: { weight: number } | null
}
const HUD_TOKENS: ComponentDefaults<HudContract> = {
  hud: { weight: 500 },
}
const hudApp = defineMaterialTheme<{ hud: HudContract }>({
  comp: { hud: HUD_TOKENS },
})

function HudProbe(props: { prefix: string }) {
  const md = hudApp.useTheme()
  return (
    <Text testID={`fx-${props.prefix}`}>
      {`${props.prefix} ${JSON.stringify(md.comp.hud.hud())}/${String(
        md.comp.hud.hud.weight(),
      )}`}
    </Text>
  )
}

/** Registered: the app theme's `md.comp.node.*` reads the same paths. */
function RegisteredProbe(props: { prefix: string }) {
  const md = app.useTheme()
  const title = md.comp.node.title
  return (
    <Text testID={`fx-${props.prefix}`}>
      {`${props.prefix} ${title().fontWeight}/${title.fontWeight()}/${title().fontFamily}/${title.fontStyle()} path ${tokenPath(
        title,
      )}/${title === md.comp.node.title} ref ${md.comp.node.ref()}/${
        md.comp.node.derived.color()
      } stable ${JSON.stringify(TITLE_OVERRIDES) === OVERRIDE_SNAPSHOT}`}
    </Text>
  )
}

/** A node passed down keeps the scope it was BOUND to. */
function PassedProbe(props: { label: string, node: TokenNode<string> }) {
  return <Text testID={`fx-${props.label}`}>{`${props.label} ${props.node()}`}</Text>
}

function FreshRef(props: { label: string }) {
  const md = app.useTheme()
  return <Text testID={`fx-${props.label}`}>{`${props.label} ${md.comp.node.ref()}`}</Text>
}

function PassedHost() {
  const md = app.useTheme()
  const parent = useMaterialThemeSource()
  return (
    <View class="flex-col">
      <PassedProbe label="passed outer" node={md.comp.node.ref} />
      <MaterialThemeProvider
        reference={parent.reference()}
        system={extendSys(parent.system(), {
          color: { primary: SYS_OVERRIDE },
        })}
        components={parent.components()}
      >
        <PassedProbe label="passed nested" node={md.comp.node.ref} />
        <FreshRef label="fresh nested" />
      </MaterialThemeProvider>
    </View>
  )
}

/**
 * The array/tuple OVERRIDE panel: an array is one value, so replacing it
 * replaces every index (no merge, and an index it no longer has reads
 * `undefined` instead of resurfacing the default element).
 */
const ARRAY_OVERRIDES = {
  comp: {
    node: {
      // The definition was INFERRED, so its tuple type is the literal
      // `readonly [8, 12]`; a real app would publish `number[]` via an explicit
      // contract (`ComponentDefaults<{ tuple: number[] }>`). The cast keeps
      // this panel about the RESOLVER's whole-value rule.
      tuple: [99, 98] as unknown as readonly [8, 12],
      list: ['solo'],
    },
  },
}

function ArrayProbe() {
  const md = app.useTheme()
  return (
    <Text testID="fx-array-override">
      {`array ${md.comp.node.tuple().join(',')}/${md.comp.node.tuple[0]()}/${String(
        md.comp.node.list[1](),
      )} list ${md.comp.node.list().join(',')}`}
    </Text>
  )
}

function ReactiveProbe() {
  const md = app.useTheme()
  return (
    <Text testID="fx-reactive">
      {`reactive ${md.comp.node.ref()}/${md.comp.node.derived.color()}`}
    </Text>
  )
}

function ToggleProbe() {
  const md = app.useTheme()
  return <Text testID="fx-toggle">{`toggle ${md.comp.node.title.fontWeight()}`}</Text>
}

function ReactiveSection() {
  const parent = useMaterialThemeSource()
  const source = signal(OUTER.light.primary)
  const overrideOn = signal(false)
  const scheme = computed(() => createColorScheme(source()))
  return (
    <View class="flex-col">
      <app.Provider
        reference={schemeTheme(scheme(), colorScheme() === 'dark'
          ? 'dark'
          : 'light').reference}
        system={schemeTheme(scheme(), colorScheme() === 'dark'
          ? 'dark'
          : 'light').system}
      >
        <ReactiveProbe />
      </app.Provider>
      <app.Provider
        reference={parent.reference()}
        system={parent.system()}
        components={overrideOn()
          ? {
              node: {
                title: { fontWeight: 700 },
              },
            }
          : null}
      >
        <ToggleProbe />
      </app.Provider>
      <Button testID="fx-next-source" label="next source" onPress={() => source.set(NEXT_SOURCE)} />
      <Button
        testID="fx-toggle-override"
        label="toggle override"
        onPress={() => overrideOn.set(!overrideOn())}
      />
    </View>
  )
}

function LazyPanel() {
  const md = useCompTokens<NodeContract>('node', NODE_TOKENS)
  const report = signal('lazy pending')
  const probe = () => {
    lazyCalls = 0
    const before = lazyCalls
    const node = md.lazyObj
    const field = md.lazyObj.primary
    const afterAccess = lazyCalls
    const value = field()
    const afterCall = lazyCalls
    report.set(
      `lazy ${before}/${afterAccess}/${afterCall} ${value !== undefined} ${
        node === md.lazyObj
          ? 'same'
          : 'diff'
      }`,
    )
  }
  return (
    <View class="flex-col">
      <Text testID="fx-lazy-report">{report()}</Text>
      <Button testID="fx-probe-lazy" label="probe lazy" onPress={probe} />
    </View>
  )
}

function IllegalPanel() {
  const md = useCompTokens<NodeContract>('node', NODE_TOKENS)
  const report = signal('bad pending')
  const probe = () => {
    // Path validity is a COMPILE-TIME concern: bypassing the types reaches an
    // undeclared component-token path, which is ABSENT (not an exception).
    const missing = (md as unknown as { missing: { container: () => unknown } }).missing
    report.set(`bad ${String(missing.container())}`)
  }
  return (
    <View class="flex-col">
      <Text testID="fx-bad-report">{report()}</Text>
      <Button testID="fx-probe-bad" label="probe bad" onPress={probe} />
    </View>
  )
}

/** A provider with nothing of its own: it re-provides the enclosing layers. */
function InheritNode(props: { prefix: string }) {
  const parent = useMaterialThemeSource()
  return (
    <MaterialThemeProvider
      reference={parent.reference()}
      system={parent.system()}
      components={parent.components()}
    >
      <RegisteredProbe prefix={props.prefix} />
    </MaterialThemeProvider>
  )
}

/** The outer scheme's subtree: each nearer provider reads its layers. */
function SchemeBranch() {
  const parent = useMaterialThemeSource()
  return (
    <>
      <RegisteredProbe prefix="base" />

      <app.Provider
        reference={parent.reference()}
        system={parent.system()}
        components={TITLE_OVERRIDES.comp}
      >
        <RegisteredProbe prefix="ov" />
        <InheritNode prefix="inherit" />
        <app.Provider
          reference={materialRef}
          system={colorScheme() === 'dark'
            ? darkSys
            : lightSys}
        >
          <RegisteredProbe prefix="reset" />
        </app.Provider>
      </app.Provider>

      <MaterialThemeProvider
        reference={parent.reference()}
        system={extendSys(parent.system(), {
          color: { primary: SYS_OVERRIDE },
        })}
        components={parent.components()}
      >
        <RegisteredProbe prefix="sysov" />
      </MaterialThemeProvider>

      <PassedHost />
    </>
  )
}

function App() {
  return (
    <View class="flex-col gap-2">
      {/* No registration: the defaults still render through useCompTokens. */}
      <MaterialThemeProvider
        reference={schemeTheme(INNER, colorScheme() === 'dark'
          ? 'dark'
          : 'light').reference}
        system={schemeTheme(INNER, colorScheme() === 'dark'
          ? 'dark'
          : 'light').system}
      >
        <DefaultProbe />
      </MaterialThemeProvider>

      <app.Provider
        reference={schemeTheme(OUTER, colorScheme() === 'dark'
          ? 'dark'
          : 'light').reference}
        system={schemeTheme(OUTER, colorScheme() === 'dark'
          ? 'dark'
          : 'light').system}
      >
        <SchemeBranch />
      </app.Provider>

      <app.Provider
        reference={materialRef}
        system={colorScheme() === 'dark'
          ? darkSys
          : lightSys}
        components={ARRAY_OVERRIDES.comp}
      >
        <ArrayProbe />
      </app.Provider>

      <hudApp.Provider
        reference={materialRef}
        system={colorScheme() === 'dark'
          ? darkSys
          : lightSys}
      >
        <HudProbe prefix="hud default" />
      </hudApp.Provider>
      {/* `null` is an ASSIGNED value: it blocks inheritance for the subtree. */}
      <hudApp.Provider
        reference={materialRef}
        system={colorScheme() === 'dark'
          ? darkSys
          : lightSys}
        components={{
          hud: { hud: null },
        }}
      >
        <HudProbe prefix="hud null" />
      </hudApp.Provider>

      <ReactiveSection />
      <LazyPanel />
      <IllegalPanel />
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <App />
  </BaselineTheme>
))
