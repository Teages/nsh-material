/**
 * Roving focus — the pure movement contract of `foundation/roving-focus`.
 *
 * The module is behaviour-only (it never adds roles or labels), so its
 * unit surface is the index math: wrap vs clamp, disabled skipping, the
 * "nothing active yet" entry (forward → first enabled, backward → last),
 * an empty group, an all-disabled group and out-of-range inputs. The mounted
 * group behaviour (one Tab stop, arrows moving the keyboard focus, Home/End)
 * is pinned by the radio suite's keyboard walk.
 */

import { expect, test } from 'vitest'
import {
  rovingFirstIndex,
  rovingLastIndex,
  rovingNextIndex,
} from '../../src/foundation/roving-focus'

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
