/**
 * TextField — the prop combinations, driven through the text fields playground.
 *
 * The playground's knobs are the three field components' props and its examples
 * sweep one of them with the others held, so a combination is an address
 * (`view=disabled&variant=filled`) rather than a fixture row. What is asserted
 * is the component's: the edit each variant reports, the error group (icon,
 * spoken name, the alert on the supporting text) and that it still edits, the
 * `disabled`/`readOnly` gates, the uncapped counter, the multiline entry, the
 * accessible name a label leaves, the resting label's start (aligned with the
 * input text past a leading icon and a prefix), the secure field's visibility
 * toggle and the platform branches. The playground's own wiring is
 * `playgrounds/text-fields/text-fields.test.tsx`'s.
 */

import type { App } from 'nsh/test'

import { expect, test } from 'nsh/test'
import { events, openPlayground } from '../../playground'

const VARIANTS = ['outlined', 'filled'] as const

function openTextFields(
  params: Record<string, unknown> = {},
  options: { platform?: 'android' | 'web' } = {},
): Promise<App> {
  return openPlayground('text-fields', params, options)
}

/** The text each edit asked the caller for, in order, and the last one. */
function edits(app: App): unknown[] {
  return events(app, 'onChange').map(event => event.detail)
}

function lastEdit(app: App): unknown {
  const all = edits(app)
  return all[all.length - 1]
}

/**
 * Where the resting label's box starts against the input cell's, in the root's
 * points. The prefix width arrives from an onLayout pass, so the frame is
 * stepped until the box settles (a measured field converges in one frame).
 */
async function restingStarts(app: App, id: string): Promise<{ label: number, input: number }> {
  const read = () => ({
    label: app.layout(`id:${id}-label`)?.x,
    input: app.layout(`id:${id}-input`)?.x,
  })
  let seen = read()
  for (let frame = 0; frame < 20 && seen.label !== seen.input; frame++) {
    await app.wait(16)
    seen = read()
  }
  return { label: seen.label!, input: seen.input! }
}

test('the resting label starts where the input text does, past a leading icon and a prefix', async () => {
  // guidelines.md "Label text": "Label text should be aligned with the input text";
  // specs.md measures that start as 12dp padding + 24dp icon + 16dp gap beside an
  // icon, and as the prefix's own width when there is one. The float is a
  // transform, so the box keeps the resting start either way and the notch is
  // still cut at the content padding.
  for (const variant of VARIANTS) {
    const plain = await openTextFields({ variant, label: 'Email' })
    const idle = await restingStarts(plain, 'subject')
    expect(idle.label).toBe(idle.input)

    const icons = await openTextFields({ view: 'leading-icon', variant })
    const field = (name: string) => icons.layout(`id:subject-${name}-field`)!.x
    const none = await restingStarts(icons, 'subject-none')
    const search = await restingStarts(icons, 'subject-search')
    const mail = await restingStarts(icons, 'subject-mail')
    for (const run of [none, search, mail])
      expect(run.label).toBe(run.input)
    // The icon row starts the label 12 + 24 + 16 past the container's leading
    // edge, the no-icon row 16 (the hub's padding table).
    expect(search.label - field('search')).toBe(52)
    expect(none.label - field('none')).toBe(16)
    expect(mail.label - field('mail')).toBe(52)
  }

  // A live flip on the mounted field moves the label with the icon — the read
  // follows the prop, it is not a value taken at mount.
  const app = await openTextFields({ label: 'Search' })
  await restingStarts(app, 'subject')
  await app.press('id:expand')
  await app.waitFor('id:panel')
  await app.press('id:knob-leadingIcon-search')
  const flipped = await restingStarts(app, 'subject')
  expect(flipped.label).toBe(flipped.input)
  expect(flipped.label - app.layout('id:subject-field')!.x).toBe(52)
})

