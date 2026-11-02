/**
 * Component-token REFERENCES — the shared constructors a family's token table
 * opens with.
 *
 * A component-token default is a literal, a `derive(...)`, or a REFERENCE: a
 * function returning a token NODE (see ./component-tokens). Every family's
 * `tokens.ts` needs the same handful of them — a system color role, an
 * elevation row, one typescale column — and used to spell each one out again.
 * They live here once, so a family cannot drift from the shape the rest of the
 * library reads. The typescale pair is the important case: the five COLUMNS are
 * the source and the `type` aggregate is derived from exactly those columns
 * (src/CONVENTIONS.md, "Typescale rows are the canonical typography
 * contract"), so a column override and the aggregate can never disagree.
 *
 * A reference COPIES NOTHING and READS NOTHING at definition time: each helper
 * hands back the node it names (`md.sys.color.<role>`,
 * `md.sys.elevation.<level>`, `md.sys.typescale.<role>`), so an override at
 * that exact path still reaches the component in the reading scope, and two
 * families referencing the same role still read the SAME cached node. That is
 * also why a color reference needs no "animated" twin: `md.sys.color.<role>` is
 * `TokenNode<string>`, which an `AnimatedColor` slot (a View `backgroundColor`,
 * a Text `color`) accepts as-is — `AnimatedColor` is `string | AnimatedNode`,
 * so the slot type is wider, never in conflict.
 *
 * A family that pins its own, narrower role set (the radio's three roles, the
 * chip's four elevation levels, …) keeps that restriction in a one-line local
 * wrapper — the shared helper is the implementation, not a replacement for the
 * compile-time limit.
 *
 * INTERNAL: this is the reference layer under the component tables, not app
 * API — `tools/check-structure.mjs` holds it in INTERNAL_FOUNDATION and the
 * barrel does not export it (src/CONVENTIONS.md, "Repo layout").
 */

import type { ComponentTokenNode, TypeColumnNodes } from './component-tokens'
import type { BaseTheme, ElevationRow, TokenNode, TypescaleRow } from './material-theme'
import type { ElevationLevel, RoleName, TypeRole } from './theme'
import { derive, textStyleFromColumns } from './component-tokens'
import { typeStyleFrom } from './theme'

/** A reference to one `md.sys.color.<role>` system role. */
export function colorRef(role: RoleName): (md: BaseTheme) => TokenNode<string> {
  return md => md.sys.color[role]
}

/** A reference to one `md.sys.elevation.<level>` row (dp + `boxShadow`). */
export function elevationRef(level: ElevationLevel): (md: BaseTheme) => TokenNode<ElevationRow> {
  return md => md.sys.elevation[level]
}

/**
 * The `md.sys.typescale.<role>` ROW node of the reading scope — a group of
 * the hub's five columns, so a caller reads `.size`, `.font`, … off it.
 */
export function typescaleRowFrom(md: BaseTheme, role: TypeRole): TokenNode<TypescaleRow> {
  return md.sys.typescale[role]
}

/**
 * The `derive(...)` default's own tree, addressed by PATH. A `derive(...)`
 * receives that tree OPEN (`ComponentTokenNode`): the contract's shape is not
 * visible from inside the definition, while the resolver hands it the real
 * `comp.<name>.*` nodes. Property access only EXTENDS the path (nothing is
 * read), so the address is exact and the resulting node is live.
 *
 * `T` is the node's TYPE, stated at the call site:
 * `componentNode<TokenNode<number>>(comp, 'container', 'height')()` reads a
 * sibling row's value inside an aggregate default.
 */
export function componentNode<T>(comp: ComponentTokenNode, ...path: readonly string[]): T {
  return path.reduce<unknown>(
    (node, segment) => (node as Record<string, unknown>)[segment],
    comp,
  ) as T
}

/**
 * One TYPOGRAPHY row's five COLUMN nodes, addressed by PATH inside the
 * component's own token tree — `columnsAt('labelText')` for
 * `comp.<name>.labelText`, `columnsAt('modal', 'header', 'headline')` for a
 * nested one. Families pass a path instead of writing their own node cast.
 */
export function columnsAt(...path: readonly string[]): (comp: ComponentTokenNode) => TypeColumnNodes {
  return comp => componentNode<TypeColumnNodes>(comp, ...path)
}

/**
 * One TYPOGRAPHY row: the five spec COLUMNS over the sys typescale row of
 * `role`, plus the `type` aggregate derived from exactly those columns. `pick`
 * addresses the row inside the component's own token tree, so a column
 * override and the aggregate can never disagree (a direct `type` assignment
 * still wins).
 */
export function typescaleColumns(
  role: TypeRole,
  pick: (comp: ComponentTokenNode) => TypeColumnNodes,
) {
  return {
    font: (md: BaseTheme) => typescaleRowFrom(md, role).font,
    size: (md: BaseTheme) => typescaleRowFrom(md, role).size,
    lineHeight: (md: BaseTheme) => typescaleRowFrom(md, role).lineHeight,
    tracking: (md: BaseTheme) => typescaleRowFrom(md, role).tracking,
    weight: (md: BaseTheme) => typescaleRowFrom(md, role).weight,
    type: derive((md, comp) => textStyleFromColumns(typeStyleFrom(md, role), pick(comp))),
  }
}
