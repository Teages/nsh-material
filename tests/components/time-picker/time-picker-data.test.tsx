import type { TimePickerTokenSource } from '../../../src/components/time-picker/geometry'
import { expect, test } from 'nsh/test'
import { createThemeSource, lightSys, materialRef, themeOf } from '../../../src'
import {
  timePickerMetrics,
} from '../../../src/components/time-picker/index'
import {
  TIME_INPUT_TOKEN_NAME,
  TIME_INPUT_TOKENS,
  TIME_PICKER_TOKEN_NAME,
  TIME_PICKER_TOKENS,
} from '../../../src/components/time-picker/tokens'

test('token definitions: TWO independent namespaces, hub row names verbatim', () => {
  // The dial set and the input set are separate registration/override
  // addresses (the text-field precedent) — never one legacy `time-picker`.
  expect(TIME_PICKER_TOKEN_NAME).toBe('timePicker')
  expect(TIME_INPUT_TOKEN_NAME).toBe('timeInput')

  const pathsOf = (defaults: Record<string, unknown>, namespace: string[]) => {
    const paths: string[] = []
    const kindOf: Record<string, string> = {}
    const kind = (value: unknown): string =>
      typeof value === 'function'
        ? 'reference'
        : value !== null && typeof value === 'object' && 'derive' in value
          ? 'derive'
          : 'literal'
    const walk = (group: Record<string, unknown>, prefix: string[]) => {
      for (const key of Object.keys(group)) {
        const value = group[key]
        if (value !== null && typeof value === 'object' && !('derive' in value)) {
          walk(value as Record<string, unknown>, [...prefix, key])
        }
        else {
          const path = prefix.concat(key).join('.')
          paths.push(path)
          kindOf[path] = kind(value)
        }
      }
    }
    walk(defaults, namespace)
    return { paths, kindOf }
  }

  const dialSet = pathsOf(TIME_PICKER_TOKENS as Record<string, unknown>, [
    'comp',
    TIME_PICKER_TOKEN_NAME,
  ])
  const inputSet = pathsOf(TIME_INPUT_TOKENS as Record<string, unknown>, [
    'comp',
    TIME_INPUT_TOKEN_NAME,
  ])
  const dial = dialSet.paths
  const input = inputSet.paths

  // The DIAL set's hub rows: container, clock dial (color/shape/size/labels/
  // selector), time selector (geometry/labels/separator/state rows), period
  // selector, headline and the state-layer opacities.
  expect(dial).toContain('comp.timePicker.container.color')
  expect(dial).toContain('comp.timePicker.container.elevation')
  expect(dial).toContain('comp.timePicker.container.shape')
  expect(dial).toContain('comp.timePicker.clockDial.color')
  expect(dial).toContain('comp.timePicker.clockDial.shape')
  expect(dial).toContain('comp.timePicker.clockDial.container.size')
  expect(dial).toContain('comp.timePicker.clockDial.labelText.type')
  expect(dial).toContain('comp.timePicker.clockDial.selected.labelText.color')
  expect(dial).toContain('comp.timePicker.clockDial.unselected.labelText.color')
  expect(dial).toContain('comp.timePicker.clockDial.selector.handle.container.color')
  expect(dial).toContain('comp.timePicker.clockDial.selector.handle.container.size')
  expect(dial).toContain('comp.timePicker.clockDial.selector.center.container.size')
  expect(dial).toContain('comp.timePicker.clockDial.selector.track.container.width')
  expect(dial).toContain('comp.timePicker.timeSelector.container.width')
  expect(dial).toContain('comp.timePicker.timeSelector.24hVertical.container.width')
  expect(dial).toContain('comp.timePicker.timeSelector.container.height')
  expect(dial).toContain('comp.timePicker.timeSelector.selected.container.color')
  expect(dial).toContain('comp.timePicker.timeSelector.unselected.container.color')
  expect(dial).toContain('comp.timePicker.timeSelector.separator.color')
  expect(dial).toContain('comp.timePicker.timeSelector.separator.type')
  expect(dial).toContain('comp.timePicker.periodSelector.selected.container.color')
  expect(dial).toContain('comp.timePicker.periodSelector.container.shape')
  expect(dial).toContain('comp.timePicker.periodSelector.outline.color')
  expect(dial).toContain('comp.timePicker.periodSelector.vertical.container.height')
  expect(dial).toContain('comp.timePicker.periodSelector.horizontal.container.width')
  expect(dial).toContain('comp.timePicker.headline.type')
  expect(dial).toContain('comp.timePicker.timeSelector.hover.stateLayer.opacity')
  expect(dial).toContain('comp.timePicker.timeSelector.selected.pressed.stateLayer.color')
  expect(dial).toContain('comp.timePicker.periodSelector.unselected.focus.labelText.color')
  expect(dial).toContain('comp.timePicker.periodSelector.pressed.stateLayer.opacity')
  // Extensions stay explicitly outside the hub rows.
  expect(dial).toContain('comp.timePicker.supportingText.color')
  expect(dial).toContain('comp.timePicker.scroll.itemHeight')
  expect(dial).toContain('comp.timePicker.vibrant.fieldHeight')

  // The INPUT set's hub rows: container, time input field (geometry/labels/
  // supporting text/separator/focus rows), period selector, headline and
  // the focus indicator.
  expect(input).toContain('comp.timeInput.container.color')
  expect(input).toContain('comp.timeInput.container.elevation')
  expect(input).toContain('comp.timeInput.container.shape')
  expect(input).toContain('comp.timeInput.timeInputField.container.color')
  expect(input).toContain('comp.timeInput.timeInputField.container.shape')
  expect(input).toContain('comp.timeInput.timeInputField.container.width')
  expect(input).toContain('comp.timeInput.timeInputField.container.height')
  expect(input).toContain('comp.timeInput.timeInputField.labelText.type')
  expect(input).toContain('comp.timeInput.timeInputField.supportingText.type')
  expect(input).toContain('comp.timeInput.timeInputField.separator.color')
  expect(input).toContain('comp.timeInput.timeInputField.hover.stateLayer.opacity')
  expect(input).toContain('comp.timeInput.timeInputField.focus.outline.width')
  expect(input).toContain('comp.timeInput.timeInputField.focus.labelText.color')
  expect(input).toContain('comp.timeInput.periodSelector.container.width')
  expect(input).toContain('comp.timeInput.periodSelector.container.height')
  expect(input).toContain('comp.timeInput.periodSelector.outline.width')
  expect(input).toContain('comp.timeInput.periodSelector.labelText.type')
  expect(input).toContain('comp.timeInput.periodSelector.selected.container.color')
  expect(input).toContain('comp.timeInput.periodSelector.selected.pressed.stateLayer.color')
  expect(input).toContain('comp.timeInput.periodSelector.hover.stateLayer.opacity')
  expect(input).toContain('comp.timeInput.headline.type')
  expect(input).toContain('comp.timeInput.focus.indicator.thickness')
  // Extensions: the dialog copies + the androidx error hint and vibrant set.
  expect(input).toContain('comp.timeInput.dialog.title')
  expect(input).toContain('comp.timeInput.dialog.scrim')
  expect(input).toContain('comp.timeInput.timeInputField.supportingText.error')
  expect(input).toContain('comp.timeInput.vibrant.fieldWidth')

  // The legacy / collapsed names are GONE from both sets.
  for (const path of [
    ...dial,
    ...input,
  ]) {
    expect(path.startsWith('comp.time-picker.')).toBe(false)
    expect(path.startsWith('comp.timePicker.dial.')).toBe(false)
    expect(path.startsWith('comp.timePicker.field.')).toBe(false)
    expect(path.startsWith('comp.timePicker.dialog.')).toBe(false)
    expect(path.startsWith('comp.timeInput.field.')).toBe(false)
  }

  // Leaf channels: sys references except the transparent rows and the
  // scrim/opacity derivations.
  expect(dialSet.kindOf['comp.timePicker.container.color']).toBe('reference')
  expect(dialSet.kindOf['comp.timePicker.timeSelector.selected.container.color']).toBe(
    'reference',
  )
  expect(inputSet.kindOf['comp.timeInput.dialog.scrim']).toBe('derive')

  // Typography aggregates are DERIVED from their own columns.
  const contract = TIME_INPUT_TOKENS as {
    timeInputField: { labelText: { type: Record<string, unknown> }, separator: { type: Record<string, unknown> } }
    headline: { type: Record<string, unknown> }
  }
  for (const row of [contract.timeInputField.labelText, contract.timeInputField.separator, contract.headline]) {
    expect('derive' in row.type).toBe(true)
  }
  const dialContract = TIME_PICKER_TOKENS as {
    clockDial: { labelText: { type: Record<string, unknown> } }
    timeSelector: { labelText: { type: Record<string, unknown> } }
    periodSelector: { labelText: { type: Record<string, unknown> } }
  }
  for (const row of [dialContract.clockDial.labelText, dialContract.timeSelector.labelText, dialContract.periodSelector.labelText]) {
    expect('derive' in row.type).toBe(true)
  }
})

