/**
 * Radio — the RadioGroup selection model and the bare-radio contract.
 *
 * The glyph/state-layer/label colors are DECLARED in `./tokens.ts`; their
 * resolution is the token suite's contract (`tests/foundation/
 * component-tokens.spec.tsx`, `token-node.spec.tsx`,
 * `material-theme.spec.tsx`), the row ADDRESSES are guarded once, globally,
 * by `tests/foundation/token-naming.spec.tsx`, and overrides belong to that
 * same core — so this suite no longer replays `comp.radioButton.* → md.sys.*
 * → #hex` through `radioColors` fixture probes (the glyph and the state
 * layers are View-drawn, so those probes never proved more than the
 * resolver).
 *
 * What is left is what a declaration cannot answer: the group's press →
 * onChange(id) → value cycle with its no-deselect re-press rule, per-option
 * disabled gating, the bare radio's report-every-press contract, the
 * platform press-feedback branches and the token tree's SHAPE (pure data,
 * no theme read).
 */

import { open } from 'nsh/test'
import { expect, test } from 'vitest'

test('selection cycle: presses move the value and count; a re-press of the selected row is a no-op', async () => {
  const app = await open('./tests/fixtures/radio.tsx', { clock: {} })
  expect(app.texts()).toContain('main value: home')
  expect(app.texts()).toContain('main picks: 0')
  // Selecting another option reports it and moves the value.
  await app.press('id:rg-main-office')
  await app.waitFor('text:main value: office')
  await app.waitFor('text:main picks: 1')
  // Moving back counts again.
  await app.press('id:rg-main-home')
  await app.waitFor('text:main value: home')
  await app.waitFor('text:main picks: 2')
  // NO-DESELECT RULE (hub a11y: "Once a radio button is selected, the
  // group can't be deselected"; keyboard: "If already selected, does
  // nothing"): pressing the selected row calls NO onChange — the value
  // and the counter stay put.
  await app.press('id:rg-main-home')
  await app.waitFor('text:main value: home')
  expect(app.texts()).toContain('main picks: 2')
})

/* ─── keyboard: the roving-focus group (foundation/roving-focus) ─── */

test('keyboard: arrows move focus AND selection, wrap, and skip the disabled row', async () => {
  // Tab traversal needs a desktop platform (the headless driver's Tab).
  const app = await open('./tests/fixtures/radio.tsx', { clock: {}, platform: 'macos' })
  expect(app.texts()).toContain('main value: home')
  // Tab enters the group's one stop. Focus alone changes nothing.
  await app.keyboard.press('tab')
  expect(app.texts()).toContain('main value: home')
  // Down selects the next radio — the arrows move focus and select (hub
  // radio-button accessibility: "Arrows: Moves focus and selects the previous
  // or next radio button").
  await app.keyboard.press('down')
  await app.waitFor('text:main value: office')
  // The third row is disabled: the next Down wraps past it to the first radio.
  await app.keyboard.press('down')
  await app.waitFor('text:main value: home')
  // Up wraps backwards, skipping the disabled row again.
  await app.keyboard.press('up')
  await app.waitFor('text:main value: office')
  // The arrows are scoped to the FOCUSED group: the others never moved.
  expect(app.texts()).toContain('preset value: office')
  expect(app.texts()).toContain('gated value: home')
})

test('keyboard: the group is ONE Tab stop, entered at the selected radio', async () => {
  const app = await open('./tests/fixtures/radio.tsx', { clock: {}, platform: 'macos' })
  // First Tab: the first group's stop. Second Tab: the NEXT group — not the
  // first group's second row (the whole group is one stop).
  await app.keyboard.press('tab')
  await app.keyboard.press('tab')
  // `preset` is selected at office; Down from office wraps onto home, so the
  // Tab entry was the SELECTED row (a stop on the first row would have moved
  // to office instead).
  await app.keyboard.press('down')
  await app.waitFor('text:preset value: home')
  expect(app.texts()).toContain('main value: home')
})

test('keyboard: Home and End reach the enabled ends of the group', async () => {
  const app = await open('./tests/fixtures/radio.tsx', { clock: {}, platform: 'macos' })
  await app.keyboard.press('tab')
  // End skips the disabled last row: the last ENABLED radio is office.
  await app.keyboard.press('end')
  await app.waitFor('text:main value: office')
  await app.keyboard.press('home')
  await app.waitFor('text:main value: home')
})

