/**
 * ScrollField — the paired text entry and the keyboard table.
 *
 * The text entry (guidelines §Support keyboard input, §Input behavior;
 * accessibility §Include both swipe & text input options) and the keyboard
 * table (accessibility §Keyboard navigation: Tab, Space/Enter, Up/Down — plus
 * the Home/End/Page keys a list takes) are state machines over the model, the
 * input layer, the steppers and the wheel: they are driven here directly, over
 * the real model and a wheel that records what it is asked. The first-Tab
 * keyboard flows — the keymap bindings, the entry taking and leaving the
 * focus — are mounted, through the fixture's own screens
 * (`tests/fixtures/scroll-field.tsx`, `host.params.screen`); the entry behind
 * a caller's toggle is `./scroll-field-playground.test.tsx`'s.
 */

import type { AnimatedValue, ViewRef } from 'nsh'
import type { ScrollFieldMode, ScrollFieldProps } from '../../../src/components/scroll-field'
import type { ScrollFieldModel } from '../../../src/components/scroll-field/model'
import type { ScrollFieldWheel } from '../../../src/components/scroll-field/wheel'
import type { SpringPreset } from '../../../src/foundation/motion'
import type { RippleApi } from '../../../src/foundation/ripple'

import { expect, open, test } from 'nsh/test'

import { SCROLL_FIELD_TOKEN_NAME, SCROLL_FIELD_TOKENS, scrollFieldParseInput } from '../../../src/components/scroll-field'
import { createScrollFieldInput } from '../../../src/components/scroll-field/input'
import { createScrollFieldSteppers } from '../../../src/components/scroll-field/keys'
import { createScrollFieldModel } from '../../../src/components/scroll-field/model'
import { createScrollFieldWheel } from '../../../src/components/scroll-field/wheel'

import { lightSys, materialRef } from '../../../src/foundation/theme/baseline'
import { componentTokenTree } from '../../../src/foundation/token/component-tokens'
import { createThemeSource, themeOf } from '../../../src/foundation/token/material-theme'
import { events, openPlayground } from '../../playground'

const FIXTURE = '../../fixtures/scroll-field.tsx'

/** The baseline theme, read without mounting anything. */
const THEME = createThemeSource({ reference: materialRef, system: lightSys })

/** One field under test: the real model, a recording wheel, and the input and stepper layers over both. */
interface Rig {
  model: ScrollFieldModel
  input: ReturnType<typeof createScrollFieldInput>
  steppers: ReturnType<typeof createScrollFieldSteppers>
  /** Every option the caller was asked for, in order. */
  commits: number[]
  /** The wheel's requests: `instant(n)` lands at once, `travel(n)` rides the spring. */
  requests: string[]
}

/**
 * Builds a rig. `accept: false` makes the caller refuse every change (the
 * `onValueChange` it was given still hears them); by default the caller takes
 * each one, as a controlled caller does.
 */
function rig(props: ScrollFieldProps, options: { accept?: boolean } = {}): Rig {
  const commits: number[] = []
  const requests: string[] = []
  const own: ScrollFieldProps = {
    ...props,
    onValueChange: (next) => {
      commits.push(next)
      if (options.accept !== false)
        own.value = next
      props.onValueChange?.(next)
    },
  }
  const model = createScrollFieldModel(own, {
    tokens: componentTokenTree(SCROLL_FIELD_TOKENS, THEME, SCROLL_FIELD_TOKEN_NAME),
    md: themeOf(THEME),
    ripple: { touchProps: {} } as unknown as RippleApi,
  })
  // The wheel commits as the real one does: through the caller, an option it does not already hold.
  const commit = (option: number) => {
    if (model.enabled() && option !== model.index())
      own.onValueChange?.(option)
  }
  const wheel = {
    cancelAnimation: () => {},
    scrollToOption: (option: number) => {
      if (!model.enabled())
        return
      requests.push(`instant(${option})`)
      commit(option)
    },
    animateScrollToOption: (option: number) => {
      if (!model.enabled())
        return Promise.resolve(false)
      requests.push(`travel(${option})`)
      commit(option)
      return Promise.resolve(true)
    },
  } as unknown as ScrollFieldWheel
  const input = createScrollFieldInput(model, wheel)
  const steppers = createScrollFieldSteppers(model, wheel, input)
  return {
    model,
    input,
    steppers,
    commits,
    requests,
  }
}

