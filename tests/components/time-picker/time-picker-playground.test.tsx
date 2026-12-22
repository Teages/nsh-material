/**
 * Time pickers — the prop combinations, driven through the time-pickers
 * playground.
 *
 * The playground's knobs are the family's props and its `component` knob picks
 * the surface, so a combination is an address
 * (`component=input&variant=12&vibrant=true&value=07:15`) rather than a
 * fixture row. What is asserted is the components': the role/name each surface
 * leaves, which surface a `component`/`mode`/`layout` value renders, the
 * display toggles' roles and states with their phase reports, the dial-drag
 * and wheel reports (their payloads), the
 * disabled/confirm/cancel gates and the constrained-viewport fallback. The
 * playground's own wiring is `playgrounds/time-pickers/time-pickers.test.tsx`'s.
 *
 * The keyboard walk (its first Tab stops) and the fixture's test-only scrim
 * offset stay on `tests/fixtures/time-picker.tsx`.
 */

import type { App } from 'nsh/test'

import { expect, test } from 'nsh/test'
import { events, openPlayground } from '../../playground'

const COMPONENTS = [
  'dial',
  'input',
  'switchable',
  'scroll',
] as const
const VARIANTS = ['24', '12'] as const
const LAYOUTS = ['auto', 'horizontal', 'vertical'] as const

function openTimePickers(
  params: Record<string, unknown> = {},
  options: { width?: number, height?: number, platform?: 'android' | 'web' | 'macos' } = {},
): Promise<App> {
  return openPlayground('time-pickers', params, options)
}

/** The values the subject reported through one callback, in order. */
function reported(app: App, name: string): unknown[] {
  return events(app, name).map(event => event.detail)
}

/** The last value the subject reported through one callback. */
function lastReport(app: App, name: string): unknown {
  return reported(app, name).at(-1)
}

test('the dial face: a named live-selection group per phase, its numbered buttons and the 24h rings', async () => {
  const app = await openTimePickers({ component: 'dial', value: '09:30' })
  // The face's live-selection label names a role="group" (a bare labelled
  // wrapper would be ONE iOS element and hide the number buttons inside it).
  expect(app.count('id:subject >> role:group[Time — hour 9 of 24]')).toBe(1)
  expect(app.count('id:subject >> role:button[Hour 7 of 24]')).toBe(1)
  expect(app.count('id:subject >> role:button[Hour 19 of 24]')).toBe(1)
  // A number press reports its hour and advances to the minute phase, which
  // names its own group and swaps the rings.
  await app.press('id:subject-dial-hour-7')
  expect(lastReport(app, 'onPhaseChange')).toBe('minute')
  expect(lastReport(app, 'onChange')).toBe('07:30')
  expect(app.count('role:group[Time — minute 30 of 60]')).toBe(1)
  expect(app.shows('id:subject-dial-hour-7')).toBe(false)
  await app.press('id:subject-dial-minute-45')
  expect(lastReport(app, 'onChange')).toBe('07:45')
  // The inner 24h ring reaches the PM hours. Selecting the hour phase is a press on the
  // hour toggle (the display fields are toggles, not text inputs).
  await app.press('id:subject-hour-field')
  await app.press('id:subject-dial-hour-19-inner')
  expect(lastReport(app, 'onChange')).toBe('19:45')
  // The 12 o'clock outer slot is midnight, the inner one noon.
  await app.press('id:subject-hour-field')
  await app.press('id:subject-dial-hour-12')
  expect(lastReport(app, 'onChange')).toBe('00:45')
  await app.press('id:subject-hour-field')
  await app.press('id:subject-dial-hour-12-inner')
  expect(lastReport(app, 'onChange')).toBe('12:45')
})

test('every 12h surface names its AM/PM pair; the dial keeps its period and the column moves it', async () => {
  const dial = await openTimePickers({ component: 'dial', variant: '12', value: '21:05' })
  expect(dial.count('role:group[Time — hour 9 of 12]')).toBe(1)
  expect(dial.count('role:radiogroup[AM or PM]')).toBe(1)
  expect(dial.count('role:radio[AM]')).toBe(1)
  expect(dial.count('role:radio[PM]')).toBe(1)
  // The 12h face has no inner ring.
  expect(dial.shows('id:subject-dial-hour-19-inner')).toBe(false)
  await dial.press('id:subject-dial-hour-7')
  expect(lastReport(dial, 'onChange')).toBe('19:05')
  await dial.press('id:subject-ampm-AM')
  expect(lastReport(dial, 'onChange')).toBe('07:05')
  // Still a radio group: the pressed half is the checked one and the other is not.
  expect(dial.accessibility('id:subject-ampm-AM')?.checked).toBe('true')
  expect(dial.accessibility('id:subject-ampm-PM')?.checked).toBe('false')
  // The input and the scroll field carry the same named pair.
  for (const component of ['input', 'scroll'] as const) {
    const app = await openTimePickers({ component, variant: '12', value: '07:15' })
    expect(app.count('role:radiogroup[AM or PM]')).toBe(1)
    expect(app.count('role:radio[AM]')).toBe(1)
    expect(app.count('role:radio[PM]')).toBe(1)
  }
})

