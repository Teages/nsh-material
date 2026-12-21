/**
 * NavigationDrawer — the MODAL sheet on the native modal layer (`foundation/modal-surface`), and
 * the motion rules behind it.
 *
 * Fixture: ./tests/fixtures/navigation-drawer-modal.tsx. What is asserted is behaviour a
 * declaration cannot answer:
 * - the open pass (accessibility.md §Initial focus): the active destination takes the keyboard
 *   focus, the caller's `initialFocus` comes first, and a `children` body without it still opens
 *   into a keyboard-reachable sheet;
 * - the Tab cycle: nsh's modal layer keeps Tab and Shift+Tab among the sheet's own stops — the
 *   header control, the destination group and the footer control are each reachable and the cycle
 *   wraps at the sheet's ends; the page's probe never takes the focus while the sheet shows;
 * - the native close attempt (the system back) takes `onDismiss`; a sheet without `onDismiss`
 *   refuses every attempt and keeps working;
 * - a re-open after an exit is a fresh open pass;
 * - a `variant` flip while the sheet is open leaves the modal layer for the inline dock (and
 *   back) with no dismissal reported;
 * - under reduced motion the same contracts hold (the slide lands at once instead of springing).
 *
 * The scrim press, Escape and the pan-to-dismiss of an `items` sheet are
 * ./navigation-drawer-playground.test.tsx's, a `children` sheet's scrim and Escape are
 * ./navigation-drawer-children.test.tsx's, and the exit bookkeeping both ride is
 * tests/foundation/motion.test.tsx's (`createOverlayTimeline`).
 *
 * The motion RULES are pinned without an app, against the theme's own rows (never a literal
 * spring): which row each edge of the dismissible dock's layout animation and each direction of
 * the modal slide picks, what a dismissing fling hands its exit, and the pan-end rule.
 * Headless `nsh test` finishes finite animations within a step, so an in-flight slide cannot be
 * observed here: the stretch and the overshoot are `tools/screenshots/`'s to show.
 */

import type { AnimatedValue, ViewRef } from 'nsh'
import type { App } from 'nsh/test'
import type { DrawerSlide } from '../../../src/components/navigation-drawer/motion'
import type { SpringPreset } from '../../../src/foundation/motion'

import { expect, open, test } from 'nsh/test'
import { createThemeSource, extendSys, lightSys, materialRef, themeOf } from '../../../src'
import { drawerOpenFocusTarget } from '../../../src/components/navigation-drawer/focus'
import { bindDrawerPanDismiss } from '../../../src/components/navigation-drawer/gesture'
import {
  createDrawerSlide,
  drawerDismissibleLayout,
} from '../../../src/components/navigation-drawer/motion'
import { springPresetFrom } from '../../../src/foundation/motion'
import { springLayout } from '../../../src/foundation/style'
import { springFrom } from '../../../src/foundation/token/read'

const FIXTURE = '../../fixtures/navigation-drawer-modal.tsx'
/** A tablet-sized viewport: the sheet is 360dp wide, so a press at x: 700 lands on the scrim. */
const SHEET = { width: 900, height: 900 }
/** The baseline layers the pure motion reads resolve in (light appearance). */
const BASE = createThemeSource({ reference: materialRef, system: lightSys })
const MD = themeOf(BASE)

/** The fixture's event log (`ev`): the joined events, or its `no events`. */
function events(app: App): string {
  return app.texts().find(text => text === 'no events' || /^(?:open|dismiss|picked|pressed)-/.test(text)) ?? 'missing log'
}

/** Resolves once the log reads exactly `line` (the manual clock moves a frame between looks). */
async function logged(app: App, line: string): Promise<void> {
  await app.waitUntil(() => events(app) === line)
}

/** What the fixture's probe says about the page's own Tab stop. */
function probe(app: App): string {
  return app.texts().find(text => text.startsWith('bg-focus:')) ?? 'missing probe'
}

// ------------------------------------------------------------------ the open pass and the Tab cycle

