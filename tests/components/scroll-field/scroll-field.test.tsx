// ---------------------------------------------------------------------------
// ScrollField (src/components/scroll-field/index.tsx) — the generic wrapping wheel.
// Layers: pure index/geometry pins, the token DEFINITION tree, the caller's
// imperative handle, the paired-field flows and the dynamic value through the
// fixture's own captions. The wheel's drag/tap/wrap and its disabled gate are
// driven through `playgrounds/scroll-field/` (`./scroll-field-playground.test.tsx`).
// The md.comp.scrollField color/typography rows are DECLARED in
// ./scroll-field/tokens.ts: their resolution — light, dark or themed — is the
// token core's contract (tests/foundation/component-tokens.test.tsx,
// material-theme.test.tsx) and their addresses are guarded by
// tests/foundation/token-naming.test.tsx.
// ---------------------------------------------------------------------------

import type { GestureResponderEvent } from 'nsh'
import type { ScrollFieldModel } from '../../../src/components/scroll-field/model'
import type { ScrollFieldWheel } from '../../../src/components/scroll-field/wheel'

import { signal } from 'nsh'
import { expect, open, test } from 'nsh/test'

import {
  normalizeScrollFieldIndex,
  scrollFieldIndexAfterDrag,
  scrollFieldRowTop,
  scrollFieldValueText,
  scrollFieldVisibleOffsets,
} from '../../../src/components/scroll-field'
import { createScrollFieldGesture } from '../../../src/components/scroll-field/gesture'

import { withAlpha } from '../../../src/foundation/style'
import { BASELINE_COLOR } from '../../../src/foundation/theme/baseline'

const round3 = (n: number): number => Math.round(n * 1000) / 1000

test('scroll field: index normalization wraps negative and overflowing values', () => {
  expect(normalizeScrollFieldIndex(3, 10)).toBe(3)
  expect(normalizeScrollFieldIndex(10, 10)).toBe(0)
  expect(normalizeScrollFieldIndex(-1, 10)).toBe(9)
  expect(normalizeScrollFieldIndex(-11, 10)).toBe(9)
  expect(normalizeScrollFieldIndex(undefined, 10)).toBe(0)
  expect(normalizeScrollFieldIndex(4, 0)).toBe(0)
})

test('scroll field: the spoken value composes the option with its range position', () => {
  expect(scrollFieldValueText('Hue', 0, 5)).toBe('Hue, 1 of 5')
  expect(scrollFieldValueText('', 4, 5)).toBe(', 5 of 5')
  // Out-of-range indices normalize exactly like the wheel.
  expect(scrollFieldValueText('X', 5, 5)).toBe('X, 1 of 5')
  expect(scrollFieldValueText('Only', 0, 1)).toBe('Only, 1 of 1')
  // Degenerate counts stay speakable (the component floors its own count).
  expect(scrollFieldValueText('Zero', 0, 0)).toBe('Zero, 1 of 1')
})

test('scroll field: a drag moves one row per item height and wraps at both ends', () => {
  // Positive delta = finger up = later options.
  expect(scrollFieldIndexAfterDrag(0, 52, 52, 10)).toBe(1)
  expect(scrollFieldIndexAfterDrag(0, 60, 52, 10)).toBe(1)
  expect(scrollFieldIndexAfterDrag(0, 104, 52, 10)).toBe(2)
  expect(scrollFieldIndexAfterDrag(9, 52, 52, 10)).toBe(0)
  expect(scrollFieldIndexAfterDrag(0, -52, 52, 10)).toBe(9)
  expect(scrollFieldIndexAfterDrag(3, 0, 52, 10)).toBe(3)
  // Garbage metrics resolve to the token item height.
  expect(scrollFieldIndexAfterDrag(0, 52, 0, 10)).toBe(1)
})

test('scroll field drag: a release that carries the final segment still settles', () => {
  const displayIndex = signal(0)
  const settled: number[] = []
  const model = {
    ripple: {
      touchProps: {
        onPressDown() {},
        onPressUp() {},
        onLayout() {},
      },
    },
    displayIndex,
    enabled: () => true,
    itemH: () => 52,
    count: () => 10,
    index: () => 0,
    focusField: () => {},
  } as unknown as ScrollFieldModel
  const wheel = {
    cancelAnimation: () => {},
    animateScrollToOption: (option: number) => {
      settled.push(option)
      return Promise.resolve(true)
    },
  } as unknown as ScrollFieldWheel
  const gesture = createScrollFieldGesture(model, wheel)
  const event = (locationY: number) =>
    ({ locationX: 0, locationY }) as GestureResponderEvent

  // A synthetic single-step drag can land its only displacement in the release
  // event: follow the release point before settling (60 / 52 rounds to one row).
  gesture.onResponderGrant(event(100))
  gesture.onResponderRelease(event(40))
  expect(settled).toEqual([1])
  expect(round3(displayIndex())).toBe(round3(60 / 52))
})

test('scroll field: rows are centered on the box, and the visible window covers it', () => {
  // 120 box / 52 row: the selected row's top is (120 - 52) / 2 = 34.
  expect(scrollFieldRowTop(0, 52, 120)).toBe(34)
  expect(scrollFieldRowTop(1, 52, 120)).toBe(86)
  expect(round3(scrollFieldRowTop(-1, 52, 120))).toBe(-18)
  const offsets = scrollFieldVisibleOffsets(120, 52)
  expect(offsets).toContain(0)
  expect(offsets).toContain(-3)
  expect(offsets).toContain(3)
  expect(offsets[0]).toBeLessThan(0)
  expect(offsets[offsets.length - 1]).toBeGreaterThan(0)
})

