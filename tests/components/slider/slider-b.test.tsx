/**
 * The Slider family's token half: the size sets (field-wise track / corner /
 * handle / inset-icon rows), the common handle/track/stop/indicator rows and
 * their geometry resolutions, the value indicator's mixed type row, the
 * thumb/track render slots (the fixture's caller TEXT reads the live slot
 * state — the one headless-readable surface a slot adds), the runtime
 * orientation flip (the mounted bar's laid-out frame and the thumb anchor's
 * page position) and the inset-icon slot's real geometry and gating.
 *
 * SPLIT: the family's suite is two files so the runner can parallelize them.
 * slider-a.test.tsx owns the keyboard walk; this file owns the token
 * definitions and the slot/inset-icon probes. No declaration is repeated
 * across the two files.
 *
 * The prop combinations (the seek/drag report cadence, the step grid, range
 * mode, the role per thumb, the disabled gate, the size/centered/vertical
 * domains and the platform branches) are `./slider-playground.test.tsx`'s,
 * driven through `playgrounds/sliders/`.
 *
 * EVIDENCE BOUNDARY (same approach as radio.test.tsx): the headless API reads
 * TEXT spans only. A slider renders NO text of its own — track segments,
 * handle bars, stops and gaps are View-drawn; the value indicator mounts only
 * while a drag is in flight — so a slot's live state is read through the
 * fixture's caller TEXT. The centered/vertical TRACK TOPOLOGIES
 * (center-anchored fill, segment gaps, end stops, the transposed layout) stay
 * View-drawn — asserted by inspection only. The handle narrowing and the
 * indicator's fade are Animated/snap visuals the headless API cannot read —
 * pinned through the token definitions (field-wise assertions + the pure
 * `sliderHandleWidth`/`sliderValueTextStyle` helpers) + inspection, stated
 * per test.
 */

import type { SliderSize } from '../../../src/components/slider'

import type { SliderTokenContract } from '../../../src/components/slider/tokens'
import type { ComponentTokenTree } from '../../../src/foundation/token/component-tokens'
import { expect, open, test } from 'nsh/test'
import { createThemeSource, lightSys, materialRef } from '../../../src'
import {
  sliderHandleWidth,
  sliderSize,

  sliderValueTextStyle,
} from '../../../src/components/slider'
import { SLIDER_TOKENS } from '../../../src/components/slider/tokens'
import { hitSlopForTarget, springTransition } from '../../../src/foundation/style'
import { bezier, cornerRadius, spring, typeStyle } from '../../../src/foundation/theme/static'
import { componentTokenTree } from '../../../src/foundation/token/component-tokens'

/** The baseline layers the pure token reads resolve in (light appearance). */
const BASE = createThemeSource({ reference: materialRef, system: lightSys })

/** The one caption line with the given prefix (for window regexes). */
function lineOf(texts: string[], prefix: string): string | undefined {
  return texts.find(t => t.startsWith(prefix))
}

/**
 * Parses `"flip frame: WxH"` (the mounted SliderThumb bar's own laid-out
 * size, from its forwarded onLayout) out of the fixture's captions.
 */
function frameOf(texts: string[]): { w: number, h: number } | undefined {
  const m = lineOf(texts, 'flip frame: ')?.match(/^flip frame: (\d+)x(\d+)$/)
  return m
    ? { w: +m[1], h: +m[2] }
    : undefined
}

/**
 * Parses `"flip pos: X,Y"` (the thumb anchor's page position, from the
 * fixture's measure() probe).
 */
function posOf(texts: string[]): { x: number, y: number } | undefined {
  const m = lineOf(texts, 'flip pos: ')?.match(/^flip pos: (-?\d+),(-?\d+)$/)
  return m
    ? { x: +m[1], y: +m[2] }
    : undefined
}

test('track slot: replaces the whole default track, receives live state, and the root keeps the gestures', async () => {
  const app = await open('../../fixtures/slider.tsx', { clock: {} })
  expect(app.texts()).toContain('track:10')
  await app.drag('id:slider-slot-track', { x: 400, y: 0 })
  await app.waitFor('text:track:100')
  // The slot's caller TEXT sees the live state, and the controlled value agrees.
  expect(app.texts()).toContain('slot-track value: 100')
  // A tap still seeks under a custom track (the root owns the gestures).
  await app.press('id:slider-slot-track')
  await app.waitFor('text:track:50')
})