test('open pass: the active destination holds the keyboard focus; the header control, the group and the footer control are each reachable, and Tab wraps inside the sheet', async () => {
  // Positive control first: with no sheet, the page's probe IS the first Tab stop.
  const page = await open(FIXTURE, { clock: {}, platform: 'macos' })
  await page.keyboard.press('tab')
  await page.waitUntil(() => probe(page) === 'bg-focus:yes')

  const app = await open(FIXTURE, { clock: {}, ...SHEET, platform: 'macos' })
  await app.press('id:dx-items')
  await app.waitFor('id:mi-scrim')
  let line = 'pressed-dx-items|open-items'
  await logged(app, line)
  // accessibility.md §Initial focus: the first destination (the roving group's active item), so
  // Enter selects it with no Tab first.
  await app.keyboard.press('enter')
  line += '|picked-inbox'
  await logged(app, line)
  // Backward off the group: the header slot's control comes first in the sheet.
  await app.keyboard.press('shift+tab')
  await app.keyboard.press('enter')
  line += '|pressed-dh-account'
  await logged(app, line)
  // Forward through the group to the footer slot's control…
  await app.keyboard.press('tab')
  await app.keyboard.press('tab')
  await app.keyboard.press('enter')
  line += '|pressed-dh-footer'
  await logged(app, line)
  // …and past it: the native modal layer wraps Tab to the sheet's FIRST stop, not the page's.
  await app.keyboard.press('tab')
  await app.keyboard.press('enter')
  line += '|pressed-dh-account'
  await logged(app, line)
  // Shift+Tab past the header wraps to the sheet's LAST stop (the footer's)…
  await app.keyboard.press('shift+tab')
  await app.keyboard.press('enter')
  line += '|pressed-dh-footer'
  await logged(app, line)
  // …and the destination group is still between them.
  await app.keyboard.press('shift+tab')
  await app.keyboard.press('enter')
  line += '|picked-inbox'
  await logged(app, line)
  // The cycle never left the sheet: the page's probe took no focus through all of it.
  expect(probe(app)).toBe('bg-focus:no')
})

test('open pass: a `children` body\'s `initialFocus` takes the keyboard focus ahead of the sheet\'s first control', async () => {
  const app = await open(FIXTURE, { clock: {}, ...SHEET, platform: 'macos' })
  await app.press('id:dx-focus')
  await app.waitFor('id:mf-scrim')
  // The caller named the SECOND row (through a getter: the node did not exist yet).
  await app.keyboard.press('enter')
  let line = 'pressed-dx-focus|open-focus|pressed-df-about'
  await logged(app, line)
  // The row before it is one Shift+Tab back; Tab past the last row wraps to the sheet's first.
  await app.keyboard.press('shift+tab')
  await app.keyboard.press('enter')
  line += '|pressed-df-projects'
  await logged(app, line)
  await app.keyboard.press('tab')
  await app.keyboard.press('tab')
  await app.keyboard.press('enter')
  line += '|pressed-df-projects'
  await logged(app, line)
  expect(probe(app)).toBe('bg-focus:no')
})

test('open pass: a `children` body without `initialFocus` opens onto its first control, and Tab cycles the body without reaching the page', async () => {
  const app = await open(FIXTURE, { clock: {}, ...SHEET, platform: 'macos' })
  await app.press('id:dx-children')
  await app.waitFor('id:mc-scrim')
  // Nothing is named: the sheet itself is the screen reader's landing, and the keyboard focus is
  // the native modal layer's own — the sheet's first control.
  await app.keyboard.press('enter')
  let line = 'pressed-dx-children|open-children|pressed-dc-account'
  await logged(app, line)
  await app.keyboard.press('tab')
  await app.keyboard.press('enter')
  line += '|pressed-dc-switch'
  await logged(app, line)
  // Past the last control, Tab wraps to the first.
  await app.keyboard.press('tab')
  await app.keyboard.press('enter')
  line += '|pressed-dc-account'
  await logged(app, line)
  expect(probe(app)).toBe('bg-focus:no')
})

// ------------------------------------------------------------------ the close attempts

test('Escape outranks an earlier global binding while the drawer shows, and yields it back after the exit', async () => {
  const app = await open(FIXTURE, { clock: {}, ...SHEET, platform: 'macos' })
  await app.press('id:dx-items')
  await app.waitFor('id:mi-scrim')
  await app.keyboard.press('escape')
  await logged(app, 'pressed-dx-items|open-items|dismiss-items')
  await app.waitFor('id:mi-scrim', { state: 'gone' })
  // The drawer's binding is gone with the overlay: the app's own Escape fires again.
  await app.keyboard.press('escape')
  await logged(app, 'pressed-dx-items|open-items|dismiss-items|global-escape')
})

test('Escape with a focused form field inside the drawer\'s children dismisses the modal drawer (macOS and Windows)', async () => {
  for (const platform of ['macos', 'windows'] as const) {
    const app = await open(FIXTURE, { clock: {}, ...SHEET, platform })
    await app.press('id:dx-input')
    await app.waitFor('id:mt-scrim')
    await app.type('id:mt-field', 'a')
    await app.keyboard.press('escape')
    await logged(app, 'pressed-dx-input|open-input|dismiss-input')
    await app.waitFor('id:mt-scrim', { state: 'gone' })
  }
})

