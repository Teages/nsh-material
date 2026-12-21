// ---------------------------------------------------------------------------
// ScrollField (src/components/scroll-field/index.tsx) — the generic wheel, looping or finite.
// Layers: pure index/geometry pins (wrapping and clamping, the release target,
// the row window, the selection a row travels through, the colour/type blend,
// the default text reader, the size rule), the drag layer's fling and finite
// ends, the token DEFINITION tree, the caller's imperative handle, the paired
// fields, the unknobbed row slot and the dynamic value through the fixture's
// own captions. The wheel's drag/tap/wrap, its ends, its fling and its
// disabled gate are driven through `playgrounds/scroll-field/`
// (`./scroll-field-playground.test.tsx`); the keyboard and the paired text
// entry are `./scroll-field-input.test.tsx`'s. The md.comp.scrollField
// color/typography rows are DECLARED in ./scroll-field/tokens.ts: their
// resolution — light, dark or themed — is the token core's contract
// (tests/foundation/component-tokens.test.tsx, material-theme.test.tsx) and
// their addresses are guarded by tests/foundation/token-naming.test.tsx.
// ---------------------------------------------------------------------------

import type { GestureResponderEvent } from 'nsh'
import type { ScrollFieldProps } from '../../../src/components/scroll-field'
import type { ScrollFieldColors } from '../../../src/components/scroll-field/data'
import type { ScrollFieldModel } from '../../../src/components/scroll-field/model'
import type { ScrollFieldWheel } from '../../../src/components/scroll-field/wheel'
import type { SpringPreset } from '../../../src/foundation/motion'
import type { RippleApi } from '../../../src/foundation/ripple'

import { signal } from 'nsh'
import { expect, open, test } from 'nsh/test'
import {
  clampScrollFieldIndex,
  normalizeScrollFieldIndex,
  SCROLL_FIELD_TOKEN_NAME,
  SCROLL_FIELD_TOKENS,
  scrollFieldFieldWidth,
  scrollFieldIndexAfterDrag,
  scrollFieldIndexOf,
  scrollFieldLerpColor,
  scrollFieldMinWidth,
  scrollFieldPageSize,
  scrollFieldReleaseTarget,
  scrollFieldRowColor,
  scrollFieldRowTextStyle,
  scrollFieldRowTop,
  scrollFieldRowWindow,
  scrollFieldSelection,
  scrollFieldValueText,
  scrollFieldVisibleOffsets,
} from '../../../src/components/scroll-field'
import { createScrollFieldGesture } from '../../../src/components/scroll-field/gesture'
import { createScrollFieldModel } from '../../../src/components/scroll-field/model'
import { withAlpha } from '../../../src/foundation/style'
import { BASELINE_COLOR, lightSys, materialRef } from '../../../src/foundation/theme/baseline'
import { componentTokenTree } from '../../../src/foundation/token/component-tokens'
import { createThemeSource, themeOf } from '../../../src/foundation/token/material-theme'
import { typeStyleFrom } from '../../../src/foundation/token/read'

const FIXTURE = '../../fixtures/scroll-field.tsx'

const round3 = (n: number): number => Math.round(n * 1000) / 1000

/** The baseline theme, read without mounting anything: what the pure resolvers take. */
const THEME = createThemeSource({ reference: materialRef, system: lightSys })

/* ─── index math: looping wraps, finite clamps ─── */

test('scroll field: index normalization wraps negative and overflowing values', () => {
  expect(normalizeScrollFieldIndex(3, 10)).toBe(3)
  expect(normalizeScrollFieldIndex(10, 10)).toBe(0)
  expect(normalizeScrollFieldIndex(-1, 10)).toBe(9)
  expect(normalizeScrollFieldIndex(-11, 10)).toBe(9)
  expect(normalizeScrollFieldIndex(undefined, 10)).toBe(0)
  expect(normalizeScrollFieldIndex(4, 0)).toBe(0)
})

