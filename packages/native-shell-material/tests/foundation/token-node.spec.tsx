/**
 * Token nodes — the path-first value model behind every `md.*` layer.
 *
 * Two evidence surfaces:
 * - pure: `componentTokenTree(DEF, BASE, "name")` builds paths, metadata and literal
 *   defaults without an app (the default tree IS data);
 * - mounted: every VALUE assertion reads through the fixture, because a
 *   reference/derive resolves in a live theme only.
 *
 * Both shapes of a "missing token" are pinned: a tuple/array INDEX reads as a
 * node, and an undeclared COMPONENT path (a compile-time concern) reads
 * `undefined` when CALLED while building it stays inert.
 */

import type { AnimatedNode, ViewStyle } from 'nsh'
import type {
  ComponentDefaults,
  ComponentOverrides,
  TokenNode,
  TokenTree,
} from '../../src'

import { open } from 'nsh/test'
import { describe, expect, test } from 'vitest'
import { componentTokenTree, createColorScheme, createThemeSource, defineMaterialTheme, lightSys, materialRef, tokenPath } from '../../src'

/** The baseline layers the pure token reads resolve in (light appearance). */
const BASE = createThemeSource({ reference: materialRef, system: lightSys })

const FIXTURE = './packages/native-shell-material/tests/fixtures/token-node.tsx'
const ANIMATED_FIXTURE = './packages/native-shell-material/tests/fixtures/token-animated.tsx'
const INNER = createColorScheme('#ff0000')
const OUTER = createColorScheme('#6750a4')
const NEXT = createColorScheme('#00ff00')
const SYS_OVERRIDE = '#b00020'

/** A pure definition: literal defaults only, so it needs no mounted app. */
const PURE_TOKENS = {
  title: { fontFamily: 'Pure Sans', fontWeight: 500 },
  sizes: [16, 24, 32],
  tuple: [8, 12] as const,
  list: ['alpha', 'beta', 'gamma'],
  opt: { label: 'optional label' } as { label?: string },
  optEmpty: {} as { label?: string },
  names: { path: 'path-token', name: 'name-token', length: 7 },
}

const PURE_DEF_SNAPSHOT = JSON.stringify(PURE_TOKENS)
const pureTree = componentTokenTree(PURE_TOKENS, BASE, 'pure')

/**
 * A contract-first definition for the optional-field type assertions: an
 * OPTIONAL token and an optional FIELD of a required one.
 */
interface OptionalContract {
  opt: { label?: string }
  maybe?: { label: string }
}
const OPTIONAL_TOKENS: ComponentDefaults<OptionalContract> = {
  opt: { label: 'optional label' },
  maybe: { label: 'maybe label' },
}
const optionalTree = componentTokenTree(OPTIONAL_TOKENS, BASE, 'optional')

/**
 * The consumption-typed shape a native animation node must satisfy: it is a
 * VALUE in a `backgroundColor` slot (ColorValue | AnimatedNode), never a group
 * whose graph members are token paths, and `borderStartColor` (a static slot)
 * rejects it.
 */
interface AnimatedTypeContract {
  progress: AnimatedNode
  bg: NonNullable<ViewStyle['backgroundColor']>
  rule: NonNullable<ViewStyle['borderStartColor']>
}

/** Type-only: the contract/override/read trio must agree about native leaves. */
function animatedTypeOnly() {
  const tree = null as unknown as TokenTree<AnimatedTypeContract>
  // backgroundColor reads as ColorValue | AnimatedNode; borderStartColor as ColorValue.
  const bg: ViewStyle['backgroundColor'] = tree.bg()
  const rule: ViewStyle['borderStartColor'] = tree.rule()
  const progress: AnimatedNode = tree.progress()
  // @ts-expect-error a native node's graph members are not token paths
  void tree.progress.add
  // @ts-expect-error neither is `interpolate`
  void tree.progress.interpolate
  // @ts-expect-error borderStartColor has no animated form: the slot is static
  const badRule: NonNullable<ViewStyle['borderStartColor']> = null as AnimatedNode
  // An AnimatedNode CONTRACT is one default value, not a schema of its methods.
  const defaults: ComponentDefaults<AnimatedTypeContract> = {
    progress: null as unknown as AnimatedNode,
    bg: null as unknown as AnimatedNode,
    rule: '#000000',
  }
  // Overrides follow the same rule: whole node where animated, plain color where static.
  const ok: ComponentOverrides<{ anim: AnimatedTypeContract }> = {
    anim: {
      progress: null as unknown as AnimatedNode,
      bg: null as unknown as AnimatedNode,
      rule: '#ffffff',
    },
  }
  const bad: ComponentOverrides<{ anim: AnimatedTypeContract }> = {
    anim: {
      // @ts-expect-error the static slot's override rejects an AnimatedNode too
      rule: null as AnimatedNode,
    },
  }
  return [
    bg,
    rule,
    progress,
    badRule,
    defaults,
    ok,
    bad,
  ] as const
}

