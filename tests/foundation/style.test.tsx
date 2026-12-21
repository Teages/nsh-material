/**
 * Shadow style math in src/foundation/style.ts — the `box-shadow` parser and
 * the per-side penumbra reach it feeds (`shadowBleed`, `elevationBleed`,
 * `shadowBleedGrid`).
 *
 * Evidence boundary: these are headless assertions on the derived numbers.
 * `reach = spread + 1.5 * max(0, blur)`, each side is the max over outer
 * layers of `reach ± offset`, and the bleed rounds up to whole points; the
 * grid helper rounds a positive bleed up to the 4dp grid. Visual evidence
 * lives in the playgrounds/screenshots, not here.
 */

import { expect, test } from 'nsh/test'
import {
  elevationBleed,
  parseShadowLayers,
  shadowBleed,
  shadowBleedGrid,
  shadowWithColor,
} from '../../src/foundation/style'

const ZERO = {
  top: 0,
  right: 0,
  bottom: 0,
  left: 0,
  max: 0,
}

test('parseShadowLayers: null and unparseable strings yield an empty list', () => {
  expect(parseShadowLayers(null)).toEqual([])
  expect(parseShadowLayers('')).toEqual([])
  expect(parseShadowLayers('none')).toEqual([])
  expect(parseShadowLayers('garbage')).toEqual([])
  // Too few tokens (no colour) and too many tokens (two lengths of excess).
  expect(parseShadowLayers('0 0 0')).toEqual([])
  expect(parseShadowLayers('0 0 0 0 0 rgba(0,0,0,0.2)')).toEqual([])
  // Non-numeric geometry is dropped.
  expect(parseShadowLayers('0px auto 2px rgba(0,0,0,0.2)')).toEqual([])
})

test('parseShadowLayers: single layer with and without spread, and multi-layer with rgba commas', () => {
  expect(parseShadowLayers('0 1px 2px rgba(0,0,0,0.30)')).toEqual([
    {
      offsetX: 0,
      offsetY: 1,
      blur: 2,
      spread: 0,
      color: 'rgba(0,0,0,0.30)',
    },
  ])
  expect(parseShadowLayers('0 1px 3px 1px rgba(0,0,0,0.15)')).toEqual([
    {
      offsetX: 0,
      offsetY: 1,
      blur: 3,
      spread: 1,
      color: 'rgba(0,0,0,0.15)',
    },
  ])
  // The commas inside rgba(...) must not split the list.
  expect(parseShadowLayers('0 1px 2px rgba(0,0,0,0.30), 0 1px 3px 1px rgba(0,0,0,0.15)')).toEqual([
    {
      offsetX: 0,
      offsetY: 1,
      blur: 2,
      spread: 0,
      color: 'rgba(0,0,0,0.30)',
    },
    {
      offsetX: 0,
      offsetY: 1,
      blur: 3,
      spread: 1,
      color: 'rgba(0,0,0,0.15)',
    },
  ])
})

test('parseShadowLayers: shadowWithColor round-trips through the parser', () => {
  expect(
    parseShadowLayers(
      shadowWithColor(
        '0 4px 8px 3px rgba(0,0,0,0.15), 0 1px 3px rgba(0,0,0,0.30)',
        '#ff0000',
      ),
    ),
  ).toEqual([
    {
      offsetX: 0,
      offsetY: 4,
      blur: 8,
      spread: 3,
      color: 'rgba(255, 0, 0, 0.1500)',
    },
    {
      offsetX: 0,
      offsetY: 1,
      blur: 3,
      spread: 0,
      color: 'rgba(255, 0, 0, 0.3000)',
    },
  ])
})

test('parseShadowLayers: negative offset with a missing spread and a hex colour parses', () => {
  expect(parseShadowLayers('-2 3px 4px #000000')).toEqual([
    {
      offsetX: -2,
      offsetY: 3,
      blur: 4,
      spread: 0,
      color: '#000000',
    },
  ])
})

test('parseShadowLayers: inset layers are ignored while outer layers in the same list are kept', () => {
  expect(parseShadowLayers('inset 0 1px 2px rgba(0,0,0,0.2)')).toEqual([])
  expect(parseShadowLayers('inset 0 1px 2px rgba(0,0,0,0.2), 0 2px 4px rgba(0,0,0,0.15)')).toEqual([
    {
      offsetX: 0,
      offsetY: 2,
      blur: 4,
      spread: 0,
      color: 'rgba(0,0,0,0.15)',
    },
  ])
  // Case-insensitive keyword and an inset layer in the middle.
  expect(parseShadowLayers('0 1px 2px rgba(0,0,0,0.2), INSET 0 2px 4px rgba(0,0,0,0.2)')).toEqual([
    {
      offsetX: 0,
      offsetY: 1,
      blur: 2,
      spread: 0,
      color: 'rgba(0,0,0,0.2)',
    },
  ])
})

test('shadowBleed: null, none and inset-only shadows have zero bleed on every side', () => {
  expect(shadowBleed(null)).toEqual(ZERO)
  expect(shadowBleed('none')).toEqual(ZERO)
  expect(shadowBleed('inset 0 2px 4px rgba(0,0,0,0.2)')).toEqual(ZERO)
})