/* ─── the default reader ─── */

test('text entry reader: an option by its label, its first letters or its number', () => {
  const numbers = (index: number) => String(index).padStart(2, '0')
  const hours = (index: number) => `${index}:00`
  const planets = [
    'Mercury',
    'Venus',
    'Earth',
    'Mars',
    'Jupiter',
    'Saturn',
  ]
  const named = (index: number) => planets[index] ?? ''
  // The option's number, however it is padded.
  expect(scrollFieldParseInput('7', numbers, 24)).toBe(7)
  expect(scrollFieldParseInput(' 07 ', numbers, 24)).toBe(7)
  expect(scrollFieldParseInput('0', numbers, 24)).toBe(0)
  // A label, exactly, in any case and padding…
  expect(scrollFieldParseInput('7:00', hours, 24)).toBe(7)
  expect(scrollFieldParseInput(' EARTH ', named, 6)).toBe(2)
  expect(scrollFieldParseInput('SATURN', named, 6)).toBe(5)
  // …or by the letters it starts with (the first option whose label does).
  expect(scrollFieldParseInput('23:', hours, 24)).toBe(23)
  expect(scrollFieldParseInput('ven', named, 6)).toBe(1)
  expect(scrollFieldParseInput('e', named, 6)).toBe(2)
  // A number wins over a prefix: on an hour wheel "1" is one o'clock, not the first "1x".
  expect(scrollFieldParseInput('1', numbers, 24)).toBe(1)
  // With named options a digit still names the option's number.
  expect(scrollFieldParseInput('3', named, 6)).toBe(3)
  // Nothing names an option: blank text, a fraction, or a word no label starts with.
  expect(scrollFieldParseInput('', named, 6)).toBeNull()
  expect(scrollFieldParseInput('   ', named, 6)).toBeNull()
  expect(scrollFieldParseInput('7.5', numbers, 24)).toBeNull()
  expect(scrollFieldParseInput('pluto', named, 6)).toBeNull()
  // An index past the ends is read as typed: the entry refuses it (below), the reader does not.
  expect(scrollFieldParseInput('42', numbers, 24)).toBe(42)
  expect(scrollFieldParseInput('-1', numbers, 24)).toBe(-1)
})

/* ─── the text entry ─── */

test('text entry: a typed option commits at once and reads back in its label\'s form', () => {
  const { model, input, commits, requests } = rig({ count: 24, value: 7 })
  model.setMode('input')
  // The selected option however typed: already committed, so only its label returns.
  input.edit('7')
  expect(input.commit()).toBe(true)
  expect(model.inputText()).toBe('07')
  expect(requests).toEqual([])
  expect(commits).toEqual([])
  // Another option lands on the wheel at once.
  input.edit('19')
  expect(model.inputText()).toBe('19')
  expect(input.commit()).toBe(true)
  expect(requests).toEqual(['instant(19)'])
  expect(commits).toEqual([19])
  expect(model.index()).toBe(19)
  expect(model.inputText()).toBe('19')
})

test('text entry: what names no option falls back to the committed label and reports nothing', () => {
  const { model, input, commits, requests } = rig({ count: 10, value: 3 })
  model.setMode('input')
  for (const typed of ['42', '-1', '3.5', 'abc', '  ']) {
    input.edit(typed)
    expect(model.inputText()).toBe(typed)
    expect(input.commit()).toBe(false)
    expect(model.inputText()).toBe('03')
  }
  expect(requests).toEqual([])
  expect(commits).toEqual([])
})