/** A type-only check: never executed, but `nsh check` reads every line. */
function typeOnly() {
  const tree = pureTree
  // @ts-expect-error a tuple declares only its own indexes
  void tree.tuple[2]
  // @ts-expect-error array methods are not token paths
  void tree.tuple.push
  // @ts-expect-error map is a method, not a child token
  void tree.tuple.map
  // An optional FIELD's node is a REQUIRED member (no `?.` to reach it), and
  // its VALUE is possibly undefined.
  const maybe: string | undefined = optionalTree.opt.label()
  // An optional TOKEN keeps its children (`NonMaybe`), and its reads are
  // possibly undefined too.
  const maybeToken: string | undefined = optionalTree.maybe.label()
  // @ts-expect-error `label` is optional, so its read may be absent
  const forced: string = optionalTree.opt.label()
  // A MISSING parent propagates into every child read: the field node exists,
  // the value carries `undefined`.
  const maybeObj = (node: TokenNode<{ weight: number } | undefined>) => {
    const weight: number | undefined = node.weight()
    // @ts-expect-error the parent may be absent, so the child read may be too
    const forcedWeight: number = node.weight()
    return [weight, forcedWeight] as const
  }
  // `null` is a real value, and it blocks the subtree the same way.
  const nullObj = (node: TokenNode<{ weight: number } | null>) => {
    const weight: number | undefined = node.weight()
    // @ts-expect-error a null parent means the child read may be absent
    const forcedWeight: number = node.weight()
    return [weight, forcedWeight] as const
  }
  return [
    maybe,
    maybeToken,
    forced,
    maybeObj,
    nullObj,
  ] as const
}

describe('token nodes: shape, identity and metadata', () => {
  test('scalars, objects, arrays and tuples read through their nodes', () => {
    expect(pureTree.title()).toEqual({ fontFamily: 'Pure Sans', fontWeight: 500 })
    expect(pureTree.title.fontWeight()).toBe(500)
    expect(pureTree.sizes()).toEqual([16, 24, 32])
    expect(pureTree.tuple()).toEqual([8, 12])
    expect(pureTree.list()).toEqual(['alpha', 'beta', 'gamma'])
    expect(pureTree.list()[1]).toBe('beta')
  })

  test('tuple and plain-array indexes read through their nodes', () => {
    // A tuple exposes only the indexes it declares; a plain array every index.
    expect(pureTree.tuple[0]()).toBe(8)
    expect(pureTree.tuple[1]()).toBe(12)
    expect(pureTree.list[1]()).toBe('beta')
    // The aggregate and the index read one value, not two.
    expect(pureTree.tuple()[0]).toBe(pureTree.tuple[0]())
  })

  test('an object is BOTH a group and a value (one resolver, two readings)', () => {
    const title = pureTree.title()
    expect(title.fontWeight).toBe(pureTree.title.fontWeight())
    expect(title.fontFamily).toBe(pureTree.title.fontFamily())
    // An absent optional field reads as undefined instead of throwing.
    expect(pureTree.optEmpty.label?.()).toBe(undefined)
    expect(pureTree.opt.label?.()).toBe('optional label')
  })

  test('nodes are cached per path and tokenPath is the final long path', () => {
    expect(Object.is(pureTree.title, pureTree.title)).toBe(true)
    expect(Object.is(pureTree.title.fontWeight, pureTree.title.fontWeight)).toBe(true)
    expect(tokenPath(pureTree.title)).toBe('comp.pure.title')
    expect(tokenPath(pureTree.title.fontWeight)).toBe('comp.pure.title.fontWeight')
    expect(tokenPath(pureTree.names.path)).toBe('comp.pure.names.path')
  })

  test('fields named path/name/length stay tokens, not metadata', () => {
    expect(pureTree.names.path()).toBe('path-token')
    expect(pureTree.names.name()).toBe('name-token')
    expect(pureTree.names.length()).toBe(7)
    expect(tokenPath(pureTree.names.path)).toBe('comp.pure.names.path')
  })

  test('reading an object does not mutate the definition', () => {
    const before = JSON.stringify(PURE_TOKENS)
    expect(before).toBe(PURE_DEF_SNAPSHOT)
    pureTree.title()
    pureTree.title.fontWeight()
    pureTree.names()
    expect(JSON.stringify(PURE_TOKENS)).toBe(before)
  })

  test('array/tuple methods are not exposed at the type level', () => {
    // The body is checked by `nsh check`; this keeps the function referenced.
    expect(typeof typeOnly).toBe('function')
  })

  test('a registered theme exposes md.comp.<name> in its type', () => {
    // eslint-disable-next-line unused-imports/no-unused-vars -- used only in the type-level assertion below
    const app = defineMaterialTheme({
      comp: { pure: PURE_TOKENS },
    })
    type Theme = ReturnType<typeof app.useTheme>
    const read = (theme: Theme) => theme.comp.pure.title.fontWeight()
    // Compile-time only: a never-registered namespace is not a token.
    const wrong = (theme: Theme) => {
      // @ts-expect-error `missing` is not registered
      // eslint-disable-next-line ts/no-unused-expressions -- type-level assertion
      theme.comp.missing.title
    }
    expect(typeof read).toBe('function')
    expect(typeof wrong).toBe('function')
  })
})

