/**
 * The search bar's pure placement math: the bounded and adaptive app-bar width
 * policies, the width budget for a measuring slot, and the alignment mapping.
 */

import { expect, test } from 'nsh/test'
import {
  SEARCH_BAR_ADAPTIVE_BREAKPOINT,
  SEARCH_BAR_ADAPTIVE_FRACTION,
  SEARCH_BAR_MAX_WIDTH,
  SEARCH_BAR_MIN_WIDTH,
  searchBarAdaptiveWidth,
  searchBarAlignmentJustify,
  searchBarAppBarWidth,
  searchBarBoundedWidth,
  searchBarWidthBudget,
} from '../../../src/components/search-bar/layout'

test('the clamp constants carry the androidx values', () => {
  expect(SEARCH_BAR_MIN_WIDTH).toBe(360)
  expect(SEARCH_BAR_MAX_WIDTH).toBe(720)
  expect(SEARCH_BAR_ADAPTIVE_BREAKPOINT).toBe(312)
  expect(SEARCH_BAR_ADAPTIVE_FRACTION).toBe(0.5)
})

test('width budget: the pill fills the slot after its margins, clamped to 360–720', () => {
  // A wide slot: margins stand and the pill stops at the 720 cap.
  expect(searchBarWidthBudget(1000, 24)).toEqual({ width: 720, margin: 24 })
  // A medium slot: the inner span is still above the floor and below the cap.
  expect(searchBarWidthBudget(600, 24)).toEqual({ width: 552, margin: 24 })
  // Below the floor: the pill keeps 360 and gives up margin down to 20 on each side.
  expect(searchBarWidthBudget(400, 24)).toEqual({ width: 360, margin: 20 })
  // A slot narrower than the floor: margin reaches zero and the pill overflows.
  expect(searchBarWidthBudget(300, 24)).toEqual({ width: 360, margin: 0 })
  // A non-positive slot falls back to the full width with its margin.
  expect(searchBarWidthBudget(0, 24)).toEqual({ width: '100%', margin: 24 })
  expect(searchBarWidthBudget(-10, 24)).toEqual({ width: '100%', margin: 24 })
})

test('bounded width: fills the span up to 720 and never exceeds a narrow host', () => {
  expect(searchBarBoundedWidth(0)).toBe(0)
  expect(searchBarBoundedWidth(-100)).toBe(0)
  expect(searchBarBoundedWidth(200)).toBe(200)
  expect(searchBarBoundedWidth(400)).toBe(400)
  expect(searchBarBoundedWidth(720)).toBe(720)
  expect(searchBarBoundedWidth(1000)).toBe(720)
})

test('adaptive width: fills up to 312, holds 312, then takes half the span, capped by maxWidth', () => {
  expect(searchBarAdaptiveWidth(0)).toBe(0)
  expect(searchBarAdaptiveWidth(-1)).toBe(0)
  expect(searchBarAdaptiveWidth(200)).toBe(200)
  expect(searchBarAdaptiveWidth(312)).toBe(312)
  // Above the breakpoint the target is max(312, round(span / 2)).
  expect(searchBarAdaptiveWidth(400)).toBe(312)
  expect(searchBarAdaptiveWidth(623)).toBe(312)
  expect(searchBarAdaptiveWidth(624)).toBe(312)
  expect(searchBarAdaptiveWidth(625)).toBe(313)
  expect(searchBarAdaptiveWidth(800)).toBe(400)
  expect(searchBarAdaptiveWidth(1000)).toBe(500)
  // A cap applies after the policy target, and stays within the span.
  expect(searchBarAdaptiveWidth(800, 400)).toBe(400)
  expect(searchBarAdaptiveWidth(800, 300)).toBe(300)
  expect(searchBarAdaptiveWidth(800, 512)).toBe(400)
  expect(searchBarAdaptiveWidth(200, 400)).toBe(200)
  expect(searchBarAdaptiveWidth(200, 150)).toBe(150)
})

test('adaptive width: a non-positive maxWidth is refused', () => {
  expect(() => searchBarAdaptiveWidth(800, 0)).toThrow(RangeError)
  expect(() => searchBarAdaptiveWidth(800, -1)).toThrow(RangeError)
  expect(() => searchBarAdaptiveWidth(0, 0)).toThrow(RangeError)
})

test('app bar width: bounded is the default and adaptive names the policy', () => {
  expect(searchBarAppBarWidth({ available: 1000 })).toBe(720)
  expect(searchBarAppBarWidth({ available: 400, mode: 'bounded' })).toBe(400)
  expect(searchBarAppBarWidth({ available: 800, mode: 'adaptive' })).toBe(400)
  expect(searchBarAppBarWidth({ available: 800, mode: 'adaptive', maxWidth: 320 })).toBe(320)
  expect(searchBarAppBarWidth({ available: 200, mode: 'adaptive' })).toBe(200)
  expect(searchBarAppBarWidth({ available: 0, mode: 'adaptive' })).toBe(0)
})

test('alignment maps to the flex justification, center by default', () => {
  expect(searchBarAlignmentJustify('start')).toBe('flex-start')
  expect(searchBarAlignmentJustify('center')).toBe('center')
  expect(searchBarAlignmentJustify('end')).toBe('flex-end')
  expect(searchBarAlignmentJustify()).toBe('center')
})
