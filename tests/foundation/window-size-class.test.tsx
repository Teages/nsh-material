/**
 * Window size classes — the five MD3 classes the hub's breakpoint table names: the pure
 * classification at and around every breakpoint, and the reactive read of the window's own
 * class through the public barrel.
 *
 * The barrel's export of the interaction primitives it was missing (`createRipple`,
 * `rovingFocus`, `ModalSurface` + `modalDismissScope`, `FocusTrapSentinel`) is asserted here
 * once, as a public surface: what each does is its own suite's
 * (`tests/foundation/ripple.test.tsx`, `roving-focus.test.tsx`, and the modal families'
 * dismissal tests) and is not replayed.
 *
 * References:
 * - .agents/skills/material-design/references/foundations/layout/breakpoints/overview.md
 */

import type { Accessor, Component, Context } from 'nsh'
import type {
  ModalSurfaceProps,
  RippleApi,
  RovingFocus,
  RovingFocusOptions,
  WindowSizeClass,
} from '../../src'
import { expect, open, test } from 'nsh/test'
import * as publicApi from '../../src'
import { WINDOW_SIZE_BREAKPOINTS, windowSizeClass } from '../../src'

/**
 * The primitives as the barrel's OWN types describe them. The annotation is the type half of
 * the export check (a name that leaves the barrel, or changes shape, fails `nsh check` here);
 * the table's keys are what the runtime half walks.
 */
const PRIMITIVES: {
  createRipple: () => RippleApi
  rovingFocus: (options: RovingFocusOptions) => RovingFocus
  ModalSurface: Component<ModalSurfaceProps>
  modalDismissScope: Context<boolean>
  FocusTrapSentinel: Component<{ onFocus: () => void }>
  windowSizeClass: (width: number) => WindowSizeClass
  useWindowSizeClass: () => Accessor<WindowSizeClass>
} = publicApi

test('the public barrel exports the interaction primitives and the size class', () => {
  // Each name is on the public entry, and each function is one. (A context is an object:
  // read for the nearest value, with its `Provider`.)
  for (const name of Object.keys(PRIMITIVES) as (keyof typeof PRIMITIVES)[])
    expect(PRIMITIVES[name]).toBeDefined()
  expect(typeof PRIMITIVES.createRipple).toBe('function')
  expect(typeof PRIMITIVES.rovingFocus).toBe('function')
  expect(typeof PRIMITIVES.ModalSurface).toBe('function')
  expect(typeof PRIMITIVES.FocusTrapSentinel).toBe('function')
  expect(typeof PRIMITIVES.windowSizeClass).toBe('function')
  expect(typeof PRIMITIVES.useWindowSizeClass).toBe('function')
  expect(typeof PRIMITIVES.modalDismissScope.Provider).toBe('function')
})

test('the breakpoint table is the hub\'s: 600 / 840 / 1200 / 1600', () => {
  // overview.md: compact under 600, medium 600–839, expanded 840–1199, large 1200–1599,
  // extra-large 1600 and up.
  expect(WINDOW_SIZE_BREAKPOINTS).toEqual({
    medium: 600,
    expanded: 840,
    large: 1200,
    extraLarge: 1600,
  })
})

test('windowSizeClass: each class from its breakpoint up to the next one', () => {
  // The lowest width of every class…
  expect(windowSizeClass(0)).toBe('compact')
  expect(windowSizeClass(600)).toBe('medium')
  expect(windowSizeClass(840)).toBe('expanded')
  expect(windowSizeClass(1200)).toBe('large')
  expect(windowSizeClass(1600)).toBe('extraLarge')
  // …and the highest: one below the next breakpoint, the last open-ended.
  expect(windowSizeClass(599)).toBe('compact')
  expect(windowSizeClass(839)).toBe('medium')
  expect(windowSizeClass(1199)).toBe('expanded')
  expect(windowSizeClass(1599)).toBe('large')
  expect(windowSizeClass(2560)).toBe('extraLarge')
})

test('windowSizeClass: the breakpoints are inclusive, fractional widths compare, and an unknown width is the class that fits anywhere', () => {
  // The hub's classes are whole dp wide; a point width lands by comparison, not by rounding.
  expect(windowSizeClass(599.5)).toBe('compact')
  expect(windowSizeClass(600.5)).toBe('medium')
  expect(windowSizeClass(840.25)).toBe('expanded')
  // NaN compares with nothing: not "1600 and up" but the narrowest layout.
  expect(windowSizeClass(Number.NaN)).toBe('compact')
})

test('useWindowSizeClass: the accessor follows the window through every class, both ways', async () => {
  const app = await open('../fixtures/window-size-class.tsx', { clock: {}, width: 390 })
  const reads = (width: number, sizeClass: WindowSizeClass) => {
    expect(app.texts()).toContain(`width:${width}`)
    expect(app.texts()).toContain(sizeClass)
  }
  reads(390, 'compact')
  // Up through the four breakpoints…
  await app.setViewport(600, 844)
  reads(600, 'medium')
  await app.setViewport(840, 844)
  reads(840, 'expanded')
  await app.setViewport(1200, 900)
  reads(1200, 'large')
  await app.setViewport(1920, 1080)
  reads(1920, 'extraLarge')
  // …and back down in one resize: no class is sticky.
  await app.setViewport(390, 844)
  reads(390, 'compact')
  // The texts on screen are the two rows alone; the stale class left with the resize.
  expect(app.texts()).toHaveLength(2)
})