test('runtime orientation flip on ONE mounted instance: the thumb bar\'s laid-out frame swaps to the vertical geometry, the anchor\'s y rides the value up the axis, and it flips back — while vertical, a horizontal drag cannot claim', async () => {
  const app = await open('../../fixtures/slider.tsx', { clock: {} })
  expect(app.texts()).toContain('flip value: 50')
  // Horizontal: the mounted SliderThumb bar lays out 4 wide × handle (44)
  // tall — a REAL frame observation on the instance itself.
  await app.waitUntil(() => {
    const f = frameOf(app.texts())
    return f !== undefined && f.w === 4 && f.h === 44
  })
  // Flip → vertical: the SAME mounted instance's bar transposes to the
  // VerticalThumbSize geometry (44 wide × 4 tall).
  await app.press('id:flip-toggle')
  await app.waitUntil(() => {
    const f = frameOf(app.texts())
    return f !== undefined && f.w === 44 && f.h === 4
  })
  const yMid = posOf(app.texts())!.y
  // Drag up → max: the thumb's y rides UP the vertical axis.
  await app.drag('id:slider-flip', { x: 0, y: -400 })
  await app.waitFor('text:flip value: 100')
  await app.waitUntil(() => (posOf(app.texts())?.y ?? 1e9) < yMid)
  // While vertical a HORIZONTAL drag cannot claim (the axis claim is
  // dy-dominant) — the value stays put.
  await app.drag('id:slider-flip', { x: 400, y: 0 })
  expect(app.texts()).toContain('flip value: 100')
  // Flip back: the horizontal bar geometry returns and a horizontal drag
  // seeks again.
  await app.press('id:flip-toggle')
  await app.waitUntil(() => {
    const f = frameOf(app.texts())
    return f !== undefined && f.w === 4 && f.h === 44
  })
  await app.drag('id:slider-flip', { x: -400, y: 0 })
  await app.waitFor('text:flip value: 0')
})