/**
 * The resolver trees the geometry/metrics helpers read (the defaults ARE
 * the definition; geometry leaves are literals, so the runtime read works).
 * An UNRESOLVED default (a reference or a `derive`) needs the theme it is
 * evaluated against — the baseline layers, as the renderer's provider would
 * hand them.
 */
const MD = themeOf(createThemeSource({ reference: materialRef, system: lightSys }))
const TREES = {
  picker: TIME_PICKER_TOKENS,
  input: TIME_INPUT_TOKENS,
  resolved: false,
  md: MD,
} as unknown as TimePickerTokenSource

test('metrics: standard / vibrant / uncontained / scroll geometry resolve from the token trees', () => {
  const std = timePickerMetrics(TREES, { kind: 'dial', is24: true })
  expect(std.fieldW).toBe(114)
  expect(std.fieldH).toBe(80)
  expect(std.sepW).toBe(24)
  expect(std.periodW).toBe(52)
  expect(std.periodH).toBe(80)
  expect(std.padding).toBe(24)
  expect(std.contained).toBe(true)
  expect(std.displayToDial).toBe(36)
  expect(timePickerMetrics(TREES, { kind: 'dial', is24: false }).fieldW).toBe(96)
  const vib = timePickerMetrics(TREES, { kind: 'dial', vibrant: true, is24: true })
  expect(vib.fieldW).toBe(132)
  expect(vib.fieldH).toBe(120)
  expect(vib.sepW).toBe(16)
  expect(vib.periodW).toBe(56)
  expect(vib.periodH).toBe(120)
  expect(vib.contained).toBe(true)
  expect(vib.shape).toBe('large')
  expect(vib.periodShape).toBe('full')
  expect(timePickerMetrics(TREES, { kind: 'dial', vibrant: true, is24: false }).fieldW).toBe(100)
  const bare = timePickerMetrics(TREES, { kind: 'dial', contained: false })
  expect(bare.contained).toBe(false)
  expect(bare.padding).toBe(0)
  const input = timePickerMetrics(TREES, { kind: 'input' })
  expect(input.fieldW).toBe(96)
  expect(input.fieldH).toBe(72)
  expect(input.periodH).toBe(72)
  expect(timePickerMetrics(TREES, { kind: 'input', vibrant: true }).fieldH).toBe(120)
  expect(timePickerMetrics(TREES, { kind: 'scroll', contained: true }).fieldH).toBe(120)
  expect(timePickerMetrics(TREES, { kind: 'scroll', contained: true }).itemH).toBe(52)
  expect(timePickerMetrics(TREES, { kind: 'scroll', contained: false }).fieldH).toBe(136)
  expect(timePickerMetrics(TREES, { kind: 'scroll', contained: false }).itemH).toBe(60)
})