test('a prefix: the label starts past the measured prefix glyph, in both schemes', async () => {
  for (const scheme of ['light', 'dark'] as const) {
    const app = await openTextFields({ view: 'prefix', scheme })
    // The example sweeps '$' (slug 0) and '€' (slug 1) with the label held at 'Rent'.
    for (const [slug, glyph] of [
      ['0', '$'],
      ['1', '€'],
    ] as const) {
      const run = await restingStarts(app, `subject-${slug}`)
      expect(run.label).toBe(run.input)
      const prefix = app.layout(`id:subject-${slug} >> text:${glyph}`)!
      expect(run.label).toBeGreaterThan(prefix.x + prefix.width)
    }
  }

  // The connected group's Amount row (prefix '$') takes the same start.
  const connected = await openTextFields({ view: 'connected-fields' })
  const amount = await restingStarts(connected, 'subject-amount-currency-first')
  expect(amount.label).toBe(amount.input)
})

test('typing: every variant echoes the edit it reports, appending to a seeded value', async () => {
  for (const variant of VARIANTS) {
    const app = await openTextFields({ variant, label: 'Name', value: 'm3' })
    expect(app.value('id:subject-input')).toBe('m3')
    await app.type('id:subject-input', '!')
    await app.wait(50)
    expect(lastEdit(app)).toEqual({ value: 'm3!' })
    expect(app.value('id:subject-input')).toBe('m3!')
  }
})

test('error: the flag draws the error icon, names it, alerts the supporting text, and edits still land', async () => {
  // The example holds the flag at both ends, so the gate is asserted as one:
  // only the error instance draws the icon and announces the message.
  const sweep = await openTextFields({ view: 'error' })
  expect(sweep.shows('id:subject-on-error-icon')).toBe(true)
  expect(sweep.shows('id:subject-off-error-icon')).toBe(false)
  expect(sweep.count('role:alert[Enter a valid email address]')).toBe(1)
  expect(sweep.count('label:Error')).toBe(1)

  const app = await openTextFields({
    error: true,
    label: 'Username',
    value: 'm3',
    supportingText: 'Error message lands here',
  })
  expect(app.shows('id:subject-error-icon')).toBe(true)
  expect(app.count('label:Error')).toBe(1)
  expect(app.count('role:alert[Error message lands here]')).toBe(1)
  // Error is visual only: the field still edits while the flag is up.
  await app.type('id:subject-input', '!')
  await app.wait(50)
  expect(app.value('id:subject-input')).toBe('m3!')
  expect(lastEdit(app)).toEqual({ value: 'm3!' })

  // A live flip on the mounted field takes the icon and the alert away and
  // brings them back.
  await app.press('id:expand')
  await app.waitFor('id:panel')
  await app.press('id:knob-error')
  await app.waitFor('id:subject-error-icon', { state: 'gone' })
  expect(app.count('role:alert[Error message lands here]')).toBe(0)
  await app.press('id:knob-error')
  await app.waitFor('id:subject-error-icon')
  expect(app.count('role:alert[Error message lands here]')).toBe(1)
})

test('disabled: both variants are inert and refuse edits', async () => {
  for (const variant of VARIANTS) {
    const app = await openTextFields({ variant, disabled: true, label: 'Frozen' })
    expect(app.enabled('id:subject-input')).toBe(false)
    await expect(() => app.type('id:subject-input', 'x')).rejects.toThrow()
    expect(app.value('id:subject-input')).toBe('')
    expect(edits(app)).toEqual([])
  }
  // The example's two instances: only the enabled one takes the edit.
  const sweep = await openTextFields({ view: 'disabled' })
  expect(sweep.enabled('id:subject-on-input')).toBe(false)
  expect(sweep.enabled('id:subject-off-input')).toBe(true)
  await sweep.type('id:subject-off-input', 'Ada')
  await sweep.wait(50)
  expect(lastEdit(sweep)).toEqual({ value: 'Ada LovelaceAda' })
})