test('text entry: what the entry shows after a commit is the option the caller holds — the new one, or the refused one', () => {
  // The caller refuses every change: the option is asked for, and the entry stays on the committed one.
  const refused = rig({ count: 10, value: 3 }, { accept: false })
  refused.model.setMode('input')
  refused.input.edit('4')
  expect(refused.input.commit()).toBe(true)
  expect(refused.requests).toEqual(['instant(4)'])
  expect(refused.commits).toEqual([4])
  expect(refused.model.inputText()).toBe('03')
  // The caller takes it: the entry shows the option asked for, in its label's form.
  const taken = rig({ count: 24, value: 3 })
  taken.model.setMode('input')
  taken.input.edit('4')
  expect(taken.input.commit()).toBe(true)
  expect(taken.model.inputText()).toBe('04')
  expect(taken.model.index()).toBe(4)
})

test('text entry: a caller\'s reader replaces the default one, and its index still has to be one the list holds', () => {
  const read: string[] = []
  const { model, input, requests } = rig({
    count: 10,
    value: 3,
    parseInput: (text) => {
      read.push(text)
      return text === 'four'
        ? 4
        : text === 'beyond'
          ? 42
          : null
    },
  })
  model.setMode('input')
  // The default reader would have read "4"; the caller's does not.
  input.edit('4')
  expect(input.commit()).toBe(false)
  expect(model.inputText()).toBe('03')
  input.edit('four')
  expect(input.commit()).toBe(true)
  expect(requests).toEqual(['instant(4)'])
  // A reader's index past the ends is refused like any other.
  input.edit('beyond')
  expect(input.commit()).toBe(false)
  expect(model.inputText()).toBe('04')
  expect(read).toEqual(['4', 'four', 'beyond'])
})

test('text entry: entering reports the mode; leaving drops the typed text and hands the focus back', async () => {
  const modes: ScrollFieldMode[] = []
  const focused: string[] = []
  const { model, input } = rig({
    count: 10,
    value: 3,
    onModeChange: next => modes.push(next),
  })
  model.fieldNode.node = {
    focus: () => focused.push('field'),
  } as unknown as ViewRef
  input.enter()
  expect(model.mode()).toBe('input')
  expect(modes).toEqual(['input'])
  expect(model.inputText()).toBe('03')
  input.edit('9')
  input.cancel()
  expect(model.mode()).toBe('scroll')
  expect(modes).toEqual(['input', 'scroll'])
  expect(model.inputText()).toBe('03')
  // The entry holds the focus until it unmounts with the mode: the wheel takes it back after.
  expect(focused).toEqual([])
  await new Promise(resolve => setTimeout(resolve, 0))
  expect(focused).toEqual(['field'])
  // Leaving a field that is already a wheel does nothing.
  input.cancel()
  expect(modes).toEqual(['input', 'scroll'])
})

test('text entry: a disabled field takes no entry, edit or commit, in either mode', () => {
  const off = rig({ count: 10, value: 3, disabled: true })
  off.input.enter()
  expect(off.model.mode()).toBe('scroll')
  off.input.edit('4')
  expect(off.model.inputText()).toBe('03')
  expect(off.input.commit()).toBe(false)
  const open = rig({
    count: 10,
    value: 3,
    mode: 'input',
    disabled: true,
  })
  open.input.edit('4')
  expect(open.model.inputText()).toBe('03')
  expect(open.input.commit()).toBe(false)
  expect(open.requests).toEqual([])
  // The wheel mode is no entry at all.
  const wheel = rig({ count: 10, value: 3 })
  wheel.input.edit('4')
  expect(wheel.model.inputText()).toBe('03')
  expect(wheel.input.commit()).toBe(false)
})

/* ─── the keyboard table ─── */