test('the system back is the native layer\'s close attempt: it takes onDismiss and the sheet leaves', async () => {
  const app = await open(FIXTURE, { clock: {}, ...SHEET, platform: 'android' })
  await app.press('id:dx-items')
  await app.waitFor('id:mi-scrim')
  await app.back()
  await logged(app, 'pressed-dx-items|open-items|dismiss-items')
  await app.waitFor('id:mi-scrim', { state: 'gone' })
  // The exit reports once: no second dismissal trails it.
  expect(events(app)).toBe('pressed-dx-items|open-items|dismiss-items')
})

test('no onDismiss: Escape, the system back, the scrim and a dismissing drag are each refused, and the sheet keeps working', async () => {
  const app = await open(FIXTURE, { clock: {}, ...SHEET, platform: 'macos' })
  await app.press('id:dx-gated')
  await app.waitFor('id:mg-scrim')
  const before = 'pressed-dx-gated|open-gated'
  await logged(app, before)
  await app.keyboard.press('escape')
  await app.back()
  await app.press('id:mg-scrim', {
    position: { x: 700, y: 500 },
  })
  // 220dp is past SWIPE_DISMISS_DISTANCE (0.4 × 360): the gesture asks, the caller does not close.
  await app.drag('id:mg', { x: -220, y: 0 })
  expect(events(app)).toBe(before)
  expect(app.shows('id:mg-scrim')).toBe(true)
  // The refused drag left the sheet in place: a destination still takes its press.
  await app.press('id:mg-item-starred')
  await logged(app, `${before}|picked-starred`)
})

// ------------------------------------------------------------------ the open edge repeats per open

test('a re-open after an exit is a fresh open pass: the focus lands on the active destination again', async () => {
  const app = await open(FIXTURE, { clock: {}, ...SHEET, platform: 'macos' })
  await app.press('id:dx-items')
  await app.waitFor('id:mi-scrim')
  await app.keyboard.press('enter')
  let line = 'pressed-dx-items|open-items|picked-inbox'
  await logged(app, line)
  await app.keyboard.press('escape')
  line += '|dismiss-items'
  await logged(app, line)
  await app.waitFor('id:mi-scrim', { state: 'gone' })
  // `f8` opens it from the keyboard (the page's trigger is under a modal while one shows).
  await app.keyboard.press('f8')
  await app.waitFor('id:mi-scrim')
  line += '|open-items'
  await logged(app, line)
  await app.keyboard.press('enter')
  line += '|picked-inbox'
  await logged(app, line)
  await app.keyboard.press('escape')
  line += '|dismiss-items'
  await logged(app, line)
  await app.waitFor('id:mi-scrim', { state: 'gone' })
})

// ------------------------------------------------------------------ the presentation flips while open

test('a `variant` flip while the sheet is open leaves the modal layer for the inline dock — and back — with nothing dismissed', async () => {
  const app = await open(FIXTURE, { clock: {}, ...SHEET, platform: 'macos' })
  await app.press('id:dx-flip')
  await app.waitFor('id:mv-scrim')
  let line = 'pressed-dx-flip|open-flip'
  await logged(app, line)
  // The sheet's own footer control pins it as a dock (a page trigger would be under the modal).
  await app.press('id:dv-pin')
  // The caller closed nothing and dismissed nothing: the modal layer still leaves, because the
  // sheet is no longer the modal variant — the scrim exits and unmounts.
  await app.waitFor('id:mv-scrim', { state: 'gone' })
  line += '|pressed-dv-pin|variant-dismissible'
  await logged(app, line)
  // The same destinations are the inline dock now: ONE sheet, no overlay left behind it.
  expect(app.shows('id:mv-item-inbox')).toBe(true)
  expect(app.count('role:navigation[Navigation menu]')).toBe(1)
  // And back: the dock's footer control unpins it, and the modal layer returns.
  await app.press('id:dv-pin')
  await app.waitFor('id:mv-scrim')
  line += '|pressed-dv-pin|variant-modal'
  await logged(app, line)
  // A modal again: its close attempts take `onDismiss` as before.
  await app.keyboard.press('escape')
  line += '|dismiss-flip'
  await logged(app, line)
  await app.waitFor('id:mv-scrim', { state: 'gone' })
  expect(app.shows('id:mv-item-inbox')).toBe(false)
})