test('scroll field: a finite list clamps an index to its ends, where a looping one wraps it', () => {
  expect(clampScrollFieldIndex(3, 10)).toBe(3)
  expect(clampScrollFieldIndex(10, 10)).toBe(9)
  expect(clampScrollFieldIndex(-1, 10)).toBe(0)
  expect(clampScrollFieldIndex(3.9, 10)).toBe(3)
  expect(clampScrollFieldIndex(Number.NaN, 10)).toBe(0)
  expect(clampScrollFieldIndex(undefined, 10)).toBe(0)
  expect(clampScrollFieldIndex(5, 0)).toBe(0)
  const requests: Array<[number | undefined, number]> = [
    [3, 10],
    [10, 10],
    [-1, 10],
    [undefined, 10],
    [4, 0],
  ]
  for (const [value, count] of requests) {
    expect(scrollFieldIndexOf(value, count, true)).toBe(normalizeScrollFieldIndex(value, count))
    expect(scrollFieldIndexOf(value, count, false)).toBe(clampScrollFieldIndex(value, count))
  }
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

test('scroll field: the same drag stops at a finite list\'s first or last option', () => {
  expect(scrollFieldIndexAfterDrag(9, 52, 52, 10, false)).toBe(9)
  expect(scrollFieldIndexAfterDrag(9, 520, 52, 10, false)).toBe(9)
  expect(scrollFieldIndexAfterDrag(0, -52, 52, 10, false)).toBe(0)
  expect(scrollFieldIndexAfterDrag(9, -52, 52, 10, false)).toBe(8)
  expect(scrollFieldIndexAfterDrag(0, 52, 52, 10, false)).toBe(1)
  // Garbage metrics still resolve to the token item height.
  expect(scrollFieldIndexAfterDrag(8, 52, 0, 10, false)).toBe(9)
})

/* ─── the drag layer ─── */

/** A model with only what the drag layer reads; `extra` overrides any of it. */
function dragModel(extra: Record<string, unknown> = {}): ScrollFieldModel {
  return {
    ripple: {
      touchProps: {
        onPressDown() {},
        onPressUp() {},
        onLayout() {},
      },
    },
    displayIndex: signal(0),
    enabled: () => true,
    itemH: () => 52,
    count: () => 10,
    index: () => 0,
    looping: () => true,
    flingItems: () => 0,
    focusField: () => {},
    ...extra,
  } as unknown as ScrollFieldModel
}

/** A wheel that records the option each request lands on. */
function recordingWheel(settled: number[]): ScrollFieldWheel {
  return {
    cancelAnimation: () => {},
    animateScrollToOption: (option: number) => {
      settled.push(option)
      return Promise.resolve(true)
    },
  } as unknown as ScrollFieldWheel
}

/** A touch at `locationY` that the device stamped at `timestamp` ms. */
function stamped(locationY: number, timestamp?: number): GestureResponderEvent {
  return ({ locationX: 0, locationY, timestamp }) as GestureResponderEvent
}

test('scroll field drag: a release that carries the final segment still settles', () => {
  const displayIndex = signal(0)
  const settled: number[] = []
  const model = dragModel({ displayIndex })
  const gesture = createScrollFieldGesture(model, recordingWheel(settled))
  const event = (locationY: number) =>
    ({ locationX: 0, locationY }) as GestureResponderEvent

  // A synthetic single-step drag can land its only displacement in the release
  // event: follow the release point before settling (60 / 52 rounds to one row).
  gesture.onResponderGrant(event(100))
  gesture.onResponderRelease(event(40))
  expect(settled).toEqual([1])
  expect(round3(displayIndex())).toBe(round3(60 / 52))
})

test('scroll field fling: a release that lifts while the finger moves carries on, no further than its limit', () => {
  // The finger sweeps 26pt up in 50ms (10 rows a second) and lifts half a row along.
  const sweep = (limit: number) => {
    const settled: number[] = []
    const displayIndex = signal(0)
    const gesture = createScrollFieldGesture(
      dragModel({
        displayIndex,
        flingItems: () => limit,
      }),
      recordingWheel(settled),
    )
    gesture.onResponderGrant(stamped(100, 0))
    gesture.onResponderMove(stamped(90, 16))
    gesture.onResponderMove(stamped(80, 32))
    gesture.onResponderRelease(stamped(74, 50))
    return {
      settled,
      position: displayIndex(),
    }
  }
  // Without a fling the release settles on the row it is over (half a row rounds up).
  expect(sweep(0).settled).toEqual([1])
  // A fling of one reaches the next option past that row; of three, the third.
  expect(sweep(1).settled).toEqual([2])
  expect(sweep(3).settled).toEqual([3])
  expect(sweep(3).position).toBe(0.5)
  // A limit under one, or one the caller left unfitted, is no fling.
  expect(sweep(-1).settled).toEqual([1])
  expect(sweep(Number.NaN).settled).toEqual([1])
})

test('scroll field fling: a finger that rested before lifting, or a gesture the system took, carries nothing', () => {
  const rested: number[] = []
  const held = createScrollFieldGesture(dragModel({
    flingItems: () => 3,
  }), recordingWheel(rested))
  held.onResponderGrant(stamped(100, 0))
  held.onResponderMove(stamped(80, 16))
  // …the finger waits a moment where it is…
  held.onResponderRelease(stamped(80, 400))
  expect(rested).toEqual([0])

  const taken: number[] = []
  const cancelled = createScrollFieldGesture(dragModel({
    flingItems: () => 3,
  }), recordingWheel(taken))
  cancelled.onResponderGrant(stamped(100, 0))
  cancelled.onResponderMove(stamped(60, 16))
  // The release never came: a scroll view or a system gesture took the touches.
  cancelled.onResponderTerminate(stamped(60, 32))
  expect(taken).toEqual([1])
})

test('scroll field finite drag: the wheel follows the finger only as far as the list goes', () => {
  const settled: number[] = []
  const displayIndex = signal(4)
  const gesture = createScrollFieldGesture(
    dragModel({
      displayIndex,
      count: () => 5,
      looping: () => false,
      flingItems: () => 3,
    }),
    recordingWheel(settled),
  )
  // 90pt up from the last option of five: the wheel stays on it, and a fast release reports it.
  gesture.onResponderGrant(stamped(100, 0))
  gesture.onResponderMove(stamped(50, 16))
  expect(displayIndex()).toBe(4)
  gesture.onResponderRelease(stamped(10, 50))
  expect(settled).toEqual([4])
  expect(displayIndex()).toBe(4)

  const first: number[] = []
  const start = signal(0)
  const down = createScrollFieldGesture(
    dragModel({
      displayIndex: start,
      count: () => 5,
      looping: () => false,
      flingItems: () => 3,
    }),
    recordingWheel(first),
  )
  down.onResponderGrant(stamped(100, 0))
  down.onResponderMove(stamped(160, 16))
  expect(start()).toBe(0)
  down.onResponderRelease(stamped(190, 50))
  expect(first).toEqual([0])
})

/* ─── placement and the release ─── */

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

test('scroll field rows: a finite window mounts each option once from its own slot, a looping one wraps', () => {
  const finite = scrollFieldRowWindow(0, 5, 120, 52, false)
  // Nothing shows above the first option, and every slot is its own option.
  expect(finite.map(row => row.index)).toEqual([0, 1, 2, 3, 4])
  expect(finite.map(row => row.offset)).toEqual([0, 1, 2, 3, 4])
  expect(finite.some(row => row.duplicate)).toBe(false)
  // Halfway along, the slots keep their distance from the travelling position.
  const mid = scrollFieldRowWindow(2.5, 5, 120, 52, false)
  expect(mid.map(row => row.offset)).toEqual([-2.5, -1.5, -0.5, 0.5, 1.5])
  // The last option heads the window above the first one when the list loops, and each option
  // names one slot (the nearest) for its test id.
  const loop = scrollFieldRowWindow(0, 5, 120, 52)
  expect(loop.map(row => row.index)).toEqual([1, 2, 3, 4, 0, 1, 2, 3, 4])
  expect(loop.find(row => row.offset === -1)?.index).toBe(4)
  expect(loop.filter(row => !row.duplicate).map(row => row.index)).toEqual([3, 4, 0, 1, 2])
})

test('scroll field: one page is the rows the box shows whole, less the selected one', () => {
  // 200dp shows three whole rows besides the selected one's remainder: two more options.
  expect(scrollFieldPageSize(200, 52)).toBe(2)
  // 120dp shows the selected row and slivers of its neighbours: one option.
  expect(scrollFieldPageSize(120, 52)).toBe(1)
  // A single-row box still steps one; garbage metrics fall back to the default box.
  expect(scrollFieldPageSize(52, 52)).toBe(1)
  expect(scrollFieldPageSize(0, 0)).toBe(2)
})

test('scroll field release: the row under the finger, plus a fling\'s carry within its limit', () => {
  // No fling, a limit under one, or a speed the platform did not report: the row it is over.
  expect(scrollFieldReleaseTarget(1.15, 12, 0)).toBe(1)
  expect(scrollFieldReleaseTarget(1.15, 12, -1)).toBe(1)
  expect(scrollFieldReleaseTarget(1.15, Number.NaN, 3)).toBe(1)
  // A fling of one: a moving release reaches the next option, never the one after.
  expect(scrollFieldReleaseTarget(1.15, 12, 1)).toBe(2)
  expect(scrollFieldReleaseTarget(1.15, 1.5, 1)).toBe(2)
  expect(scrollFieldReleaseTarget(1.15, 1, 1)).toBe(1)
  // Up to three: the carry grows with the speed, to the limit and no further.
  expect(scrollFieldReleaseTarget(1.15, 5, 3)).toBe(2)
  expect(scrollFieldReleaseTarget(1.15, 8, 3)).toBe(3)
  expect(scrollFieldReleaseTarget(1.15, 20, 3)).toBe(4)
  // A downward flick walks back the same way.
  expect(scrollFieldReleaseTarget(3.85, -5, 3)).toBe(3)
  expect(scrollFieldReleaseTarget(3.85, -20, 3)).toBe(1)
  expect(scrollFieldReleaseTarget(3.85, -20, 1)).toBe(3)
})

/* ─── the travelling row ─── */

test('scroll field selection: full in the slot, half half a row along, gone a row away', () => {
  expect(scrollFieldSelection(0)).toBe(1)
  expect(scrollFieldSelection(-0.5)).toBe(0.5)
  expect(scrollFieldSelection(0.25)).toBe(0.75)
  expect(scrollFieldSelection(-0.75)).toBe(0.25)
  expect(scrollFieldSelection(1)).toBe(0)
  expect(scrollFieldSelection(-2)).toBe(0)
  expect(scrollFieldSelection(Number.NaN)).toBe(0)
})

test('scroll field row colour: blends channel by channel, and only between two colours', () => {
  // The ends are the rows' own colours, untouched.
  expect(scrollFieldLerpColor('#79747e', '#1d1b20', 0)).toBe('#79747e')
  expect(scrollFieldLerpColor('#79747e', '#1d1b20', 1)).toBe('#1d1b20')
  // Halfway: each channel's midpoint.
  expect(scrollFieldLerpColor('#79747e', '#1d1b20', 0.5)).toBe('#4b484f')
  // A quarter of the way: three quarters of the first colour.
  expect(scrollFieldLerpColor('#79747e', '#1d1b20', 0.25)).toBe('#625e67')
  // Alpha blends too, written as an 8-digit colour once either end is translucent.
  expect(scrollFieldLerpColor('#00000000', '#ffffff', 0.5)).toBe('#80808080')
  expect(scrollFieldLerpColor('#1d1b2080', '#1d1b2080', 0.5)).toBe('#1d1b2080')
  // A colour that is not text (an animated node) cannot blend: the nearer end stands in.
  const node = {
    interpolate: () => node,
  } as never
  expect(scrollFieldLerpColor(node, '#1d1b20', 0.25)).toBe(node)
  expect(scrollFieldLerpColor('#79747e', node, 0.25)).toBe('#79747e')
  expect(scrollFieldLerpColor('#79747e', node, 0.75)).toBe(node)
})

test('scroll field row colour: the enabled pair, the caller\'s overrides, or the disabled pair', () => {
  const colors: ScrollFieldColors = {
    container: '#ffffff',
    content: '#79747e',
    selectedContent: '#1d1b20',
    disabledContainer: '#ffffff61',
    disabledContent: '#1d1b2061',
    disabledSelectedContent: '#1d1b2061',
  }
  expect(scrollFieldRowColor({}, colors, 0, true)).toBe('#79747e')
  expect(scrollFieldRowColor({}, colors, 1, true)).toBe('#1d1b20')
  expect(scrollFieldRowColor({}, colors, 0.5, true)).toBe('#4b484f')
  // An override replaces its own end of the blend.
  expect(scrollFieldRowColor({ content: '#ff0000', selectedContent: '#0000ff' }, colors, 0.5, true)).toBe('#800080')
  expect(scrollFieldRowColor({ selectedContent: '#0000ff' }, colors, 1, true)).toBe('#0000ff')
  // While disabled the disabled pair stands in, whatever the enabled overrides say.
  expect(scrollFieldRowColor({ content: '#ff0000', selectedContent: '#0000ff' }, colors, 1, false)).toBe('#1d1b2061')
  expect(scrollFieldRowColor({ disabledContent: '#00ff00', disabledSelectedContent: '#0000ff' }, colors, 1, false)).toBe('#0000ff')
  expect(scrollFieldRowColor({ disabledContent: '#00ff00', disabledSelectedContent: '#0000ff' }, colors, 0, false)).toBe('#00ff00')
})

test('scroll field row type: the two token rows at the ends, blended between by the selection', () => {
  const md = themeOf(THEME)
  const rest = typeStyleFrom(md, 'displayMedium')
  const full = typeStyleFrom(md, 'displayLarge', 'emphasized')
  const style = (selection: number) =>
    scrollFieldRowTextStyle(md, 'displayMedium', 'displayLarge', 'emphasized', selection)
  // At rest and selected, the rows carry their own token type.
  expect(style(0)).toEqual(rest)
  expect(style(1)).toEqual(full)
  // Halfway along, every numeric column sits at its midpoint and the weight rounds.
  const half = style(0.5)
  const row = md.sys.typescale.displayMedium()
  const selected = md.sys.typescale.emphasized.displayLarge()
  expect(half.fontSize).toBe((row.size + selected.size) / 2)
  expect(half.lineHeight).toBe((row.lineHeight + selected.lineHeight) / 2)
  expect(half.letterSpacing).toBe((row.tracking + selected.tracking) / 2)
  expect(half.fontWeight).toBe(Math.round((row.weight + selected.weight) / 2))
  expect(half.fontFamily).toBe(full.fontFamily)
  // Past the ends the selection is held to them.
  expect(style(-0.5)).toEqual(rest)
  expect(style(1.5)).toEqual(full)
  // One row for both ends (a field that only recolours its option) never leaves its type.
  for (const selection of [0, 0.3, 1]) {
    expect(scrollFieldRowTextStyle(md, 'headlineSmall', 'headlineSmall', 'baseline', selection)).toEqual(typeStyleFrom(md, 'headlineSmall'))
  }
})

/* ─── the size ─── */

test('scroll field size: a field hugs to the minimum width of its digits, and a width the caller gives wins', () => {
  const minWidth = { twoDigits: 100, threeDigits: 120, fourDigits: 186 }
  expect(scrollFieldMinWidth(minWidth, 1)).toBe(100)
  expect(scrollFieldMinWidth(minWidth, 2)).toBe(100)
  expect(scrollFieldMinWidth(minWidth, 3)).toBe(120)
  expect(scrollFieldMinWidth(minWidth, 4)).toBe(186)
  // Unset, or `auto`: the size's minimum width.
  expect(scrollFieldFieldWidth(undefined, 100)).toBe(100)
  expect(scrollFieldFieldWidth('auto', 186)).toBe(186)
  // A fixed or filling width is the caller's, whatever the size says.
  expect(scrollFieldFieldWidth(88, 186)).toBe(88)
  expect(scrollFieldFieldWidth('100%', 186)).toBe('100%')
})

/* ─── the model's rules over props and tokens ─── */

/** The real model over the baseline theme; the wheel and the ripple are the caller's to stub. */
function modelOf(props: ScrollFieldProps): ScrollFieldModel {
  return createScrollFieldModel(props, {
    tokens: componentTokenTree(SCROLL_FIELD_TOKENS, THEME, SCROLL_FIELD_TOKEN_NAME),
    md: themeOf(THEME),
    ripple: { touchProps: {} } as unknown as RippleApi,
  })
}

test('scroll field model: the digits pick the minimum-width row and a shorter height is floored at the min-height row', () => {
  const widths = (digits: 2 | 3 | 4) => modelOf({ digits }).boxW()
  const rows = modelOf({}).tokens.container.minWidth
  expect(widths(2)).toBe(rows.twoDigits())
  expect(widths(3)).toBe(rows.threeDigits())
  expect(widths(4)).toBe(rows.fourDigits())
  expect(Number(widths(2))).toBeLessThan(Number(widths(3)))
  expect(Number(widths(3))).toBeLessThan(Number(widths(4)))
  // The caller's width is its own.
  expect(modelOf({ digits: 4, width: 88 }).boxW()).toBe(88)
  expect(modelOf({ digits: 4, width: 'auto' }).boxW()).toBe(rows.fourDigits())
  // Height: the caller's, but never under the min-height row.
  const short = modelOf({ height: 60 })
  expect(short.boxH()).toBe(short.tokens.container.minHeight())
  expect(modelOf({ height: 300 }).boxH()).toBe(300)
})

test('scroll field model: the caller\'s spring, fling and looping pass through; the mode is the caller\'s while it holds one', () => {
  const spec: SpringPreset = { stiffness: 400, damping: 16, mass: 1 }
  expect(modelOf({ selectionAnimationSpec: spec }).selectionSpring()).toBe(spec)
  const transition = modelOf({}).selectionSpring()
  expect(transition.stiffness).toBeGreaterThan(0)
  expect(transition.damping).toBeGreaterThan(0)
  // No fling unasked; a limit of one or more, truncated to a whole number.
  expect(modelOf({}).flingItems()).toBe(0)
  expect(modelOf({
    flingBehavior: { maxFlingItems: 1 },
  }).flingItems()).toBe(1)
  expect(modelOf({
    flingBehavior: { maxFlingItems: 2.7 },
  }).flingItems()).toBe(2)
  expect(modelOf({
    flingBehavior: { maxFlingItems: 0 },
  }).flingItems()).toBe(0)
  expect(modelOf({}).looping()).toBe(true)
  expect(modelOf({ looping: false }).looping()).toBe(false)
  // A finite field resolves its value by clamping, not wrapping.
  expect(modelOf({ count: 5, value: 7, looping: false }).index()).toBe(4)
  expect(modelOf({ count: 5, value: 7 }).index()).toBe(2)
  // The mode: the field's own until the caller holds it; every switch reports.
  const modes: string[] = []
  const own = modelOf({
    onModeChange: next => modes.push(next),
  })
  expect(own.mode()).toBe('scroll')
  own.setMode('input')
  expect(own.mode()).toBe('input')
  own.setMode('scroll')
  expect(own.mode()).toBe('scroll')
  const held = modelOf({
    mode: 'scroll',
    onModeChange: next => modes.push(next),
  })
  held.setMode('input')
  expect(held.mode()).toBe('scroll')
  expect(modes).toEqual(['input', 'scroll', 'input'])
})

/* ─── mounted: theme, a11y, keyboard, interaction, the handle ─── */

test('theme: the mounted field resolves container/content/selected and the 0.38 disabled rows', async () => {
  const app = await open(FIXTURE, { clock: {} })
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
  const app = await open(FIXTURE, { clock: {} })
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
  const app = await open(FIXTURE, { clock: {}, platform: 'macos' })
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
  const app = await open(FIXTURE, { clock: {} })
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
  const app = await open(FIXTURE, { clock: {} })
  await app.waitFor('id:sf-dynamic')
  expect(app.texts()).toContain('dynamic:2')
  await app.press('id:sf-dynamic-set')
  expect(app.texts()).toContain('dynamic:8')
})

test('a custom row follows the travel: its selection blends by the distance from the centre slot', async () => {
  const app = await open(FIXTURE, { clock: {} })
  await app.waitFor('id:sf-slot')
  // At rest the committed row is fully selected and its neighbours not at all.
  expect(app.texts()).toContain('slot:5:100:S')
  expect(app.texts()).toContain('slot:4:0:-')
  expect(app.texts()).toContain('slot:6:0:-')
  // Half a row along, both neighbours sit halfway toward the selected style —
  // the committed row is still the one marked selected.
  await app.dragAndHold('id:sf-slot', { y: -26 })
  expect(app.texts()).toContain('slot:5:50:S')
  expect(app.texts()).toContain('slot:6:50:-')
  expect(app.texts()).not.toContain('slot:5:100:S')
  await app.drop()
  await app.waitFor('text:slot:6')
  expect(app.texts()).toContain('slot:6:100:S')
  expect(app.texts()).toContain('slot:5:0:-')
})

/* ─── R25: imperative handle (ScrollFieldState) ─── */

test('handle: instant scrollToOption commits the requested option through onValueChange', async () => {
  const app = await open(FIXTURE, { clock: {} })
  expect(app.texts()).toContain('api:3 commits:0')
  await app.press('id:sf-api-instant')
  await app.waitFor('text:api:7 commits:1')
})

test('handle: animateScrollToOption travels and commits its target exactly once', async () => {
  const app = await open(FIXTURE, { clock: {} })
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
  const app = await open(FIXTURE, { clock: {}, reducedMotion: true })
  await app.press('id:sf-api-animate')
  await app.clock!.runFor(50)
  await app.waitFor('text:api:8 commits:1')
})

test('handle: a controlled value change mid-flight cancels the animation without a late commit', async () => {
  const app = await open(FIXTURE, { clock: {} })
  await app.press('id:sf-api-interrupt')
  await app.clock!.runFor(1600)
  expect(app.texts()).toContain('api:2 commits:0')
})