test('keyboard: the arrows step one option, wrapping while the list loops and stopping at a finite list\'s ends', () => {
  const loop = rig({ count: 10, value: 9 })
  loop.steppers.step(1)
  expect(loop.requests).toEqual(['travel(0)'])
  expect(loop.commits).toEqual([0])
  loop.steppers.step(-1)
  expect(loop.requests).toEqual(['travel(0)', 'travel(9)'])

  // While the wheel travels, the next step starts from the row it is heading to.
  const flying = rig({ count: 10, value: 3 })
  flying.model.animating.set(true)
  flying.model.targetOption.set(5)
  flying.steppers.step(1)
  expect(flying.requests).toEqual(['travel(6)'])

  const last = rig({ count: 10, value: 9, looping: false })
  last.steppers.step(1)
  expect(last.requests).toEqual(['travel(9)'])
  expect(last.commits).toEqual([])
  last.steppers.step(-1)
  expect(last.requests).toEqual(['travel(9)', 'travel(8)'])
  const first = rig({ count: 10, value: 0, looping: false })
  first.steppers.step(-1)
  expect(first.requests).toEqual(['travel(0)'])
  expect(first.commits).toEqual([])
})

test('keyboard: PageUp/PageDown step one page of the field; Home/End jump to its first or last option', () => {
  // A 200dp box over 52dp rows shows three whole rows: a page is two more options.
  const pages = rig({ count: 60, value: 30, height: 200 })
  pages.steppers.page(1)
  expect(pages.requests).toEqual(['travel(32)'])
  pages.steppers.page(-1)
  expect(pages.requests).toEqual(['travel(32)', 'travel(30)'])
  // A 120dp box shows the selected row and slivers of its neighbours: a page is one option.
  const short = rig({ count: 60, value: 30, height: 120 })
  short.steppers.page(1)
  expect(short.requests).toEqual(['travel(31)'])
  // A page stops at a finite list's ends.
  const edge = rig({
    count: 60,
    value: 59,
    looping: false,
    height: 200,
  })
  edge.steppers.page(1)
  expect(edge.requests).toEqual(['travel(59)'])

  const ends = rig({ count: 60, value: 30 })
  ends.steppers.jumpToEdge('last')
  expect(ends.requests).toEqual(['travel(59)'])
  ends.steppers.jumpToEdge('first')
  expect(ends.requests).toEqual(['travel(59)', 'travel(0)'])
})

test('keyboard: Space/Enter swaps the wheel for the text entry when it is allowed, otherwise confirms the selection', () => {
  const paired = rig({ count: 10, value: 3, allowTextInput: true })
  paired.steppers.activate()
  expect(paired.model.mode()).toBe('input')
  expect(paired.model.inputText()).toBe('03')
  expect(paired.requests).toEqual([])

  // Confirming: a wheel still travelling lands on its target at once…
  const flying = rig({ count: 10, value: 3 })
  flying.model.animating.set(true)
  flying.model.targetOption.set(6)
  flying.steppers.activate()
  expect(flying.requests).toEqual(['instant(6)'])
  expect(flying.commits).toEqual([6])
  // …and a resting one has nothing to confirm.
  const resting = rig({ count: 10, value: 3 })
  resting.steppers.activate()
  expect(resting.requests).toEqual([])
  expect(resting.commits).toEqual([])
})

test('keyboard: a disabled field, or one swapped to its text entry, takes no wheel key', () => {
  const off = rig({ count: 10, value: 3, disabled: true })
  off.steppers.step(1)
  off.steppers.page(1)
  off.steppers.jumpToEdge('first')
  off.steppers.activate()
  expect(off.requests).toEqual([])
  expect(off.commits).toEqual([])
  expect(off.model.mode()).toBe('scroll')

  // In the entry the keys are the input's: the wheel neither steps nor confirms, and Space/Enter
  // do not enter twice.
  const entry = rig({
    count: 10,
    value: 3,
    mode: 'input',
    allowTextInput: true,
  })
  entry.steppers.step(1)
  entry.steppers.page(-1)
  entry.steppers.jumpToEdge('last')
  entry.model.animating.set(true)
  entry.model.targetOption.set(6)
  entry.steppers.activate()
  expect(entry.requests).toEqual([])
  expect(entry.commits).toEqual([])
})

/* ─── the wheel the keys drive ─── */