test('reduced motion: the sheet opens onto the active destination and leaves on Escape, as with motion', async () => {
  const app = await open(FIXTURE, {
    clock: {},
    ...SHEET,
    platform: 'macos',
    reducedMotion: true,
  })
  await app.press('id:dx-items')
  await app.waitFor('id:mi-scrim')
  await app.keyboard.press('enter')
  await logged(app, 'pressed-dx-items|open-items|picked-inbox')
  await app.keyboard.press('escape')
  await logged(app, 'pressed-dx-items|open-items|picked-inbox|dismiss-items')
  await app.waitFor('id:mi-scrim', { state: 'gone' })
})

// ------------------------------------------------------------------ the motion rules (no app)

test('the open pass\'s target: the caller\'s initialFocus, else the active destination, else the sheet for the screen reader alone', () => {
  const requested = {} as ViewRef
  const item = {} as ViewRef
  const sheet = {} as ViewRef
  const named = {
    activeItem: () => item,
    surface: () => sheet,
  }
  // A node, or a getter read at open (the node need not exist yet).
  expect(drawerOpenFocusTarget({
    ...named,
    initialFocus: () => requested,
  })).toEqual({ node: requested, keyboard: true })
  expect(drawerOpenFocusTarget({
    ...named,
    initialFocus: () => () => requested,
  })).toEqual({ node: requested, keyboard: true })
  // Nothing named — or a getter that finds nothing yet: the destination stands in.
  expect(drawerOpenFocusTarget({
    ...named,
    initialFocus: () => undefined,
  })).toEqual({ node: item, keyboard: true })
  expect(drawerOpenFocusTarget({
    ...named,
    initialFocus: () => () => undefined,
  })).toEqual({ node: item, keyboard: true })
  // A body with no destinations: the sheet itself, and no keyboard call (the native modal
  // layer's own first-control focus must not be displaced).
  expect(drawerOpenFocusTarget({
    initialFocus: () => undefined,
    activeItem: () => undefined,
    surface: () => sheet,
  })).toEqual({ node: sheet, keyboard: false })
  // Nothing mounted yet: the pass waits.
  expect(drawerOpenFocusTarget({
    initialFocus: () => undefined,
    activeItem: () => undefined,
    surface: () => undefined,
  })).toBeUndefined()
})

/** A channel that records what moved it: a `set` lands at once, a `spring` states its row. */
function recordingChannel() {
  const moves: Array<{ to: number, set: boolean, spring?: SpringPreset }> = []
  const channel = {
    set(to: number) {
      moves.push({ to, set: true })
    },
    spring(to: number, spring: SpringPreset) {
      moves.push({ to, set: false, spring })
      return Promise.resolve({ finished: true })
    },
  } as unknown as AnimatedValue
  return { moves, channel }
}

test('the modal slide: DefaultSpatial to the dock, FastEffects to the park, a dismissing fling\'s velocity spent on its one exit', async () => {
  const { moves, channel } = recordingChannel()
  const slide = createDrawerSlide(channel, MD, 360, () => false)
  await slide.enter()
  expect(moves).toEqual([
    {
      to: 0,
      set: false,
      spring: springPresetFrom(MD, 'defaultSpatial'),
    },
  ])
  await slide.exit()
  expect(moves[1]).toEqual({
    to: -360,
    set: false,
    spring: springPresetFrom(MD, 'fastEffects'),
  })
  // A fling that dismissed the sheet hands its release velocity to the exit it asks for…
  slide.fling(-1200)
  await slide.exit()
  expect(moves[2]).toEqual({
    to: -360,
    set: false,
    spring: {
      ...springPresetFrom(MD, 'fastEffects'),
      velocity: -1200,
    },
  })
  // …once: the next exit is a plain close again.
  await slide.exit()
  expect(moves[3]).toEqual({
    to: -360,
    set: false,
    spring: springPresetFrom(MD, 'fastEffects'),
  })
  // A settle keeps the sheet open from its release speed, and voids the fling it followed.
  slide.fling(-900)
  await slide.settle(300)
  expect(moves[4]).toEqual({
    to: 0,
    set: false,
    spring: {
      ...springPresetFrom(MD, 'defaultSpatial'),
      velocity: 300,
    },
  })
  await slide.exit()
  expect(moves[5]).toEqual({
    to: -360,
    set: false,
    spring: springPresetFrom(MD, 'fastEffects'),
  })
})

test('the modal slide under reduced motion: every target lands at once, no spring', async () => {
  const { moves, channel } = recordingChannel()
  const slide = createDrawerSlide(channel, MD, 360, () => true)
  await slide.enter()
  await slide.settle(-500)
  slide.fling(-1200)
  await slide.exit()
  expect(moves).toEqual([
    { to: 0, set: true },
    { to: 0, set: true },
    { to: -360, set: true },
  ])
})