test('every component × clock renders its surface, and the face number keeps the half-day', async () => {
  for (const component of COMPONENTS) {
    for (const variant of VARIANTS) {
      const app = await openTimePickers({ component, variant, value: '09:30' })
      const surface = component === 'input' || component === 'scroll'
        ? `id:subject-hour`
        : component === 'switchable'
          ? 'id:subject-clock-dial-hour-7'
          : 'id:subject-dial-hour-7'
      expect(app.shows(surface)).toBe(true)
      // The 12h face adds its half-day pair to every surface.
      expect(app.count('role:radiogroup[AM or PM]')).toBe(variant === '12'
        ? 1
        : 0)
    }
  }
  // The hour report itself, once per clock: the face number keeps the
  // half-day on the 12h clock.
  const dial12 = await openTimePickers({ component: 'dial', variant: '12', value: '21:30' })
  await dial12.press('id:subject-dial-hour-7')
  expect(lastReport(dial12, 'onChange')).toBe('19:30')
  const dial24 = await openTimePickers({ component: 'dial', value: '09:30' })
  await dial24.press('id:subject-dial-hour-7')
  expect(lastReport(dial24, 'onChange')).toBe('07:30')
})

test('the input fields carry the hub names, and the steppers speak one minute', async () => {
  const app = await openTimePickers({ component: 'input', variant: '12', value: '07:15' })
  // accessibility.md input selector: "Hour input (input picker) | Hour",
  // "Minutes input | Minute". A caller accessibilityLabel is the optional
  // prefix; the visible headline does not rename them.
  expect(app.count('label:Hour')).toBe(1)
  expect(app.count('label:Minute')).toBe(1)
  expect(app.value('id:subject-hour')).toBe('07')
  expect(app.value('id:subject-minute')).toBe('15')
  // The legacy steppers are outside the M3 table; their spoken step is still
  // grammatical at one (the old string said "1 minutes").
  expect(app.count('label:Decrease Time by 1 minute')).toBe(1)
  expect(app.count('label:Increase Time by 1 minute')).toBe(1)
  expect(app.count('label:Decrease Time by 1 minutes')).toBe(0)
  // `steppers={false}` drops the controls and keeps the fields.
  const bare = await openTimePickers({ component: 'input', steppers: false })
  expect(bare.shows('id:subject-step-down')).toBe(false)
  expect(bare.count('label:Decrease Time by 1 minute')).toBe(0)
  expect(bare.shows('id:subject-hour')).toBe(true)
})

test('the switchable: the mode toggle names its target, the value survives the swap and typing flows back', async () => {
  const app = await openTimePickers({ component: 'switchable', value: '09:30' })
  // accessibility.md: "Keyboard button | Toggle input picker | Button";
  // "Clock button | Toggle dial picker | Button".
  expect(app.count('label:Toggle input picker')).toBe(1)
  await app.press('id:subject-clock-dial-hour-7')
  expect(lastReport(app, 'onChange')).toBe('07:30')
  await app.press('id:subject-toggle')
  expect(app.count('label:Toggle dial picker')).toBe(1)
  expect(lastReport(app, 'onModeChange')).toBe('input')
  // The same value, shown by the input's own fields.
  expect(app.value('id:subject-input-hour')).toBe('07')
  expect(app.value('id:subject-input-minute')).toBe('30')
  // A typed edit flows back through the same onChange.
  await app.clear('id:subject-input-minute')
  await app.type('id:subject-input-minute', '45')
  expect(lastReport(app, 'onChange')).toBe('07:45')
  // Back to the dial: the value AND the minute phase it was left on.
  await app.press('id:subject-toggle')
  expect(app.shows('id:subject-clock-dial-minute-45')).toBe(true)
  expect(app.shows('id:subject-clock-dial-hour-7')).toBe(false)
})