test('disabled option: rejects presses, never enters the cycle (the counter cannot move)', async () => {
  const app = await open('./tests/fixtures/radio.tsx', { clock: {} })
  await expect(() => app.press('id:rg-main-off')).rejects.toThrow()
  expect(app.enabled('id:rg-main-off')).toBe(false)
  // The rejected press left the counter at its fresh-app value.
  expect(app.texts()).toContain('main picks: 0')
  // An enabled sibling in the same group still works.
  await app.press('id:rg-main-office')
  await app.waitFor('text:main value: office')
  await app.waitFor('text:main picks: 1')
})

test('preset group: mounts selected without playing the dot entrance; still single-select', async () => {
  const app = await open('./tests/fixtures/radio.tsx', { clock: {} })
  // Mounted with value "office" (the dot's animated values start from
  // the mount state — animation.md §Animated values).
  expect(app.texts()).toContain('preset value: office')
  await app.press('id:rg-preset-home')
  await app.waitFor('text:preset value: home')
  expect(app.texts()).toContain('preset picks: 1')
})

test('bare radios: onChange reports EVERY press (the fixture toggles its own signal); disabled rejects', async () => {
  const app = await open('./tests/fixtures/radio.tsx', { clock: {} })
  expect(app.texts()).toContain('preset-on checked: true')
  await app.press('id:radio-plain')
  await app.waitFor('text:plain checked: true')
  // The bare contract: every press reports (the single-select no-
  // deselect rule belongs to the group, not the bare control).
  await app.press('id:radio-plain')
  await app.waitFor('text:plain checked: false')
  await app.press('id:radio-preset-on')
  await app.waitFor('text:preset-on checked: false')
  // The disabled bare radio takes no presses and keeps its state.
  await expect(() => app.press('id:radio-off')).rejects.toThrow()
  expect(app.enabled('id:radio-off')).toBe(false)
  expect(app.texts()).toContain('off checked: false')
})

test('labelled radio: one radio element, and the label selects it', async () => {
  const app = await open('./tests/fixtures/radio.tsx', { clock: {} })
  // One control for the row: the 20dp glyph inside it is not a second stop.
  expect(app.count('role:radio[Label plan]')).toBe(1)
  expect(app.texts()).toContain('radio-label-plain: false')
  // The hub: "A radio button is successfully selected when a person clicks
  // or taps either the radio button icon or the label."
  await app.press('text:Label plan')
  await app.waitFor('text:radio-label-plain: true')
  await app.press('role:radio[Label plan]')
  await app.waitFor('text:radio-label-plain: false')
})

test('labelled radio: disabled rejects the label press and reports a disabled state', async () => {
  const app = await open('./tests/fixtures/radio.tsx', { clock: {} })
  expect(app.count('role:radio[Label off]')).toBe(1)
  expect(app.enabled('role:radio[Label off]')).toBe(false)
  await expect(() => app.press('text:Label off')).rejects.toThrow()
  expect(app.texts()).toContain('radio-label-off: false')
})

test('group name: the radiogroup carries its title where the platform keeps its rows', async () => {
  // Headless defaults to iOS, where nsh's accessibility layer collapses a
  // labeled group (see RadioGroup's `label`); the web run is a platform that
  // expresses the group's accessible name with its rows intact.
  const app = await open('./tests/fixtures/radio.tsx', { clock: {}, platform: 'web' })
  expect(app.count('role:radiogroup[Trip plan]')).toBe(1)
  await app.press('id:rg-main >> role:radio[Office]')
  await app.waitFor('text:main value: office')
})

test('platform branches: android (native ripple) and web (ink) press, select and hover without error', async () => {
  const android = await open('./tests/fixtures/radio.tsx', { clock: {}, platform: 'android' })
  await android.press('id:rg-main-office')
  await android.waitFor('text:main value: office')
  await android.press('id:radio-plain')
  await android.waitFor('text:plain checked: true')

  const web = await open('./tests/fixtures/radio.tsx', { clock: {}, platform: 'web' })
  await web.press('id:rg-main-office')
  await web.waitFor('text:main value: office')
  // The hover paths (row state layer + glyph interacted color, bare
  // radio's native hoverStyle + signals) must not throw.
  await web.hover('id:rg-main-home')
  await web.hover('id:radio-plain')
})