test('the dismissible dock\'s layout animation: the open edge reflows on DefaultSpatial, the close edge on FastEffects, and the rows that come and go fade on FastEffects', () => {
  const opening = drawerDismissibleLayout(MD, true)
  const closing = drawerDismissibleLayout(MD, false)
  const spatial = springFrom(MD, 'defaultSpatial')
  const effects = springFrom(MD, 'fastEffects')
  // The two rows differ in the baseline (ζ 0.8 against 1.0), so a mix-up cannot pass.
  expect(spatial.damping).not.toBe(effects.damping)
  expect(opening.update).toEqual({ type: 'spring', springDamping: spatial.damping })
  expect(opening.duration).toBe(springLayout(spatial).duration)
  expect(closing.update).toEqual({ type: 'spring', springDamping: effects.damping })
  expect(closing.duration).toBe(springLayout(effects).duration)
  const fade = {
    type: 'spring',
    springDamping: springLayout(effects).springDamping,
    duration: springLayout(effects).duration,
    property: 'opacity',
  }
  for (const config of [opening, closing]) {
    expect(config.create).toEqual(fade)
    expect(config.delete).toEqual(fade)
  }
  // The rows are READ, not typed: a theme that patches the spatial spring moves the open edge
  // (and only it).
  const patched = themeOf(createThemeSource({
    reference: materialRef,
    system: extendSys(lightSys, {
      motion: {
        spring: {
          default: {
            spatial: { damping: 0.5 },
          },
        },
      },
    }),
  }))
  expect(drawerDismissibleLayout(patched, true).update?.springDamping).toBe(0.5)
  expect(drawerDismissibleLayout(patched, false).update?.springDamping).toBe(effects.damping)
})

/** A slide that records the calls the pan-end rule makes. */
function recordingSlide() {
  const calls: string[] = []
  const slide: DrawerSlide = {
    x: undefined as unknown as AnimatedValue,
    enter: async () => ({ finished: true }),
    exit: async () => ({ finished: true }),
    settle: async (velocity) => {
      calls.push(`settle(${velocity ?? 'none'})`)
      return { finished: true }
    },
    fling: (velocity) => {
      calls.push(`fling(${velocity})`)
    },
  }
  return { calls, slide }
}

test('pan-to-dismiss: a short or cancelled drag springs back with its release velocity; a drag past the distance or a fling dismisses, handing its velocity to the exit', () => {
  const { calls, slide } = recordingSlide()
  /** Whether the sheet shows; `accept` is whether the caller closes on a request. */
  let open = true
  let accept = true
  let dismisses = 0
  const panEnd = bindDrawerPanDismiss({
    panel: slide,
    width: 360,
    open: () => open,
    onDismiss: () => {
      dismisses += 1
      if (accept)
        open = false
    },
  })
  /** One pan that ended with its channel at `x`, released at `velocity` (points per second). */
  const pan = (x: number, velocity: number, cancelled = false) => {
    calls.length = 0
    panEnd({
      origin: { x: 0, y: 0 },
      translation: { x, y: 0 },
      velocity: { x: velocity, y: 0 },
      value: { x },
      cancelled,
    })
  }

  // Short of 0.4 × 360 = 144, and slow: it springs home with its release velocity.
  pan(-100, -100)
  expect(calls).toEqual(['settle(-100)'])
  expect(open).toBe(true)
  // A cancelled drag dismisses nothing, even past the distance and at a fling's speed.
  pan(-300, -900, true)
  expect(calls).toEqual(['settle(-900)'])
  expect(dismisses).toBe(0)
  // Past the distance at a crawl: the gesture closes, and hands its velocity to the exit.
  pan(-150, -50)
  expect(calls).toEqual(['fling(-50)'])
  expect([open, dismisses]).toEqual([false, 1])
  // A fling dismisses from hardly any travel…
  open = true
  pan(-40, -900)
  expect(calls).toEqual(['fling(-900)'])
  expect([open, dismisses]).toEqual([false, 2])
  // …a velocity the platform did not report (NaN) dismisses on travel alone, with no fling.
  open = true
  pan(-150, Number.NaN)
  expect(calls).toEqual([])
  expect([open, dismisses]).toEqual([false, 3])
  // A caller that refuses: the sheet springs home at rest speed (the fling pointed away).
  open = true
  accept = false
  pan(-200, -800)
  expect(calls).toEqual(['fling(-800)', 'settle(none)'])
  expect([open, dismisses]).toEqual([true, 4])
  // Once the sheet is closed the gesture owns nothing.
  open = false
  pan(-200, -800)
  expect(calls).toEqual([])
  expect(dismisses).toBe(4)
})