test('the dialog: a named card over a hidden backdrop, its actions gated by confirm and cancel', async () => {
  for (const confirm of [false, true]) {
    for (const cancel of [false, true]) {
      const app = await openTimePickers({
        component: 'dialog',
        confirm,
        cancel,
        value: '09:30',
      })
      await app.press('id:subject')
      await app.waitFor('id:subject-dialog')
      // The card is the named group (the audited dialog pattern); the scrim
      // has no role or name of its own, so the card's controls stay in the
      // tree. The old scrim's role="alert" is gone.
      expect(app.count('role:group[Select time]')).toBe(1)
      expect(app.count('label:Select time')).toBe(1)
      expect(app.count('role:alert')).toBe(0)
      // The dial mode mounts the clock, not the input.
      expect(app.count('id:subject-dialog >> role:button[Hour 10 of 24]')).toBe(1)
      expect(app.shows('id:subject-dialog-input')).toBe(false)
      expect(app.count('id:subject-dialog >> role:button[OK]')).toBe(confirm
        ? 1
        : 0)
      expect(app.count('id:subject-dialog >> role:button[Cancel]')).toBe(cancel
        ? 1
        : 0)
      if (cancel) {
        // A cancel exits through the family path; the draft never commits.
        await app.press('id:subject-dialog-cancel')
        await app.waitFor('id:subject-dialog', { state: 'gone' })
        expect(events(app, 'onChange')).toEqual([])
      }
    }
  }
  // A confirm commits the draft the dial reported.
  const app = await openTimePickers({ component: 'dialog', value: '09:30' })
  await app.press('id:subject')
  await app.waitFor('id:subject-dialog')
  await app.press('id:subject-dialog-clock-dial-hour-10')
  await app.waitFor('text:10:30 · 10:30 AM')
  // The dialog's onChange is the COMMIT: the draft only reaches the caller
  // when the confirm action presses it.
  await app.press('id:subject-dialog-confirm')
  await app.waitFor('id:subject-dialog', { state: 'gone' })
  expect(lastReport(app, 'onChange')).toBe('10:30')
  expect(events(app, 'onConfirm')).toHaveLength(1)
  // An empty value commits nothing: the confirm reports `undefined` (the
  // playground posts it as "none") instead of inventing a time.
  const empty = await openTimePickers({ component: 'dialog', value: '' })
  await empty.press('id:subject')
  await empty.waitFor('id:subject-dialog')
  expect(empty.shows('text:No time selected')).toBe(true)
  await empty.press('id:subject-dialog-confirm')
  expect(lastReport(empty, 'onChange')).toBe('none')
})

test('the dialog falls back to the input picker in a constrained viewport', async () => {
  // The default window fits the dial chrome: the dial mode renders the face.
  const tall = await openTimePickers({ component: 'dialog' })
  await tall.press('id:subject')
  await tall.waitFor('id:subject-dialog')
  await tall.waitFor('id:subject-dialog-clock-dial-hour-10')
  expect(tall.shows('id:subject-dialog-input-hour')).toBe(false)
  // A 500pt-tall window cannot fit the 256dp face plus the card chrome: the
  // dialog falls back to the input picker (guidelines.md §Adaptive design /
  // §Density: "use an input picker"), never a clipped/scrolling dial.
  const short = await openTimePickers({ component: 'dialog' }, { width: 390, height: 500 })
  await short.press('id:subject')
  await short.waitFor('id:subject-dialog')
  await short.waitFor('id:subject-dialog-input-hour')
  expect(short.shows('id:subject-dialog-clock-dial')).toBe(false)
  expect(short.shows('id:subject-dialog-clock-dial-hour-10')).toBe(false)
  // The fallback keeps the input path's actions.
  expect(short.shows('id:subject-dialog-cancel')).toBe(true)
  expect(short.shows('id:subject-dialog-confirm')).toBe(true)
})

