/**
 * Roving focus — the movement contract and the item-identity contract of
 * `foundation/roving-focus`.
 *
 * The module is behaviour-only (it never adds roles or labels), so its unit
 * surface is the index math: wrap vs clamp, disabled skipping, the "nothing
 * active yet" entry (forward → first enabled, backward → last), an empty
 * group, an all-disabled group and out-of-range inputs. The mounted group
 * behaviour (one Tab stop, arrows moving the keyboard focus, Home/End) is
 * pinned by the radio suite's keyboard walk; the identity contract below drives
 * the module itself with a re-orderable list and fake item refs, which is the
 * layer the DOM cannot be asked about headlessly.
 */

import { open } from 'nsh/test'
import { expect, test } from 'vitest'
import {
  rovingFirstIndex,
  rovingLastIndex,
  rovingNextIndex,
} from '../../src/foundation/roving-focus'

const FIXTURE = './tests/fixtures/roving-focus-identity.tsx'

/** A group's caption: `<prefix> active=… stop=… order=… focuses=… key=…` (the key is a diagnostic tail). */
function caption(app: { texts: () => string[] }, prefix: string): string {
  return app.texts().find(text => text.startsWith(`${prefix} `)) ?? ''
}

/** Waits for the group's caption to read `tail` (the rest, from `active=` on), then holds it. */
async function reads(
  app: { texts: () => string[], waitFor: (selector: string) => Promise<unknown> },
  prefix: string,
  tail: string,
) {
  await app.waitFor(`text:/^${prefix} ${tail}/`)
  expect(caption(app, prefix)).toContain(`${prefix} ${tail}`)
}

test('wrap: past either end comes back round', () => {
  expect(rovingNextIndex(2, 1, 3)).toBe(0)
  expect(rovingNextIndex(0, -1, 3)).toBe(2)
  // A single-item group wraps onto itself (the only enabled target).
  expect(rovingNextIndex(0, 1, 1)).toBe(0)
})

test('clamp: with wrap off a movement past the end has no target', () => {
  expect(rovingNextIndex(2, 1, 3, { wrap: false })).toBe(-1)
  expect(rovingNextIndex(0, -1, 3, { wrap: false })).toBe(-1)
  // Movement inside the group is unaffected by the flag.
  expect(rovingNextIndex(1, 1, 3, { wrap: false })).toBe(2)
  expect(rovingNextIndex(1, -1, 3, { wrap: false })).toBe(0)
})

test('disabled: movement skips every disabled item, in either direction', () => {
  const disabled = (index: number) => index === 1
  expect(rovingNextIndex(0, 1, 3, { disabled })).toBe(2)
  expect(rovingNextIndex(2, -1, 3, { disabled })).toBe(0)
  // Skipping across the wrap.
  expect(rovingNextIndex(2, 1, 3, {
    disabled: index => index === 0,
  })).toBe(1)
  // Disabled runs are crossed, not stopping the movement early.
  const middle = (index: number) => index === 1 || index === 2
  expect(rovingNextIndex(0, 1, 4, { disabled: middle })).toBe(3)
})

test('disabled: a group with one enabled item keeps the focus on it', () => {
  const disabled = (index: number) => index !== 2
  expect(rovingNextIndex(2, 1, 4, { disabled })).toBe(2)
  expect(rovingNextIndex(2, -1, 4, { disabled })).toBe(2)
})

test('no target: an empty or all-disabled group returns -1', () => {
  expect(rovingNextIndex(0, 1, 0)).toBe(-1)
  expect(rovingNextIndex(-1, -1, 0)).toBe(-1)
  expect(rovingNextIndex(0, 1, 3, {
    disabled: () => true,
  })).toBe(-1)
  expect(rovingNextIndex(1, -1, 3, {
    disabled: () => true,
  })).toBe(-1)
  expect(rovingNextIndex(0, 1, Number.NaN)).toBe(-1)
})