test('shadowBleed: single layer reach = spread + 1.5 * blur, rounded up per side', () => {
  // reach = 0 + 1.5 * 8 = 12; offsetY = 4 shifts the bottom outward and top inward.
  expect(shadowBleed('0 4px 8px rgba(0,0,0,0.2)')).toEqual({
    top: 8,
    right: 12,
    bottom: 16,
    left: 12,
    max: 16,
  })
  // reach = 1 + 1.5 * 8 = 13, offsetX = 2, offsetY = 4.
  expect(shadowBleed('2px 4px 8px 1px rgba(0,0,0,0.2)')).toEqual({
    top: 9,
    right: 15,
    bottom: 17,
    left: 11,
    max: 17,
  })
  // Negative offsets move the bleed to the top and left; reach = 1.5 * 4 = 6.
  expect(shadowBleed('-3px -5px 4px rgba(0,0,0,0.2)')).toEqual({
    top: 11,
    right: 3,
    bottom: 1,
    left: 9,
    max: 11,
  })
  // Fractional reach rounds up: 1.5 * 1 = 1.5 -> 2 on every side.
  expect(shadowBleed('0 0 1px rgba(0,0,0,0.2)')).toEqual({
    top: 2,
    right: 2,
    bottom: 2,
    left: 2,
    max: 2,
  })
  // Negative blur contributes no reach (max(0, blur)).
  expect(shadowBleed('0 0 -4px 3px rgba(0,0,0,0.2)')).toEqual({
    top: 3,
    right: 3,
    bottom: 3,
    left: 3,
    max: 3,
  })
})

test('shadowBleed: multi-layer takes the per-side max across layers', () => {
  // Each layer reaches a different horizontal side: the result is the union,
  // not the last layer.
  expect(shadowBleed('4px 0 0 0 rgba(0,0,0,0.2), -4px 0 0 0 rgba(0,0,0,0.2)')).toEqual({
    top: 0,
    right: 4,
    bottom: 0,
    left: 4,
    max: 4,
  })
  // Layer 1 (0 1 2 0): reach 3 -> top 2 / right 3 / bottom 4 / left 3.
  // Layer 2 (0 4 8 2): reach 14 -> top 10 / right 14 / bottom 18 / left 14.
  expect(shadowBleed('0 1px 2px rgba(0,0,0,0.30), 0 4px 8px 2px rgba(0,0,0,0.15)')).toEqual({
    top: 10,
    right: 14,
    bottom: 18,
    left: 14,
    max: 18,
  })
  // Layer 2 shifted up beats layer 1 on top while layer 1 keeps bottom.
  // Layer 1 (0 4 8 2): reach 14 -> top 10 / bottom 18. Layer 2 (0 -12 0 0): top 12.
  expect(shadowBleed('0 4px 8px 2px rgba(0,0,0,0.2), 0 -12px 0 0 rgba(0,0,0,0.2)')).toEqual({
    top: 12,
    right: 14,
    bottom: 18,
    left: 14,
    max: 18,
  })
})

test('elevationBleed: level0 is zero and levels 1..5 match the baked sys strings', () => {
  expect(elevationBleed('level0')).toEqual(ZERO)
  expect(elevationBleed('level1')).toEqual({
    top: 5,
    right: 6,
    bottom: 7,
    left: 6,
    max: 7,
  })
  expect(elevationBleed('level2')).toEqual({
    top: 9,
    right: 11,
    bottom: 13,
    left: 11,
    max: 13,
  })
  expect(elevationBleed('level3')).toEqual({
    top: 11,
    right: 15,
    bottom: 19,
    left: 15,
    max: 19,
  })
  expect(elevationBleed('level4')).toEqual({
    top: 13,
    right: 19,
    bottom: 25,
    left: 19,
    max: 25,
  })
  expect(elevationBleed('level5')).toEqual({
    top: 16,
    right: 24,
    bottom: 32,
    left: 24,
    max: 32,
  })
})

test('elevationBleed: bleed grows monotonically from level0 through level5', () => {
  const levels = [
    'level0',
    'level1',
    'level2',
    'level3',
    'level4',
    'level5',
  ] as const
  let previous = elevationBleed(levels[0])
  for (const level of levels.slice(1)) {
    const current = elevationBleed(level)
    expect(current.max).toBeGreaterThan(previous.max)
    expect(current.top).toBeGreaterThanOrEqual(previous.top)
    expect(current.right).toBeGreaterThanOrEqual(previous.right)
    expect(current.bottom).toBeGreaterThanOrEqual(previous.bottom)
    expect(current.left).toBeGreaterThanOrEqual(previous.left)
    previous = current
  }
})

test('shadowBleedGrid: non-positive bleed is 0 and positive bleed rounds up to the 4dp grid', () => {
  expect(shadowBleedGrid(0)).toBe(0)
  expect(shadowBleedGrid(-2)).toBe(0)
  expect(shadowBleedGrid(1)).toBe(4)
  expect(shadowBleedGrid(4)).toBe(4)
  expect(shadowBleedGrid(5)).toBe(8)
  expect(shadowBleedGrid(13)).toBe(16)
  expect(shadowBleedGrid(16)).toBe(16)
})

test('elevationBleed per level projected onto the 4dp grid matches the expected room', () => {
  expect(shadowBleedGrid(elevationBleed('level0').max)).toBe(0)
  expect(shadowBleedGrid(elevationBleed('level1').max)).toBe(8)
  expect(shadowBleedGrid(elevationBleed('level2').max)).toBe(16)
  expect(shadowBleedGrid(elevationBleed('level3').max)).toBe(20)
  expect(shadowBleedGrid(elevationBleed('level4').max)).toBe(28)
  expect(shadowBleedGrid(elevationBleed('level5').max)).toBe(32)
})