test('layout: the window picks the form, an explicit layout wins, and the 12h period row follows', async () => {
  const landscape = await openTimePickers({ component: 'dial' }, { width: 900, height: 420 })
  // The dial's `auto` layout follows the window: the display column beside
  // the face (guidelines.md §Landscape orientation), both still present.
  expect(landscape.shows('id:subject-layout-horizontal')).toBe(true)
  expect(landscape.shows('id:subject-layout-vertical')).toBe(false)
  expect(landscape.shows('id:subject-hour-field')).toBe(true)
  expect(landscape.shows('id:subject-dial-hour-7')).toBe(true)
  // The 12h period selector uses the published horizontal row under the
  // fields, its two radio halves intact.
  const wide12 = await openTimePickers({ component: 'dial', variant: '12' }, { width: 900, height: 420 })
  expect(wide12.shows('id:subject-ampm-horizontal')).toBe(true)
  expect(wide12.count('id:subject-ampm-horizontal >> role:radio[AM]')).toBe(1)

  const portrait = await openTimePickers({ component: 'dial' }, { width: 390, height: 844 })
  expect(portrait.shows('id:subject-layout-vertical')).toBe(true)
  expect(portrait.shows('id:subject-layout-horizontal')).toBe(false)
  // The vertical 12h period selector is the column beside the fields.
  const portrait12 = await openTimePickers({ component: 'dial', variant: '12' }, { width: 390, height: 844 })
  expect(portrait12.shows('id:subject-ampm')).toBe(true)
  expect(portrait12.shows('id:subject-ampm-horizontal')).toBe(false)

  // An explicit layout overrides the window rule, both ways.
  for (const layout of LAYOUTS.filter(layout => layout !== 'auto')) {
    for (const window of [
      { width: 900, height: 420 },
      { width: 390, height: 844 },
    ]) {
      const explicit = await openTimePickers({ component: 'dial', layout }, window)
      expect(explicit.shows(`id:subject-layout-${layout}`)).toBe(true)
      expect(explicit.shows(`id:subject-layout-${layout === 'horizontal'
        ? 'vertical'
        : 'horizontal'}`)).toBe(false)
    }
  }
})

test('the dial display fields are toggles, not text inputs: a press switches the phase and never edits the time', async () => {
  const app = await openTimePickers({ component: 'dial', value: '09:30' })
  const hour = 'id:subject-hour-field'
  const minute = 'id:subject-minute-field'
  // accessibility.md §Labeling elements: "On dial time pickers, the fields are toggles, not
  // directly editable text fields" (hub role: Toggle). Each is one button whose selected
  // state is the dial's phase, named as before.
  const hourNode = app.accessibility(hour)
  expect(hourNode?.role).toBe('button')
  expect(hourNode?.selected).toBe(true)
  expect(hourNode?.name).toBe('Time — hour 09')
  const minuteNode = app.accessibility(minute)
  expect(minuteNode?.role).toBe('button')
  expect(minuteNode?.selected).toBe(false)
  expect(minuteNode?.name).toBe('Time — minute 30')
  // No text field: nothing reads back as an input's value, and nothing can be typed into one.
  expect(app.value(hour)).toBeNull()
  await expect(() => app.clear(minute)).rejects.toThrow()
  // A press on the minute toggle moves the phase to it — reported once — and the face follows.
  await app.press(minute)
  expect(reported(app, 'onPhaseChange')).toEqual(['minute'])
  expect(app.accessibility(minute)?.selected).toBe(true)
  expect(app.accessibility(hour)?.selected).toBe(false)
  expect(app.count('id:subject >> role:group[Time — minute 30 of 60]')).toBe(1)
  // Pressing the already-active field is no phase change: nothing more is reported.
  await app.press(minute)
  expect(reported(app, 'onPhaseChange')).toEqual(['minute'])
  // The hour toggle brings the hour phase back. A toggle moves the selection only: the time
  // itself never changed.
  await app.press(hour)
  expect(lastReport(app, 'onPhaseChange')).toBe('hour')
  expect(app.accessibility(hour)?.selected).toBe(true)
  expect(events(app, 'onChange')).toEqual([])
})

test('the input picker keeps its text fields: the same hour slot is an editable input there', async () => {
  // The counterpart of the dial's toggles — accessibility.md: "On input time pickers, the
  // fields are text inputs": the value reads back, and typing edits it.
  const app = await openTimePickers({ component: 'input', value: '09:30' })
  expect(app.value('id:subject-hour')).toBe('09')
  await app.clear('id:subject-hour')
  await app.type('id:subject-hour', '7')
  expect(lastReport(app, 'onChange')).toBe('07:30')
})

test('the hour face: a drag that starts on a number moves the selection and advances', async () => {
  const app = await openTimePickers({ component: 'dial', value: '09:30' })
  // 12 sits 101dp above the center; the 3 o'clock point is (+101, +101) away.
  await app.drag('id:subject-dial-hour-12', { x: 101, y: 101 })
  expect(lastReport(app, 'onChange')).toBe('03:30')
  expect(lastReport(app, 'onPhaseChange')).toBe('minute')
})