test('a group with nothing active enters at the end the movement comes from', () => {
  expect(rovingNextIndex(-1, 1, 5)).toBe(0)
  expect(rovingNextIndex(-1, -1, 5)).toBe(4)
  // Disabled ends are skipped on entry too.
  const disabled = (index: number) => index === 0 || index === 4
  expect(rovingNextIndex(-1, 1, 5, { disabled })).toBe(1)
  expect(rovingNextIndex(-1, -1, 5, { disabled })).toBe(3)
  // A stale/out-of-range position behaves like "nothing active".
  expect(rovingNextIndex(9, 1, 4)).toBe(0)
  expect(rovingNextIndex(9, -1, 4)).toBe(3)
})

test('home and end pick the first and last ENABLED item', () => {
  expect(rovingFirstIndex(4)).toBe(0)
  expect(rovingLastIndex(4)).toBe(3)
  const disabled = (index: number) => index === 0 || index === 3
  expect(rovingFirstIndex(4, { disabled })).toBe(1)
  expect(rovingLastIndex(4, { disabled })).toBe(2)
  // Empty and all-disabled groups have no end to reach.
  expect(rovingFirstIndex(0)).toBe(-1)
  expect(rovingLastIndex(0)).toBe(-1)
  expect(rovingFirstIndex(3, {
    disabled: () => true,
  })).toBe(-1)
  expect(rovingLastIndex(3, {
    disabled: () => true,
  })).toBe(-1)
})

/* ─── identity: the stop is the ITEM when the group declares `id` ─── */

test('identity: a keyed group keeps the stop on its item across a re-order', async () => {
  const app = await open(FIXTURE, { clock: {} })
  await app.press('id:keyed-move')
  await reads(app, 'keyed', 'active=1 stop=010 order=abc')
  // The first chip moves to the end: the SAME item stays the stop, at its new index.
  await app.press('id:keyed-rotate')
  await reads(app, 'keyed', 'active=0 stop=100 order=bca')
})

test('identity: the arrows and the node registry follow the item, not the position', async () => {
  const app = await open(FIXTURE, { clock: {} })
  await app.press('id:keyed-move')
  await app.press('id:keyed-rotate')
  // From b (now index 0) the next arrow reaches c — the item after it, not the node the slot held.
  await app.press('id:keyed-move')
  await reads(app, 'keyed', 'active=1 stop=010 order=bca')
  // `node(2)` is the ref of the item now at index 2 (a), registered when its row was built.
  await app.press('id:keyed-node-2')
  expect(caption(app, 'keyed')).toContain('focuses=b,c,a')
})

test('identity: a keyed row reports the identity it was built for', async () => {
  const app = await open(FIXTURE, { clock: {} })
  // row 1 was built for b; after the re-order it sits at index 0, where c now is.
  await app.press('id:keyed-rotate')
  await app.press('id:keyed-row-1')
  await reads(app, 'keyed', 'active=0 stop=100 order=bca')
})

test('identity: removing the active item stops resolving, and the stop re-seats when the focus leaves', async () => {
  const app = await open(FIXTURE, { clock: {} })
  await app.press('id:keyed-move')
  await app.press('id:keyed-remove')
  // The identity is gone: no stop at all until the focus leaves the group.
  await reads(app, 'keyed', 'active=-1 stop=000 order=ac')
  await app.press('id:keyed-blur')
  await reads(app, 'keyed', 'active=0 stop=100 order=ac')
})

test('identity: a group without id keeps the positional stop it always had', async () => {
  const app = await open(FIXTURE, { clock: {} })
  await app.press('id:plain-move')
  await reads(app, 'plain', 'active=1 stop=010 order=abc')
  // The stop stays on POSITION 1 — now another item, exactly today's behaviour.
  await app.press('id:plain-rotate')
  await reads(app, 'plain', 'active=1 stop=010 order=bca')
})
