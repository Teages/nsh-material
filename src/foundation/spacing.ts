/**
 * MD3 system spacing tokens (TS side): the `md.sys.measurement.space*`
 * scale, 0dp to 72dp on an 8dp base (`space100` = 8dp = 1x), as real theme
 * tokens plus the typed lookup components and app code use.
 *
 * ── Data flow (L1 → L2 → callers) ──
 * 1. src/foundation/tokens/spacing.json carries the scale itself (name, official system
 *    token id, dp value, multiplier) with its source citation.
 * 2. /theme.json `cssVars.theme` carries the VALUES as numbers under
 *    `md-space-<suffix>` — nsh reads a bare number there as a length in
 *    points, so the tokens are first-class: `token("md-space-100")` → 8,
 *    the class form `p-(--md-space-100)` → 8pt of padding, and `spacing()`
 *    below is a typed read of the same value. `cssVars.theme` is the
 *    section both appearances share: a spacing length does not change with
 *    light/dark (which is why the numbers are NOT duplicated into
 *    `light`/`dark`).
 * 3. This module types the names and exposes the ordered table.
 *
 * No `tailwind.spacing` entry exists in nsh.json (and must not be added):
 * nsh's `spacing` theme key is POINTS PER SPACING STEP for `p-*`/`m-*`/
 * `gap-*` (`tailwind.md` §Theme), not a named scale — writing the scale
 * there would silently rescale every utility class in the app. Named
 * lengths are spelled `(--name)`, the Tailwind 4 variable shorthand.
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
 * import { spacing, SPACING_TOKENS } from "./src";
 *
 * // Typed length for a style too dynamic for a class:
 * <View style={{ padding: spacing("md-space-200"), gap: spacing("md-space-100") }} />
 *
 * // Or the class form, resolved by the engine with no JS:
 * <View class="p-(--md-space-200) gap-(--md-space-100)" />
 *
 * // Reactive read: keep it in a JSX expression or a computed(), never a
 * // component-body const (bodies run once).
 * <Text>{`${spacing("md-space-400")} pt`}</Text>
 * ```
 */

import { token } from "nsh";

import data from "./tokens/spacing.json";

/**
 * The official system spacing token names, in the hub's order: the 0x base
 * and the 1x..9x multiples of 8dp, with the nested 0.25x/0.5x/0.75x/1.25x
 * units between them. Each is a theme token of /theme.json (`cssVars.theme`)
 * and a `(--md-space-<suffix>)` class value.
 */
export type SpacingToken =
  | "md-space-0"
  | "md-space-25"
  | "md-space-50"
  | "md-space-75"
  | "md-space-100"
  | "md-space-125"
  | "md-space-200"
  | "md-space-300"
  | "md-space-400"
  | "md-space-500"
  | "md-space-600"
  | "md-space-700"
  | "md-space-800"
  | "md-space-900";

/** One row of the official scale. */
export interface SpacingTokenEntry {
  /** The theme token name (`md-space-100`) — also the suffix of the
   * `(--md-space-100)` class form. */
  readonly name: SpacingToken;
  /** The Material system token id (`md.sys.measurement.space100`). */
  readonly systemToken: string;
  /** The value in dp — the same number the theme token resolves to, in
   * points (nsh draws a length token's number as points). */
  readonly dp: number;
  /** The value as a multiple of `space100` (8dp): 0.25, 0.5, … 9. */
  readonly multiplier: number;
}

/**
 * The system spacing scale, 0dp..72dp in the hub's order
 * (`md.sys.measurement.space0`, `space25`, `space50`, `space75`, `space100`,
 * `space125`, `space200` … `space900`).
 *
 * The rows come from src/foundation/tokens/spacing.json; values are pinned by
 * tests/foundation/spacing.test.tsx against the official table.
 */
export const SPACING_TOKENS: readonly SpacingTokenEntry[] = data.tokens.map((row) => ({
  name: row.name as SpacingToken,
  systemToken: row.systemToken,
  dp: row.dp,
  multiplier: row.multiplier,
}));

/**
 * The current value of a system spacing token, in points — the theme
 * token's number, i.e. its dp value (MD3 density is 1:1 here).
 *
 * Reactive: reads the theme through `token()`, so call it in a JSX
 * expression or a `computed()`, never into a component-body const.
 */
export function spacing(name: SpacingToken): number {
  return token(name);
}