test('theme: the mounted field resolves container/content/selected and the 0.38 disabled rows', async () => {
  const app = await open('../../fixtures/scroll-field.tsx', { clock: {} })
  await app.waitFor('id:sf-colors')
  const light: Record<string, string> = BASELINE_COLOR.light
  /** The role's value as the component paints it (the baseline hex form). */
  const tokenHex = (name: string): string => light[name].toLowerCase()
  const container = tokenHex('surfaceContainerLowest')
  const content = tokenHex('outline')
  const selected = tokenHex('onSurface')
  const text = app.texts().find(entry => entry.startsWith('container:')) ?? ''
  expect(text).toContain(`container:${container}`)
  expect(text).toContain(`content:${content}`)
  expect(text).toContain(`selected:${selected}`)
  expect(text).toContain(`disabledContainer:${withAlpha(container, 0.38)}`)
  expect(text).toContain(`disabledContent:${withAlpha(selected, 0.38)}`)
})

test('a11y: the wheel is ONE adjustable element and its rows are touch-only', async () => {
  const app = await open('../../fixtures/scroll-field.tsx', { clock: {} })
  // androidx puts every semantic on the pager (`clearAndSetSemantics`) and
  // makes the items unfocusable (ScrollField.kt:264-312): the field is a
  // single adjustable element named by the caller.
  expect(app.count('role:adjustable[Basic value 0 to 9]')).toBe(1)
  // A rendered row no longer names an element of its own (it used to be a
  // `role="button"` with the option's label); the wheel speaks through its
  // value instead.
  expect(app.count('label:4')).toBe(0)
  expect(app.count('role:button[4]')).toBe(0)
  // …while a TOUCH press on that row still selects it.
  await app.press('id:sf-basic-4')
  await app.waitFor('text:basic:4')
})

test('keyboard: Tab reaches the wheel, the arrows step it, and only the focused field moves', async () => {
  // Keyboard focus needs a platform with Tab traversal (macOS here).
  const app = await open('../../fixtures/scroll-field.tsx', { clock: {}, platform: 'macos' })
  expect(app.texts()).toContain('basic:3')
  expect(app.texts()).toContain('wrap:4')
  // androidx `.focusable(enabled)` (ScrollField.kt:264-300): the field is a
  // Tab stop — the rows are not — so the first Tab lands on the first wheel.
  await app.keyboard.press('tab')
  await app.keyboard.press('down')
  await app.waitFor('text:basic:4')
  // The arrow binding is scoped to the FOCUSED field: the next wheel, mounted
  // on the same screen, keeps its value.
  expect(app.texts()).toContain('wrap:4')
  await app.keyboard.press('up')
  await app.waitFor('text:basic:3')
  // And it steps down again (the wrap itself is the pure normalizer's test).
  await app.keyboard.press('up')
  await app.waitFor('text:basic:2')
})

test('scroll field interaction: hour/minute and value/unit fields report through onChange', async () => {
  const app = await open('../../fixtures/scroll-field.tsx', { clock: {} })
  await app.waitFor('id:sf-hour')
  expect(app.texts()).toContain('09:30')
  await app.drag('id:sf-hour', { y: -60 })
  expect(app.texts()).toContain('10:30')
  await app.drag('id:sf-minute', { y: -60 })
  expect(app.texts()).toContain('10:31')
  expect(app.texts()).toContain('5 g')
  await app.drag('id:sf-unit', { y: -60 })
  expect(app.texts()).toContain('5 kg')
  await app.press('id:sf-value-4')
  expect(app.texts()).toContain('4 kg')
})

test('scroll field interaction: a controlled value change re-renders the mounted wheel', async () => {
  const app = await open('../../fixtures/scroll-field.tsx', { clock: {} })
  await app.waitFor('id:sf-dynamic')
  expect(app.texts()).toContain('dynamic:2')
  await app.press('id:sf-dynamic-set')
  expect(app.texts()).toContain('dynamic:8')
})

/* ─── R25: imperative handle (ScrollFieldState) ─── */

test('handle: instant scrollToOption commits the requested option through onValueChange', async () => {
  const app = await open('../../fixtures/scroll-field.tsx', { clock: {} })
  expect(app.texts()).toContain('api:3 commits:0')
  await app.press('id:sf-api-instant')
  await app.waitFor('text:api:7 commits:1')
})

test('handle: animateScrollToOption travels and commits its target exactly once', async () => {
  const app = await open('../../fixtures/scroll-field.tsx', { clock: {} })
  await app.press('id:sf-api-animate')
  // `app.press` waits through the animation's quiet window, so the final
  // value alone would also pass for a synchronous jump. The fixture's
  // start→commit timestamps prove the commit happened after real animated
  // travel (0ms would be a synchronous implementation).
  await app.waitFor('text:api:8 commits:1')
  const elapsed = app.texts().find(text => text.startsWith('api-ms:')) ?? 'api-ms:0'
  expect(Number(elapsed.slice('api-ms:'.length))).toBeGreaterThan(0)
})

test('handle: reduced motion lands the animated target at once', async () => {
  const app = await open('../../fixtures/scroll-field.tsx', { clock: {}, reducedMotion: true })
  await app.press('id:sf-api-animate')
  await app.clock!.runFor(50)
  await app.waitFor('text:api:8 commits:1')
})

test('handle: a controlled value change mid-flight cancels the animation without a late commit', async () => {
  const app = await open('../../fixtures/scroll-field.tsx', { clock: {} })
  await app.press('id:sf-api-interrupt')
  await app.clock!.runFor(1600)
  expect(app.texts()).toContain('api:2 commits:0')
})
