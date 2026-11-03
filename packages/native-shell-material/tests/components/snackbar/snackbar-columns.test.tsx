/**
 * Snackbar: the typography aggregate contract (a column override reaches the
 * rendered span and the `type` object), and the two container rows that were
 * published but unread before this milestone — `with-two-lines.container.height`
 * (selected by the measured line count) and `container.shadow-color` (re-tints
 * the elevation's baked shadow).
 *
 * EVIDENCE BOUNDARY: `spanStyle` reports color/fontSize/fontWeight only, so
 * line-height/tracking are pinned through the fixture's caption of the SAME
 * aggregate object the Text consumes; the two container rows are pinned on the
 * exported `snackbarContainerStyle` builder (the function both the standalone
 * pill and the host row call).
 */

import type { SnackbarColors } from '../../../src/components/snackbar'

import type { SnackbarTokenContract } from '../../../src/components/snackbar/tokens'
import type { ComponentTokenTree } from '../../../src/foundation/token/component-tokens'
import { expect, open, test } from 'nsh/test'
import { createThemeSource, lightSys, materialRef, themeOf } from '../../../src'
import {
  snackbarContainerStyle,
} from '../../../src/components/snackbar'

/** The baseline theme the builder's radius is read from (tests may use it). */
const BASELINE = themeOf(createThemeSource({ reference: materialRef, system: lightSys }))

test('typography columns: label-text / supporting-text overrides reach the rendered spans and the type aggregates', async () => {
  const app = await open('../../../../../playground/tests/fixtures/token-columns.tsx', { clock: {} })
  // Baseline: action label-large 14/20/w500/0.1, supporting body-medium
  // 14/20/w400/0.2 — the real spans inside the pill.
  const baseMessage = app.spanStyle('id:tc-snack-base >> text:hello')
  expect(baseMessage.fontSize).toBe(14)
  expect(baseMessage.fontWeight).toBe(400)
  expect(app.texts()).toContain('action 14/20/500/0.1')
  expect(app.texts()).toContain('supporting 14/20/400/0.2')
  // Column overrides: both the sizes/weights on the spans and the full
  // aggregates (line-height/tracking) follow.
  const ovMessage = app.spanStyle('id:tc-snack-ov >> text:hello')
  expect(ovMessage.fontSize).toBe(17)
  expect(ovMessage.fontWeight).toBe(600)
  expect(app.texts()).toContain('action 18/26/700/0.5')
  expect(app.texts()).toContain('supporting 17/25/600/0.25')
})

/** A minimal token tree for the container builder: only the rows it reads. */
function stubTokens(shadowColor: string): ComponentTokenTree<SnackbarTokenContract> {
  return {
    withSingleLine: {
      container: {
        height: () => 48,
      },
    },
    withTwoLines: {
      container: {
        height: () => 68,
      },
    },
    container: {
      shape: () => 'extraSmall',
      elevation: () => ({ dp: 6, boxShadow: '0 4px 8px 3px rgba(0,0,0,0.15)' }),
      shadowColor: () => shadowColor,
    },
  } as ComponentTokenTree<SnackbarTokenContract>
}

const COLORS = (() => ({ container: '#322f35' })) as () => SnackbarColors

test('container rows: the two-line height row is selected by the measured line count', () => {
  const one = snackbarContainerStyle(BASELINE, stubTokens('#000000'), COLORS, false)
  const two = snackbarContainerStyle(BASELINE, stubTokens('#000000'), COLORS, true)
  expect(one.minHeight).toBe(48)
  expect(two.minHeight).toBe(68)
})

test('container rows: container.shadow-color re-tints the elevation\'s baked shadow', () => {
  const red = snackbarContainerStyle(BASELINE, stubTokens('#ff0000'), COLORS, false)
  // The elevation row's geometry/alpha survive; only the rgb channels move.
  expect(red.boxShadow).toBe('0 4px 8px 3px rgba(255, 0, 0, 0.1500)')
  const scrim = snackbarContainerStyle(BASELINE, stubTokens('#000000'), COLORS, false)
  expect(scrim.boxShadow).toBe('0 4px 8px 3px rgba(0, 0, 0, 0.1500)')
})
