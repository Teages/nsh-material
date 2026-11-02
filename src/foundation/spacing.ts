/**
 * MD3 system spacing tokens (TS side): the `md.sys.measurement.space*`
 * scale, 0dp to 72dp on an 8dp base (`space100` = 8dp = 1x), as library design
 * data plus the typed lookup components and app code use.
 *
 * ── Data flow (L1 → L2 → callers) ──
 * 1. src/foundation/tokens/spacing.json carries the scale itself (name, official system
 *    token id, dp value, multiplier) with its source citation. It is the ONE
 *    source of the values.
 * 2. This module types the names, exposes the ordered table, and answers two
 *    reads over it: [[spacing]] (the static baseline) and [[spacingFrom]]
 *    (the `md.sys.measurement.*` node of the reading theme scope).
 * 3. Callers pass the number into a `style` (`padding`, `gap`, `width`, …).
 *    Outside a theme scope `spacing()` is a constant; inside a scope,
 *    `spacingFrom(md, name)` follows `overrides.sys.measurement.<name>`.
 *    There is still no second spelling to keep in sync: both reads answer
 *    the same ./tokens/spacing.json rows.
 *
 * SCOPE OF THE SCALE: these are the SYSTEM spacing tokens, not a mandate to
 * replace every fixed component geometry. A component token's own measured
 * length (a 40dp button height, a 24dp icon box) stays with that component's
 * spec row; the scale is what a caller reaches for when it needs a spacing
 * step, and the hub defines no one-to-one mapping between component geometry
 * and `space*`. Components that already consume a system row keep doing so;
 * this module does not sweep unrelated fixed sizes into the scale.
 *
 * SOURCE (verified, pinned): m3.material.io/styles/spacing/tokens, mirrored
 * at .agents/skills/material-3/references/md3-reference-hub/docs/styles/
 * spacing/tokens.md (lastmod 2026-05-18, snapshot 2026-05-21) — the system
 * table (0x..9x) plus the nested 0.25x/0.5x/0.75x/1.25x units, images
 * mp47oayx-01 and mp47p71x-01. The hub marks these tokens "only used on
 * Jetpack Compose" and calls the scale "intentionally … a simple linear
 * scale" (applying-spacing.md). Custom units (e.g. space225 = 18dp) are a
 * product's own extension and are deliberately NOT part of this scale.
 *
 * APPLICATION
 * ```tsx
 * import { spacing, spacingFrom, SPACING_TOKENS, useMaterialTheme } from "./src";
 *
 * // A typed length for a structured style:
 * <View style={{ padding: spacing("space200"), gap: spacing("space100") }} />
 *
 * // A scoped length (follows overrides.sys.measurement.*):
 * const md = useMaterialTheme();
 * <View style={{ padding: spacingFrom(md, "space200") }} />
 *
 * // Constant data outside a scope: readable anywhere.
 * <Text>{`${spacing("space400")} pt`}</Text>
 * ```
 */

import type { BaseTheme } from './material-theme'
import data from './tokens/spacing.json'

/**
 * The official system spacing token names, in the hub's order: the 0x base
 * and the 1x..9x multiples of 8dp, with the nested 0.25x/0.5x/0.75x/1.25x
 * units between them. Each is a row of ./tokens/spacing.json.
 *
 * The name is the system token id minus its `md.sys.measurement.` prefix
 * (`space100` = `md.sys.measurement.space100`), spelled exactly as the hub
 * prints it.
 */
export type SpacingToken
  = | 'space0'
    | 'space25'
    | 'space50'
    | 'space75'
    | 'space100'
    | 'space125'
    | 'space200'
    | 'space300'
    | 'space400'
    | 'space500'
    | 'space600'
    | 'space700'
    | 'space800'
    | 'space900'

/** One row of the official scale. */
export interface SpacingTokenEntry {
  /** The short token name (`space100`) — the key [[spacing]] takes. */
  readonly name: SpacingToken
  /** The Material system token id (`md.sys.measurement.space100`). */
  readonly systemToken: string
  /**
   * The value in dp — the same number [[spacing]] returns, in points (MD3
   * density is 1:1 here).
   */
  readonly dp: number
  /** The value as a multiple of `space100` (8dp): 0.25, 0.5, … 9. */
  readonly multiplier: number
}

/**
 * The system spacing scale, 0dp..72dp in the hub's order
 * (`md.sys.measurement.space0`, `space25`, `space50`, `space75`, `space100`,
 * `space125`, `space200` … `space900`).
 *
 * The rows come from src/foundation/tokens/spacing.json; values are pinned by
 * tests/foundation/spacing.test.tsx against the official table.
 */
export const SPACING_TOKENS: readonly SpacingTokenEntry[] = data.tokens.map(row => ({
  name: row.name as SpacingToken,
  systemToken: row.systemToken,
  dp: row.dp,
  multiplier: row.multiplier,
}))

/** One lookup row per token, so `spacing()` is a table read, not a scan. */
const SPACING_BY_NAME = new Map<string, number>(SPACING_TOKENS.map(t => [t.name, t.dp]))

/**
 * The STATIC baseline value of a system spacing token, in points — the row's
 * dp value (MD3 density is 1:1 here). Safe anywhere (style, JSX, a body
 * const): outside a theme scope this is the value. Inside a scope, read
 * [[spacingFrom]] with the theme bound in the component body instead when a
 * `md.sys.measurement.*` override must reach the length.
 */
export function spacing(name: SpacingToken): number {
  return SPACING_BY_NAME.get(name) ?? 0
}

/**
 * The value of a system spacing token in the READING theme scope
 * (`md.sys.measurement.<name>`). The node defaults are the same
 * ./tokens/spacing.json rows, so the baseline is unchanged; a theme's
 * `overrides.sys.measurement.space100 = 12` reaches callers that read this.
 *
 * Like every token node, call it inside the JSX expression / style object
 * that consumes the number (or a `computed()`), not in a body const, when
 * the value must follow a theme change.
 */
export function spacingFrom(md: BaseTheme, name: SpacingToken): number {
  return md.sys.measurement[name]()
}