test('the minute face: a drag maps the bearing, quadrant by quadrant', async () => {
  const app = await openTimePickers({ component: 'dial', value: '00:00' })
  // The outer 12 advances to the minute phase with midnight selected.
  await app.press('id:subject-dial-hour-12')
  expect(app.shows('id:subject-dial-minute-30')).toBe(true)
  // The drag starts at the middle of the face and ends 80dp away: the
  // resulting bearing is the value.
  await app.drag('id:subject-dial', { x: 0, y: 80 })
  expect(lastReport(app, 'onChange')).toBe('00:30')
  await app.drag('id:subject-dial', { x: 80, y: 0 })
  expect(lastReport(app, 'onChange')).toBe('00:15')
  await app.drag('id:subject-dial', { x: -80, y: 0 })
  expect(lastReport(app, 'onChange')).toBe('00:45')
  await app.drag('id:subject-dial', { x: 0, y: -80 })
  expect(lastReport(app, 'onChange')).toBe('00:00')
})

test('the scroll field reports the wheel it lands on', async () => {
  const app = await openTimePickers({ component: 'scroll', value: '08:20' })
  // One row is 52dp: a 60dp drag moves the wheel by one hour.
  await app.drag('id:subject-hour', { x: 0, y: -60 })
  expect(lastReport(app, 'onChange')).toBe('09:20')
  // Two rows back for the minutes (104dp).
  await app.drag('id:subject-minute', { x: 0, y: -104 })
  expect(lastReport(app, 'onChange')).toBe('09:22')
  // Down again: the wheel walks back.
  await app.drag('id:subject-hour', { x: 0, y: 60 })
  expect(lastReport(app, 'onChange')).toBe('08:22')
})

test('disabled gates every surface and keeps its content', async () => {
  // The dial keeps its numbers rendered but inert.
  const dial = await openTimePickers({ component: 'dial', disabled: true, value: '09:30' })
  expect(dial.shows('label:Hour 7 of 24')).toBe(true)
  expect(dial.enabled('id:subject-dial-hour-7')).toBe(false)
  expect(dial.enabled('id:subject-hour-field')).toBe(false)
  expect(dial.accessibility('id:subject-hour-field')?.disabled).toBe(true)
  await expect(() => dial.press('id:subject-dial-hour-7')).rejects.toThrow()
  expect(events(dial, 'onChange')).toEqual([])
  // The 12h pair follows the same gate (and is live when the control is).
  const dial12 = await openTimePickers({ component: 'dial', variant: '12', value: '09:30' })
  expect(dial12.enabled('id:subject-ampm-AM')).toBe(true)
  // The input's field, the scroll's wheel and the switchable's clock follow.
  const surfaces = [
    { component: 'input', field: 'id:subject-hour' },
    { component: 'scroll', field: 'id:subject-hour' },
    { component: 'switchable', field: 'id:subject-clock-dial-hour-7' },
  ] as const
  for (const { component, field } of surfaces) {
    const off = await openTimePickers({ component, disabled: true, value: '09:30' })
    expect(off.enabled(field)).toBe(false)
    await expect(() => off.press(field)).rejects.toThrow()
  }
})

test('vibrant: the dial and the input both report through onChange', async () => {
  const dial = await openTimePickers({ component: 'dial', vibrant: true, value: '18:45' })
  await dial.press('id:subject-dial-hour-6')
  expect(lastReport(dial, 'onChange')).toBe('06:45')
  // The vibrant input is a real field pair — the hour field types like the
  // standard one.
  const input = await openTimePickers({
    component: 'input',
    vibrant: true,
    variant: '12',
    value: '07:15',
  })
  await input.clear('id:subject-hour')
  await input.type('id:subject-hour', '11')
  expect(lastReport(input, 'onChange')).toBe('11:15')
})

test('uncontained: the picker renders without the container and still reports', async () => {
  const app = await openTimePickers({ component: 'dial', contained: false, value: '10:10' })
  await app.press('id:subject-dial-hour-11')
  expect(lastReport(app, 'onChange')).toBe('11:10')
  // The hour ring is gone once the phase advances; the minute ring is up.
  expect(app.shows('id:subject-dial-hour-11')).toBe(false)
  expect(app.shows('id:subject-dial-minute-10')).toBe(true)
})