describe('token nodes: native animation leaves', () => {
  test('the contract/override/read trio keeps a native object a leaf', () => {
    // Compile-time only (the body is checked by `nsh check`).
    expect(typeof animatedTypeOnly).toBe('function')
  })

  test('a native node default, derivation, override and object field keep identity', async () => {
    const app = await open(ANIMATED_FIXTURE, { clock: {} })
    // The literal default, the derive(...) default and the object's animated
    // FIELD all read back as the SAME object — never an aggregated `{__av}`
    // record, never a copied/rebuilt node.
    expect(app.texts()).toContain('shape true/true/true/true/Overridden group')
    // The app override replaces the whole token with the native object, leaves
    // the static `rule` out of it, and a partial object override keeps the
    // default's animated field.
    expect(app.texts()).toContain('override true/#857370/true/Overridden group')
    // A real component family's token (Divider.color) carries the same node.
    expect(app.texts()).toContain('library true')
  })

  test('nsh consumes the animated token value directly, frame by frame', async () => {
    const app = await open(ANIMATED_FIXTURE, { clock: {} })
    // The mount accepted the token's AnimatedNode in both slots and the static
    // sibling still reads through spanStyle (the headless base style for an
    // animated color is documented in the fixture).
    expect(app.spanStyle('id:fx-anim-static >> text:fx-anim-static').color).toBe('#ff0000ff')
    expect(app.spanStyle('id:fx-anim-tint >> text:fx-anim-tint').color).toBe('#000000ff')
    // The SAME native graph the token handed the style advances under the
    // manual clock: nsh's getValue() samples it at two frames.
    const first = Number(app.texts().find(text => text.startsWith('frame '))?.slice(6))
    expect(first).toBeGreaterThan(0.3)
    expect(first).toBeLessThan(0.7)
    await app.clock!.runFor(600)
    await app.waitUntil(() => app.texts().includes('frame 1.00'))
    expect(app.texts()).toContain('frame 1.00')
  })
})