test('read-only: both variants keep the value and refuse edits, and the name says so', async () => {
  for (const variant of VARIANTS) {
    const app = await openTextFields({
      variant,
      readOnly: true,
      label: 'Policy',
      value: 'Fixed policy',
    })
    expect(app.count('label:Policy, read-only')).toBe(1)
    expect(app.value('id:subject-input')).toBe('Fixed policy')
    await expect(() => app.type('id:subject-input', 'x')).rejects.toThrow()
    expect(app.value('id:subject-input')).toBe('Fixed policy')
    expect(edits(app)).toEqual([])
  }
})

test('character counter: display-only — input past maxChars is NOT capped, the counter reads \'n / max\'', async () => {
  // accessibility.md §Labeling elements: "The accessibility label for the
  // character counter clarifies the number of characters that can be entered
  // into the text field" — it is called "character count" there.
  const app = await openTextFields({ maxChars: 12, label: 'Amount' })
  expect(app.texts()).toContain('0 / 12')
  expect(app.count('label:character count 0 of 12')).toBe(1)
  const twenty = 'abcdefghijklmnopqrst'
  await app.type('id:subject-input', twenty)
  await app.wait(50)
  expect(app.value('id:subject-input')).toBe(twenty)
  expect(app.texts()).toContain('20 / 12')
  expect(app.count('label:character count 20 of 12')).toBe(1)

  // Over the cap from the start reads the same way at mount.
  const seeded = await openTextFields({ maxChars: 4, value: twenty })
  expect(seeded.texts()).toContain('20 / 4')
})

test('multiline: the growing configuration accepts text', async () => {
  const app = await openTextFields({ multiline: true, label: 'Bio' })
  await app.type('id:subject-input', 'hello')
  await app.wait(50)
  expect(app.value('id:subject-input')).toBe('hello')
  // Every keystroke is an edit; the last one carries the whole text.
  expect(edits(app)).toHaveLength(5)
  expect(lastEdit(app)).toEqual({ value: 'hello' })
})

test('naming: the input carries the field label as its accessible name', async () => {
  // accessibility.md §Labeling elements: "The accessibility label for a text
  // field is the same as the text field label." The name sits on the Input
  // (the visible label is its rendering, not a second element).
  for (const variant of VARIANTS) {
    const app = await openTextFields({ variant, label: 'Name' })
    expect(app.count('label:Name')).toBe(1)
  }
  const disabled = await openTextFields({ label: 'Frozen', disabled: true })
  expect(disabled.count('label:Frozen')).toBe(1)
})

test('password toggle: the trailing control names its function and flips with the state', async () => {
  // accessibility.md §Labeling elements: "when a password is hidden, the label
  // for the view icon is 'Show password', and when the password is visible,
  // the label is 'Hide password'" — a button, per the same page.
  const app = await openTextFields({ component: 'secure', label: 'Password', value: 'secret' })
  expect(app.count('role:button[Show password]')).toBe(1)
  expect(app.count('role:button[Hide password]')).toBe(0)
  await app.press('id:subject-visibility')
  await app.wait(50)
  expect(app.count('role:button[Hide password]')).toBe(1)
  expect(app.count('role:button[Show password]')).toBe(0)
  expect(events(app, 'onVisibleChange').map(event => event.detail)).toEqual([true])

  // The example sweeps the starting visibility: only the visible instance
  // offers to hide, and the internal (default) one offers to show.
  const sweep = await openTextFields({ view: 'password-visibility' })
  expect(sweep.count('role:button[Show password]')).toBe(2)
  expect(sweep.count('role:button[Hide password]')).toBe(1)
})

test('platform branches: android and web type into every variant, and web hovers', async () => {
  for (const platform of ['android', 'web'] as const) {
    for (const variant of VARIANTS) {
      const app = await openTextFields({ variant, label: 'Name' }, { platform })
      await app.type('id:subject-input', 'ok')
      await app.wait(50)
      expect(app.value('id:subject-input')).toBe('ok')
      // The hover paths (the filled pre-blended state layer + the outlined
      // label/outline retint signals) must not throw.
      if (platform === 'web')
        await app.hover('id:subject-field')
    }
  }
})
