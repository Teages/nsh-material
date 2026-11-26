import type { TimePickerTokenSource } from '../../../src/components/time-picker/geometry'
import { expect, test } from 'nsh/test'
import { createThemeSource, lightSys, materialRef, themeOf } from '../../../src'
import {
  timePickerMetrics,
} from '../../../src/components/time-picker'
import {
  TIME_INPUT_TOKENS,
  TIME_PICKER_TOKENS,
} from '../../../src/components/time-picker/tokens'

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
  // Landscape (the horizontal layout): 24h uses the 96dp row, not the
  // 114dp vertical row; vibrant stays at 100dp unless the layout is the
  // portrait 24h form (132dp, asserted above).
  const wide = timePickerMetrics(TREES, { kind: 'dial', layout: 'horizontal', is24: false })
  expect(wide.layout).toBe('horizontal')
  expect(wide.fieldW).toBe(96)
  expect(timePickerMetrics(TREES, { kind: 'dial', layout: 'horizontal', is24: true }).fieldW).toBe(96)
  expect(timePickerMetrics(TREES, {
    kind: 'dial',
    layout: 'horizontal',
    vibrant: true,
    is24: true,
  }).fieldW).toBe(100)
  expect(wide.periodW).toBe(216)
  expect(wide.periodH).toBe(38)
  expect(wide.horizontalGap).toBe(36)
  expect(timePickerMetrics(TREES, {
    kind: 'dial',
    layout: 'horizontal',
    vibrant: true,
  }).horizontalGap).toBe(52)
  const bare = timePickerMetrics(TREES, { kind: 'dial', contained: false })
  expect(bare.contained).toBe(false)
  expect(bare.padding).toBe(0)
  const input = timePickerMetrics(TREES, { kind: 'input' })
  expect(input.fieldW).toBe(96)
  expect(input.fieldH).toBe(72)
  expect(input.periodH).toBe(72)
  expect(timePickerMetrics(TREES, { kind: 'input', vibrant: true }).fieldH).toBe(120)
  expect(timePickerMetrics(TREES, { kind: 'input', vibrant: true, is24: true }).fieldW).toBe(100)
  expect(timePickerMetrics(TREES, { kind: 'input', vibrant: true, is24: false }).fieldW).toBe(100)
  expect(timePickerMetrics(TREES, { kind: 'scroll', contained: true }).fieldH).toBe(120)
  expect(timePickerMetrics(TREES, { kind: 'scroll', contained: true }).itemH).toBe(52)
  expect(timePickerMetrics(TREES, { kind: 'scroll', contained: false }).fieldH).toBe(136)
  expect(timePickerMetrics(TREES, { kind: 'scroll', contained: false }).itemH).toBe(60)
})