test('the five Expressive size sets + common geometry are token leaves', () => {
  const tokens = componentTokenTree(SLIDER_TOKENS, BASE, 'slider') as ComponentTokenTree<SliderTokenContract>
  const size = (s: SliderSize) => sliderSize(s, tokens)
  // md.comp.slider.{xsmall,small,medium,large,xlarge}.* (the hub's rows:
  // xsmall and small keep the common 44dp handle, medium rises to 52dp —
  // its token row and the page's Measurements table agree — large 68, xlarge 108).
  expect(size('xs').track).toBe(16)
  expect(size('xs').trackCornerLeading).toBe(8)
  expect(size('xs').trackCornerTrailing).toBe(8)
  expect(size('xs').handle).toBe(44)
  expect(size('xs').handleWidth).toBe(4)
  expect(size('s').track).toBe(24)
  expect(size('s').trackCornerLeading).toBe(8)
  expect(size('s').handle).toBe(44)
  expect(size('m').track).toBe(40)
  expect(size('m').trackCornerLeading).toBe(12)
  expect(size('m').handle).toBe(52)
  expect(size('l').track).toBe(56)
  expect(size('l').trackCornerTrailing).toBe(16)
  expect(size('l').handle).toBe(68)
  expect(size('xl').track).toBe(96)
  expect(size('xl').trackCornerLeading).toBe(28)
  expect(size('xl').handle).toBe(108)
  // Inset icon rows: m/l 24dp + 6 padding, xl 32dp + 8; xs/s have none.
  expect(size('m').insetIconSize).toBe(24)
  expect(size('m').insetIconPadding).toBe(6)
  expect(size('l').insetIconSize).toBe(24)
  expect(size('xl').insetIconSize).toBe(32)
  expect(size('xl').insetIconPadding).toBe(8)
  expect(size('xs').insetIconSize).toBe(undefined)
  expect(size('s').insetIconSize).toBe(undefined)

  // The common set-root rows: the 6dp handle spaces (androidx
  // ThumbTrackGapSize agrees), the handle-width ladder (4 resting → 2
  // interacted, SNAPPED), the 2dp inner corner, the 4dp stop dot.
  expect(tokens.active.handle.leadingSpace()).toBe(6)
  expect(tokens.active.handle.trailingSpace()).toBe(6)
  expect(tokens.active.handle.padding()).toBe(6)
  expect(tokens.handle.width()).toBe(4)
  expect(tokens.handle.height()).toBe(44)
  expect(tokens.active.handle.width()).toBe(4)
  expect(tokens.active.handle.height()).toBe(44)
  expect(tokens.disabled.handle.width()).toBe(4)
  expect(tokens.hover.handle.width()).toBe(4)
  expect(tokens.focus.handle.width()).toBe(2)
  expect(tokens.pressed.handle.width()).toBe(2)
  expect(tokens.active.track.innerCorner.cornerSize()).toBe(2)
  expect(tokens.active.track.outerCorner.cornerSize()).toBe('full')
  expect(tokens.handle.shape()).toBe('full')
  expect(tokens.active.handle.shape()).toBe('full')
  expect(tokens.stopIndicator.size()).toBe(4)
  expect(tokens.stopIndicator.shape()).toBe('full')
  expect(tokens.stopIndicator.trailingSpace()).toBe(4)
  expect(tokens.disabled.active.track.opacity()).toBe(0.38)
  expect(tokens.disabled.inactive.track.opacity()).toBe(0.12)
  expect(tokens.disabled.handle.opacity()).toBe(0.38)
  expect(tokens.valueIndicator.active.bottomSpace()).toBe(12)

  // Geometry resolutions: the gap each side of a handle center is half
  // the active handle width + 6; the 4dp bar rounds at 2 ("full" of its
  // width); the xs track corner (8) IS the full pill of the 16dp track;
  // the 44dp root lifts +2 to the 48dp touch minimum.
  expect(tokens.active.handle.width() / 2 + tokens.active.handle.leadingSpace()).toBe(8)
  expect(cornerRadius('full', size('xs').handleWidth)).toBe(2)
  expect(cornerRadius('full', size('xs').track)).toBe(size('xs').trackCornerLeading)
  expect(hitSlopForTarget(size('xs').handle, size('xs').handle)).toBe(2)
  // The pure width helper reads the current width rows (no theme reads —
  // callable anywhere a token tree exists).
  expect(sliderHandleWidth(false, tokens)).toBe(4)
  expect(sliderHandleWidth(true, tokens)).toBe(2)
  expect(sliderHandleWidth(false, tokens, 'hover')).toBe(4)
  expect(sliderHandleWidth(true, tokens, 'focus')).toBe(2)
})

test('thumb render slot: replaces the default bar, receives LIVE state (the fraction text follows drags), and the drag host stays ours', async () => {
  const app = await open('../../fixtures/slider.tsx', { clock: {} })
  expect(app.texts()).toContain('thumb:10')
  expect(app.texts()).toContain('slot-thumb value: 10')
  await app.drag('id:slider-slot-thumb', { x: 400, y: 0 })
  await app.waitFor('text:thumb:100')
  await app.waitFor('text:slot-thumb value: 100')
  // The slot's fraction and the value agree on the way back — the state
  // is the live one, rebuilt per evaluation (not a mount-time snapshot).
  await app.drag('id:slider-slot-thumb', { x: -400, y: 0 })
  await app.waitFor('text:thumb:0')
})

test('a 20dp thumb slot widens the track gap live: the active bar stops gapToken short of the thumb, and the default keeps the 4dp gap', async () => {
  const app = await open('../../fixtures/slider.tsx', { clock: {} })
  // The measured 20dp thumb feeds the slot state: handleWidth 20/2 + 6 = 16, with the
  // size row's track 16/16, the 6dp gap token, xs corners 8/8 and the 4dp end stop.
  await app.waitFor('text:gap 16 | track 16 16 | handle 6 | corner 8 8 | stop 4 4')
  // No thumb slot: the fallback is the active handle width, 4/2 + 6 = 8.
  expect(app.texts()).toContain('gap 8')
  const thumb = app.layout('id:thumb-20')
  const bar = app.layout('id:slot-20-active')
  if (thumb === null || bar === null)
    throw new Error('expected the 20dp thumb and the active bar on screen')
  expect(thumb.width).toBe(20)
  const barEnd = bar.x + bar.width
  const centre = thumb.x + thumb.width / 2
  // The active bar ends handleWidth (16) before the thumb centre …
  expect(Math.abs(centre - barEnd - 16)).toBeLessThan(1)
  // … which leaves the full 6dp token between the bar and the 20dp dot (≥ gapToken).
  expect(thumb.x - barEnd).toBeGreaterThanOrEqual(6 - 0.5)
})