/** A wheel whose position records each spring it is asked to run. */
function recordingWheel(r: Rig) {
  const springs: Array<{ to: number, config: SpringPreset }> = []
  let value = r.model.index()
  const position = {
    set: (next: number) => {
      value = next
    },
    stop: () => {},
    getValue: async () => value,
    spring: (to: number, config: SpringPreset) => {
      springs.push({ to, config })
      value = to
      return Promise.resolve({ finished: true })
    },
  } as unknown as AnimatedValue
  const wheel = createScrollFieldWheel(Object.assign(r.model, { position }))
  return { wheel, springs, commits: r.commits }
}

test('wheel: the caller\'s selection spring carries the wheel, and the default one is a spring', async () => {
  const spec: SpringPreset = { stiffness: 400, damping: 16, mass: 1 }
  const custom = recordingWheel(rig({ count: 10, value: 3, selectionAnimationSpec: spec }))
  expect(await custom.wheel.animateScrollToOption(5)).toBe(true)
  expect(custom.springs).toEqual([
    { to: 5, config: spec },
  ])
  expect(custom.commits).toEqual([5])

  const dflt = recordingWheel(rig({ count: 10, value: 3 }))
  await dflt.wheel.animateScrollToOption(5)
  expect(dflt.springs.length).toBe(1)
  const config = dflt.springs[0].config
  expect(config.stiffness).toBeGreaterThan(0)
  expect(config.damping).toBeGreaterThan(0)
})

test('wheel: a finite list never wraps its travel, and a looping one takes the short way between its ends', async () => {
  const finite = recordingWheel(rig({ count: 10, value: 0, looping: false }))
  // A request before the first option is the first option: nothing to travel.
  expect(await finite.wheel.animateScrollToOption(-3)).toBe(true)
  expect(finite.springs).toEqual([])
  // One past the last is the last.
  await finite.wheel.animateScrollToOption(12)
  expect(finite.springs.map(spring => spring.to)).toEqual([9])

  const loop = recordingWheel(rig({ count: 10, value: 9 }))
  await loop.wheel.animateScrollToOption(0)
  // The row one past the last IS the first option: one row up, not nine down.
  expect(loop.springs.map(spring => spring.to)).toEqual([10])
})

/* ─── mounted: the first-Tab keyboard flows ─── */

test('keyboard: Space swaps the focused wheel for its text entry, Enter commits, Escape returns to the wheel', async () => {
  const app = await open(FIXTURE, {
    clock: {},
    platform: 'macos',
    host: {
      params: { screen: 'keyboard' },
    },
  })
  expect(app.texts()).toContain('entry:9 mode:scroll')
  // Tab lands on the wheel; Space activates it (accessibility §Keyboard navigation).
  await app.keyboard.press('tab')
  await app.keyboard.press('space')
  await app.waitFor('text:entry:9 mode:input')
  // The wheel's adjustable element gave way to the entry, which carries the field's name.
  expect(app.count('role:adjustable[Entry value 0 to 9]')).toBe(0)
  expect(app.count('id:sf-kb-entry-input')).toBe(1)
  expect(app.count('label:Entry value 0 to 9')).toBe(1)
  expect(app.value('id:sf-kb-entry-input')).toBe('09')

  // The entry commits what it reads…
  await app.clear('id:sf-kb-entry-input')
  await app.type('id:sf-kb-entry-input', '4')
  await app.submit('id:sf-kb-entry-input')
  await app.waitFor('text:entry:4 mode:input')
  expect(app.value('id:sf-kb-entry-input')).toBe('04')
  // …and falls back on what names no option.
  await app.clear('id:sf-kb-entry-input')
  await app.type('id:sf-kb-entry-input', '42')
  await app.submit('id:sf-kb-entry-input')
  expect(app.value('id:sf-kb-entry-input')).toBe('04')
  expect(app.texts()).toContain('entry:4 mode:input')

  // Escape leaves the entry: the wheel is back, with the focus.
  await app.keyboard.press('escape')
  await app.waitFor('text:entry:4 mode:scroll')
  expect(app.count('id:sf-kb-entry-input')).toBe(0)
  expect(app.count('role:adjustable[Entry value 0 to 9]')).toBe(1)
  await app.keyboard.press('down')
  await app.waitFor('text:entry:5 mode:scroll')
  // Enter activates too.
  await app.keyboard.press('enter')
  await app.waitFor('text:entry:5 mode:input')
})

