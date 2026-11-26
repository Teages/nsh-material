/**
 * Snackbar — the container builder's row SELECTION: which height row the
 * measured line count picks (`with-two-lines` vs `with-single-line`) and what
 * `container.shadow-color` does to the elevation's baked shadow. Both are
 * pinned on the exported `snackbarContainerStyle` builder — the function the
 * standalone pill and the host row both call — with a stub token tree, so no
 * theme is read.
 *
 * The typography columns/aggregate and the color rows are DECLARED in
 * `./tokens.ts`; a column or aggregate override reaching its consumer is the
 * token core's contract (`tests/foundation/component-tokens.test.tsx`,
 * `comp-tokens-direct.test.tsx`).
 */

import type { SnackbarColors } from '../../../src/components/snackbar'

import type { SnackbarTokenContract } from '../../../src/components/snackbar/tokens'
import type { ComponentTokenTree } from '../../../src/foundation/token/component-tokens'
import { expect, test } from 'nsh/test'
import { createThemeSource, lightSys, materialRef, themeOf } from '../../../src'
import {
  snackbarContainerStyle,
} from '../../../src/components/snackbar'

/** The baseline theme the builder's radius is read from (tests may use it). */
const BASELINE = themeOf(createThemeSource({ reference: materialRef, system: lightSys }))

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