test('thumb+track slots compose the exported default bar (SliderThumb): both slot states stay live', async () => {
  const app = await open('../../fixtures/slider.tsx', { clock: {} })
  expect(app.texts()).toContain('both:10')
  await app.drag('id:slider-slot-both', { x: 400, y: 0 })
  await app.waitFor('text:both:100')
  // SliderThumb mounted inside the thumb slot without breaking the drag
  // host (its bar drawing is View-only — the mount is the headless proof).
  await app.press('id:slider-slot-both')
  await app.waitFor('text:both:50')
})

test('the value indicator: the mixed type row verbatim and the 12dp bottom space', () => {
  const tokens = componentTokenTree(SLIDER_TOKENS, BASE, 'slider') as ComponentTokenTree<SliderTokenContract>
  // The value-indicator rows: 12dp above the handle and the hub's VERBATIM
  // mixed type row (size/line-height/font from label-large, weight/tracking
  // from body-large), read through the five column tokens.
  expect(tokens.valueIndicator.active.bottomSpace()).toBe(12)
  expect(tokens.valueIndicator.label.labelText.size()).toBe(typeStyle('labelLarge').fontSize)
  expect(tokens.valueIndicator.label.labelText.lineHeight()).toBe(typeStyle('labelLarge').lineHeight)
  expect(tokens.valueIndicator.label.labelText.weight()).toBe(typeStyle('bodyLarge').fontWeight)
  expect(tokens.valueIndicator.label.labelText.tracking()).toBe(typeStyle('bodyLarge').letterSpacing)
  // The composed style: label-large size/line-height (14/20) with
  // body-large weight/tracking (400/0.5) — the mixed row, applied.
  const ts = sliderValueTextStyle(tokens)
  expect(ts.fontSize).toBe(typeStyle('labelLarge').fontSize)
  expect(ts.fontSize).toBe(14)
  expect(ts.lineHeight).toBe(20)
  expect(ts.fontWeight).toBe(typeStyle('bodyLarge').fontWeight)
  expect(ts.fontWeight).toBe(400)
  expect(ts.letterSpacing).toBe(typeStyle('bodyLarge').letterSpacing)
  expect(ts.letterSpacing).toBe(0.5)
  // The indicator's exit projects through the library's §338 EXIT_OVERLAY
  // pairing: the springTransition helper is what turns a spring token into
  // the CSS approximation — sanity only.
  const t = springTransition(spring('defaultEffects'), bezier('standard'))
  expect(t.transitionDuration).toBeGreaterThan(0)
})

test('the inset icon reaches the rendered track, and the size / centered gating holds', async () => {
  // The library's NAME path draws an <Icon> Canvas (no frame). These rows
  // pass an ELEMENT inset icon instead: the slot returns it as-is inside
  // the library's absolute, track-height host, so its onLayout reports the
  // REAL slot geometry — its 24×24 box and, through origin.y, the size
  // row's track height centering it ((56−24)/2 = 16 on l, (96−24)/2 = 36 on
  // xl). The caption text inside the element is composited in the track.
  const app = await open('../../fixtures/slider.tsx', { clock: {} })
  // l: 56dp track → the icon is centered at y=16.
  await app.waitFor('text:24x24@0,16')
  expect(app.shows('id:inset-l-label')).toBe(true)
  // xl: 96dp track → y=36 (the size row's track, not a fixed slot).
  expect(app.shows('text:24x24@0,36')).toBe(true)
  // Gating (a real guard): xs/s have no inset-icon token rows …
  expect(app.shows('id:inset-s-frame')).toBe(false)
  expect(app.shows('id:inset-s-label')).toBe(false)
  // … and a CENTERED slider must not show one (guidelines "Don't use an
  // inset icon on a centered slider") even at a size that has icon rows.
  expect(app.shows('id:inset-centered-frame')).toBe(false)
  expect(app.shows('id:inset-centered-label')).toBe(false)
  // The icon-bearing slider is still fully interactive: a clamp-drag seeks
  // to the max while the icon slot is mounted (pointerEvents="none" host).
  await app.drag('id:slider-icon-el-l', { x: 400, y: 0 })
  await app.waitFor('text:icon-el-l value: 100')
})