test('keyboard: Escape is scoped to the focused text entry and leaves another control\'s focus alone', async () => {
  // The playground's keyboard toggle is the other focused control beside the entry.
  const app = await openPlayground(
    'scroll-field',
    { count: 10, value: 3, textInput: true },
    { platform: 'macos' },
  )
  await app.press('id:subject-keyboard')
  await app.waitFor('id:subject-input')
  // Tab moves the keyboard focus out of the entry onto the toggle beside it.
  await app.keyboard.press('tab')
  await app.keyboard.press('escape')
  // The unfocused entry keeps its Escape: the field stays in input mode, entry mounted.
  expect(app.count('id:subject-input')).toBe(1)
  expect(events(app, 'onModeChange').map(event => event.detail)).toEqual(['input'])
  // The toggle still holds the focus, so Space presses it and hands back to the wheel.
  await app.keyboard.press('space')
  await app.waitFor('text:onModeChange scroll')
  expect(events(app, 'onModeChange').map(event => event.detail)).toEqual(['input', 'scroll'])
  expect(app.count('id:subject-input')).toBe(0)
})

test('click to focus: a press on the input-mode box keeps the entry mounted and its edits landing; an unfocused entry regains focus from the box', async () => {
  const app = await open(FIXTURE, {
    clock: {},
    platform: 'macos',
    host: {
      params: { screen: 'keyboard' },
    },
  })
  expect(app.texts()).toContain('entry:9 mode:scroll')
  // Tab lands on the wheel; Space swaps it for the entry, which takes the focus.
  await app.keyboard.press('tab')
  await app.keyboard.press('space')
  await app.waitFor('text:entry:9 mode:input')
  // 4pt inside the box's top-left corner: its padding around the entry. Headless never blurs an
  // input when a press lands elsewhere, so the mode/input check guards the box handler itself (no
  // mode exit, no blur-commit); the focus call is proven by the next key and submit landing.
  await app.press('id:sf-kb-entry', {
    position: { x: 4, y: 4 },
  })
  expect(app.texts()).toContain('entry:9 mode:input')
  expect(app.count('id:sf-kb-entry-input')).toBe(1)
  await app.keyboard.press('5')
  await app.submit('id:sf-kb-entry-input')
  await app.waitFor('text:entry:5 mode:input')

  // The entry behind a caller's toggle: blur it onto the toggle, then press the box to regain it.
  const other = await openPlayground(
    'scroll-field',
    { count: 10, value: 3, textInput: true },
    { platform: 'macos' },
  )
  await other.press('id:subject-keyboard')
  await other.waitFor('id:subject-input')
  await other.keyboard.press('tab')
  expect(other.value('id:subject-input')).toBe('03')
  await other.press('id:subject', {
    position: { x: 4, y: 4 },
  })
  await other.keyboard.press('5')
  await other.waitUntil(() => other.value('id:subject-input') !== '03')
})

test('keyboard: Home/End jump to a finite list\'s first and last option, where the arrows stop; Page keys step a page', async () => {
  const app = await open(FIXTURE, {
    clock: {},
    platform: 'macos',
    host: {
      params: { screen: 'edges' },
    },
  })
  expect(app.texts()).toContain('edge:5')
  await app.keyboard.press('tab')
  await app.keyboard.press('end')
  await app.waitFor('text:edge:9')
  // The last option of a finite list: the arrow down stays on it.
  await app.keyboard.press('down')
  await app.waitFor('text:edge:9')
  await app.keyboard.press('home')
  await app.waitFor('text:edge:0')
  // …and the arrow up stays on the first.
  await app.keyboard.press('up')
  await app.waitFor('text:edge:0')
  // A page of the 200dp field is two options.
  await app.keyboard.press('pagedown')
  await app.waitFor('text:edge:2')
  await app.keyboard.press('pageup')
  await app.waitFor('text:edge:0')
})