describe('token nodes: mounted values', () => {
  test('an unregistered component renders its defaults through useCompTokens', async () => {
    const app = await open(FIXTURE, { clock: {} })
    expect(app.texts()).toContain('unreg a 500/Fixture Sans/500/Fixture Sans/normal')
    expect(app.texts()).toContain('unreg b sizes 16,24,32 tuple 8,12 list alpha,beta,gamma')
    expect(app.texts()).toContain(
      `unreg c opt optional label/none ref ${INNER.light.primary} obj ${INNER.light.primary}/${INNER.light.secondary}`,
    )
    expect(app.texts()).toContain(
      `unreg d derived derived ${INNER.light.primary}/${INNER.light.primary}/${INNER.light.secondary} names path-token/name-token/7 path comp.node.names.path`,
    )
    expect(app.texts()).toContain('unreg e true comp.node.title stable true')
  })

  test('registration exposes md.comp.<name> and reads the same defaults', async () => {
    const app = await open(FIXTURE, { clock: {} })
    expect(app.texts()).toContain(
      `base 500/500/Fixture Sans/normal path comp.node.title/true ref ${OUTER.light.primary}/${OUTER.light.primary} stable true`,
    )
  })

  test('an override merges field by field, and the object read agrees', async () => {
    const app = await open(FIXTURE, { clock: {} })
    expect(app.texts()).toContain(
      `ov 700/700/Fixture Sans/italic path comp.node.title/true ref ${OUTER.light.primary}/${OUTER.light.primary} stable true`,
    )
    // A provider with nothing of its own inherits the whole assignment.
    expect(app.texts()).toContain(
      `inherit 700/700/Fixture Sans/italic path comp.node.title/true ref ${OUTER.light.primary}/${OUTER.light.primary} stable true`,
    )
    // A provider that re-provides the BASELINE layers reads them: nothing is
    // inherited from the provider above it.
    const reset = app.texts().find(text => text.startsWith('reset '))
    expect(
      reset?.startsWith('reset 500/500/Fixture Sans/normal path comp.node.title/true ref '),
    ).toBe(true)
    expect(reset?.endsWith(' stable true')).toBe(true)
  })

  test('a null ancestor override blocks every child read', async () => {
    const app = await open(FIXTURE, { clock: {} })
    // `null` is an assigned value, not "no override": the object is REPLACED,
    // so the field below it reads undefined instead of inheriting 500.
    expect(app.texts()).toContain('hud default {"weight":500}/500')
    expect(app.texts()).toContain('hud null null/undefined')
  })

  test('an array override replaces the whole value, not one index', async () => {
    const app = await open(FIXTURE, { clock: {} })
    // tuple [99, 98]: index 0 reads the replacement; list ["solo"]: index 1 is
    // GONE (the default's "beta" must not resurface through the replaced array).
    expect(app.texts()).toContain('array 99,98/99/undefined list solo')
  })

  test('references and derives resolve in the theme they are read in, subpaths included', async () => {
    const app = await open(FIXTURE, { clock: {} })
    expect(app.texts()).toContain(
      `sysov 500/500/Fixture Sans/normal path comp.node.title/true ref ${SYS_OVERRIDE}/${SYS_OVERRIDE} stable true`,
    )
  })

  test('a node passed down keeps the theme source it was bound to', async () => {
    const app = await open(FIXTURE, { clock: {} })
    expect(app.texts()).toContain(`passed outer ${OUTER.light.primary}`)
    // The child provider overrides primary; the passed node does not rebind.
    expect(app.texts()).toContain(`passed nested ${OUTER.light.primary}`)
    // A fresh node under that child provider does see it.
    expect(app.texts()).toContain(`fresh nested ${SYS_OVERRIDE}`)
  })

  test('an outer value change re-resolves previously read nodes', async () => {
    const app = await open(FIXTURE, { clock: {} })
    expect(app.texts()).toContain(`reactive ${OUTER.light.primary}/${OUTER.light.primary}`)
    await app.press('id:fx-next-source')
    await app.waitFor(`text:reactive ${NEXT.light.primary}/${NEXT.light.primary}`)
  })

  test('adding and removing a nearer override re-resolves in place', async () => {
    const app = await open(FIXTURE, { clock: {} })
    expect(app.texts()).toContain('toggle 500')
    await app.press('id:fx-toggle-override')
    await app.waitFor('text:toggle 700')
    await app.press('id:fx-toggle-override')
    await app.waitFor('text:toggle 500')
  })

  test('building and reaching nodes does not resolve; calling does', async () => {
    const app = await open(FIXTURE, { clock: {} })
    expect(app.texts()).toContain('lazy pending')
    await app.press('id:fx-probe-lazy')
    await app.waitFor('text:lazy 0/0/1 true same')
  })

  test('an undeclared component token path is ABSENT, not an error', async () => {
    // Path validity is TypeScript's job: a path that bypasses the types is not
    // a declared token, so its value is absent. Building stays inert.
    const missing = (pureTree as unknown as { missing: { container: () => unknown } }).missing
    expect(typeof missing.container).toBe('function')
    expect(missing.container()).toBe(undefined)

    const app = await open(FIXTURE, { clock: {} })
    expect(app.texts()).toContain('bad pending')
    await app.press('id:fx-probe-bad')
    await app.waitFor('text:bad undefined')
  })
})
