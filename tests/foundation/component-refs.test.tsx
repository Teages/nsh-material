/**
 * The shared component-token REFERENCES (`src/foundation/token/component-refs`) —
 * the layer the families' `tokens.ts` tables build their defaults from.
 *
 * Two properties are pinned, because they are what a re-implementation could
 * silently lose while every value pin still passed:
 *
 * 1. a reference RETURNS THE NODE IT NAMES — `md.sys.color.<role>`,
 *    `md.sys.elevation.<level>`, `md.sys.typescale.<role>` — by IDENTITY, not a
 *    copied value: that is what keeps an override at the path reachable and
 *    leaves node caching untouched;
 * 2. a component token tree built from them is still a LIVE reference in the
 *    reading scope: a `sys.color` role override reaches the leaf, and a
 *    `sys.typescale` COLUMN override reaches both the column and the `type`
 *    aggregate derived from it (the contract `typescaleColumns` implements).
 *
 * EVIDENCE BOUNDARY: headless resolution through the same resolver the
 * renderer reads. Rendered spans/pixels stay with the per-family suites (e.g.
 * `tests/components/search-bar/search-bar.test.tsx` pins the baseline
 * body-large spans) and the visual checks; this suite adds no fixture.
 */

import { expect, test } from 'nsh/test'
import {
  componentTokenTree,
  createThemeSource,
  extendRef,
  extendSys,
  lightSys,
  materialRef,
  SEARCH_BAR_TOKEN_NAME,
  SEARCH_BAR_TOKENS,
  themeOf,
  tokenPath,
} from '../../src'
import { colorRef, elevationRef, typescaleRowFrom } from '../../src/foundation/token/component-refs'

/**
 * A fixed theme source with the requested layers laid over the baseline ones
 * (mirrors the shape material-theme.test.tsx builds).
 */
function themeSource(patch: {
  ref?: Parameters<typeof extendRef>[1]
  sys?: Parameters<typeof extendSys>[1]
}): ReturnType<typeof createThemeSource> {
  return createThemeSource({
    reference: extendRef(materialRef, patch.ref ?? {}),
    system: extendSys(lightSys, patch.sys ?? {}),
  })
}

test('a reference is the sys node it names, by identity', () => {
  const md = themeOf(themeSource({
    sys: {
      color: { primary: '#123456' },
    },
  }))

  // Same node (token-node's per-path cache, pinned in token-node.test.tsx):
  // the helper only names the path, it never copies the value or re-wraps it.
  // Compared with `===` because `toBe` refuses a function operand (a token
  // node IS the accessor function).
  expect(colorRef('primary')(md) === md.sys.color.primary).toBe(true)
  expect(tokenPath(colorRef('primary')(md))).toBe('sys.color.primary')
  expect(elevationRef('level3')(md) === md.sys.elevation.level3).toBe(true)
  expect(tokenPath(elevationRef('level3')(md))).toBe('sys.elevation.level3')
  expect(typescaleRowFrom(md, 'bodyLarge') === md.sys.typescale.bodyLarge).toBe(true)
  expect(tokenPath(typescaleRowFrom(md, 'bodyLarge'))).toBe('sys.typescale.bodyLarge')

  // And the node still RESOLVES in the scope that reads it — no value was
  // captured when the reference was built (the defaults are module-level).
  expect(colorRef('primary')(md)()).toBe('#123456')
  expect(typescaleRowFrom(md, 'bodyLarge').size()).toBe(16)
})

test('a family tree built from them follows role and typescale-column overrides', () => {
  const tree = componentTokenTree(
    SEARCH_BAR_TOKENS,
    themeSource({
      sys: {
        color: { onSurface: '#123456' },
        typescale: {
          bodyLarge: {
            size: 20,
            weight: 700,
            fontVariationSettings: '\'GRAD\' 100, \'opsz\' 20',
          },
        },
      },
    }),
    SEARCH_BAR_TOKEN_NAME,
  )

  // input-text.color = colorRef("onSurface") in an AnimatedColor slot.
  expect(tree.inputText.color()).toBe('#123456')
  // input-text.{size,weight} = the sys.typescale.bodyLarge COLUMNS.
  expect(tree.inputText.size()).toBe(20)
  expect(tree.inputText.weight()).toBe(700)
  // ...and `type` is derived from exactly those columns, so the aggregate and
  // its source cannot disagree under an override.
  expect(tree.inputText.type().fontSize).toBe(20)
  expect(tree.inputText.type().fontWeight).toBe(700)
  // The sys row's fontVariationSettings reaches the derived type aggregate.
  expect(tree.inputText.type().fontVariationSettings).toBe('\'GRAD\' 100, \'opsz\' 20')
  // A column the override does not name keeps inheriting the design data.
  expect(tree.inputText.tracking()).toBe(0.5)
  expect(tree.inputText.type().lineHeight).toBe(24)
  // The same row feeds the sibling token, from the same sys row.
  expect(tree.supportingText.size()).toBe(20)
})
