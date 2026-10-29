/**
 * MD3 system typography tokens (TS side): the 15-row baseline type scale's
 * font weight and letter tracking, each with its spec source.
 *
 * Sources: typography-and-shape.md (local mirror) §11-30 "Baseline Type
 * Scale (Default Values)" — the Weight and Tracking columns, transcribed
 * row for row; keys line up 1:1 with the `text-md-*` fontSize classes in
 * nsh.json (`tailwind.fontSize`), which still carry size + line-height.
 *
 * APPLICATION PATTERN — a styled text keeps its `text-md-<role>` class
 * (size/line-height) and applies the role's row through [[typeStyle]]; no
 * numeric literals and no raw rows in components (the engine reads
 * fontWeight/letterSpacing, not the spec-shaped weight/tracking keys):
 *
 *   <Text
 *     class="text-md-label-lg …"
 *     style={typeStyle(TYPESCALE.labelLg)}
 *   />
 *
 * Rows equal to the engine defaults (weight 400 / tracking 0: display-md/sm,
 * headline-*, title-lg) map to `undefined` — those sites carry no style at
 * all.
 *
 * EMPHASIZED (typography-and-shape.md §31-42, Expressive): the 15
 * emphasized rows mirror the baseline at a higher weight, but the local
 * spec gives no numeric axis values (only the qualitative "higher weight"),
 * so no TYPESCALE_EMPHASIZED table is exported yet — pending upstream
 * evidence (e.g. the official `md.sys.typescale.emphasized.*` token dump).
 * Do not invent numbers here; swap in the emphasized row per site once the
 * values are verified.
 */

import type { TextStyle } from "nsh";

export interface TypeRow {
  /** `md.sys.typescale.<role>.weight` — font weight, unitless. */
  weight: number;
  /** `md.sys.typescale.<role>.tracking` — letter spacing in px/pt. */
  tracking: number;
}

/** Baseline type scale (typography-and-shape.md §11-30), keyed by the
 * `text-md-*` role each row pairs with in nsh.json. */
export const TYPESCALE = {
  displayLg: { weight: 400, tracking: -0.25 },
  displayMd: { weight: 400, tracking: 0 },
  displaySm: { weight: 400, tracking: 0 },
  headlineLg: { weight: 400, tracking: 0 },
  headlineMd: { weight: 400, tracking: 0 },
  headlineSm: { weight: 400, tracking: 0 },
  titleLg: { weight: 400, tracking: 0 },
  titleMd: { weight: 500, tracking: 0.15 },
  titleSm: { weight: 500, tracking: 0.1 },
  bodyLg: { weight: 400, tracking: 0.5 },
  bodyMd: { weight: 400, tracking: 0.25 },
  bodySm: { weight: 400, tracking: 0.4 },
  labelLg: { weight: 500, tracking: 0.1 },
  labelMd: { weight: 500, tracking: 0.5 },
  labelSm: { weight: 500, tracking: 0.5 },
} as const satisfies Record<string, TypeRow>;

/** Role key in [[TYPESCALE]] (e.g. `"labelLg"` for `text-md-label-lg`). */
export type TypeRole = keyof typeof TYPESCALE;

/**
 * Map a spec row to engine style keys. [[TypeRow]] is spec-shaped data
 * (`weight`/`tracking`, §11-30); this projection renames them to the keys
 * the nsh style engine reads (`fontWeight`/`letterSpacing`) — never spread
 * a raw row into `style`, the engine ignores both of its keys. Rows equal
 * to the engine defaults (weight 400 / tracking 0: display-md/sm,
 * headline-*, title-lg) map to `undefined`, as does an absent row: those
 * sites carry no style at all.
 */
export const typeStyle = (row: TypeRow | undefined): TextStyle | undefined =>
  row === undefined || (row.weight === 400 && row.tracking === 0)
    ? undefined
    : { fontWeight: row.weight, letterSpacing: row.tracking };
