/**
 * Direct `useCompTokens<Contract>(name, defaults)` — the one public API,
 * without a definition wrapper.
 *
 * EVIDENCE BOUNDARY: this suite pins the VALUES the direct API resolves
 * (literals, `sys` references, object fields, optional absence), the identity
 * rules (per-(source,name,defaults) cache, same-name distinct defaults staying
 * distinct, app and component trees being the same nodes), the reactive
 * behavior (a nearer override added later re-resolves), the required name
 * (first argument, no anonymous form, no old order), and the whole-object reads
 * (`md.sys.color()`, `md.ref.palette()`). It asserts through `app.texts()`,
 * i.e. through the same resolver the renderer runs; the pixel matrix stays with
 * the visual checks. No wall-clock benchmark is claimed here — only the lazy
 * evaluation counts pinned by token-node.spec.tsx.
 */

import type { TextStyle } from 'nsh'
import type { BaseTheme, ComponentDefaults, TokenNode, TokenTree } from '../../src/index'

import { open } from 'nsh/test'
import { describe, expect, test } from 'vitest'
import { createColorScheme, useCompTokens } from '../../src/index'

const FIXTURE = './packages/native-shell-material/tests/fixtures/comp-tokens-direct.tsx'
const INNER = createColorScheme('#ff0000')
const NEXT = createColorScheme('#00ff00')
const OUTER = createColorScheme('#6750a4')

/** The contract used by the fixture; mirrored for the compile-time checks. */
interface CardToken {
  paddingX: number | `${number}%`
  paddingY: number | `${number}%`
  backgroundColor: string
  accent: string
  title: { fontFamily: string, fontWeight: TextStyle['fontWeight'] }
  maybe?: { label: string }
}

/**
 * Compile-time only (never executed): the original request's form must type
 * without any wrapper, the public value types must survive the contract, and a
 * bad default must still be rejected.
 */
function typeOnly() {
  const tree = null as unknown as TokenTree<CardToken>
  const weight: TextStyle['fontWeight'] = tree.title.fontWeight()
  const passed: TokenNode<CardToken['title']> = tree.title
  // @ts-expect-error `nope` is not a token of this contract
  void tree.nope
  // @ts-expect-error an optional token's read may be absent
  const forced: { label: string } = tree.maybe()

  const DEFAULTS: ComponentDefaults<CardToken> = {
    paddingX: 8,
    paddingY: 8,
    backgroundColor: '#aaaaaa',
    accent: '#000000',
    title: { fontFamily: 'xxx', fontWeight: '500' },
  }
  // The one shape: name first (required), defaults second.
  const original = useCompTokens<CardToken>('card-inline', DEFAULTS)
  const pad: number | `${number}%` = original.paddingX()
  // @ts-expect-error the old (defaults, name) order is gone
  const oldOrder = useCompTokens<CardToken>(DEFAULTS, 'card')
  // @ts-expect-error the name is required
  const missingName = useCompTokens<CardToken>(DEFAULTS)

  // A literal, a reference and a whole-object default all fit the contract.
  const good: ComponentDefaults<CardToken> = {
    paddingX: 8,
    paddingY: 8,
    backgroundColor: '#aaaaaa',
    accent: (md: BaseTheme) => md.sys.color.primary,
    title: { fontFamily: 'xxx', fontWeight: '500' },
  }
  const badColor: ComponentDefaults<CardToken> = {
    paddingX: 8,
    paddingY: 8,
    // @ts-expect-error a color default cannot be a number
    backgroundColor: 12,
    accent: '#000000',
    title: { fontFamily: 'xxx', fontWeight: '500' },
  }
  const baked: ComponentDefaults<CardToken> = {
    paddingX: 8,
    paddingY: 8,
    backgroundColor: '#aaaaaa',
    // @ts-expect-error a reference returns a NODE; calling the token bakes a value
    accent: (md: BaseTheme) => md.sys.color.primary(),
    title: { fontFamily: 'xxx', fontWeight: '500' },
  }
  return [
    weight,
    passed,
    forced,
    pad,
    good,
    badColor,
    baked,
    oldOrder,
    missingName,
  ] as const
}

describe('useCompTokens: the direct defaults API', () => {
  test('a named defaults definition resolves literals and sys references in the nearest provider\'s theme', async () => {
    const app = await open(FIXTURE, { clock: {} })
    // The same unregistered name renders under two providers; the literal
    // values stay, the reference follows each provider's scheme.
    expect(app.texts()).toContain(`plain 8/12/#aaaaaa/${INNER.light.primary}`)
    expect(app.texts()).toContain(`plain 8/12/#aaaaaa/${NEXT.light.primary}`)
    const titleLine = app.texts().find(text => text.startsWith('plain title '))
    expect(titleLine?.startsWith('plain title 500/Direct Sans maybe undefined/none path comp.plain')).toBe(true)
    expect(app.texts()).toContain('plain passed 500/Direct Sans')
  })

  test('(scope, name, defaults) is the identity: repeated calls share one tree', async () => {
    const app = await open(FIXTURE, { clock: {} })
    expect(app.texts()).toContain('plain identity true true')
    // The path is the real comp.<name> address, never a synthetic one.
    const title = app.texts().find(text => text.startsWith('plain title '))
    expect(
      title !== undefined
      && title.includes(' path comp.plain')
      && title.endsWith('.title'),
    ).toBe(true)
  })

  test('inline defaults under distinct names are distinct definitions, never aliased', async () => {
    const app = await open(FIXTURE, { clock: {} })
    expect(app.texts()).toContain('inline 1/2')
    expect(app.texts()).toContain('literal 4/6/700/Literal Sans')
  })

  test('the required NAME is the comp.<name> override address', async () => {
    const app = await open(FIXTURE, { clock: {} })
    expect(app.texts()).toContain(`base 500/${OUTER.light.primary}/500`)
    // The component's own node and the registered theme's node are the SAME
    // cached node.
    expect(app.texts()).toContain('base identity true path comp.card.title')
    // An app override of ONE field merges into the object default.
    expect(app.texts()).toContain(`ov 700/${OUTER.light.primary}/700`)
    expect(app.texts()).toContain('ov identity true path comp.card.title')
  })

  test('a nearer provider\'s components added later re-resolve the same nodes', async () => {
    const app = await open(FIXTURE, { clock: {} })
    expect(app.texts()).toContain(`toggle 500/${NEXT.light.primary}/500`)
    await app.press('id:fx-direct-toggle')
    await app.waitFor(`text:toggle 700/${NEXT.light.primary}/700`)
    await app.press('id:fx-direct-toggle')
    await app.waitFor(`text:toggle 500/${NEXT.light.primary}/500`)
  })

  test('whole-object reads aggregate the same effective values', async () => {
    const app = await open(FIXTURE, { clock: {} })
    expect(app.texts()).toContain('group #123456/#654321/400 true keys true/true')
  })

  test('building and reaching nodes evaluates nothing; a call evaluates once', async () => {
    // A repeatable evaluation-count probe (100 builds + 100 child reaches),
    // not a wall-clock benchmark: this pins laziness, not speed.
    const app = await open(FIXTURE, { clock: {} })
    expect(app.texts()).toContain('lazy pending')
    await app.press('id:fx-direct-lazy')
    await app.waitFor('text:lazy 0/1 true')
  })

  test('the compile-time contract and name checks are enforced by nsh check', () => {
    expect(typeof typeOnly).toBe('function')
  })
})
