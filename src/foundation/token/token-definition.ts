/**
 * Token DEFINITIONS — the one value format every `md.*` layer is written in.
 *
 * A definition is a tree whose leaves take one of three forms:
 *
 * - **literal** — the value itself (`8`, `null`, a plain object, an array);
 * - **reference** — a function RETURNING a `TokenNode` (not its value):
 *   `(md) => md.sys.color.primary`. Returning the value
 *   (`md.sys.color.primary()`) is a type error, because it would bake a value
 *   instead of keeping a live reference;
 * - **derivation** — `derive((md, self) => …)`, a value computed from several
 *   tokens (a disabled layer is `onSurface` at 38%).
 *
 * The same format carries the reference layer (`md.ref`), the system layer
 * (`md.sys`) and every component's defaults (`md.comp.<name>`). A reference or a
 * derivation is evaluated at READ time against the theme being read, so a
 * definition written once follows whichever theme the consumer sits under:
 * the baseline `sys` typescale rows reference `md.ref.typeface.*`, so a theme
 * that only changes the reference typeface reaches every row.
 *
 * Computed values belong at SCALAR leaves (an elevation row's `boxShadow`, a
 * typescale row's `font`), never on a whole group: [[extendDefinition]] merges
 * groups field by field, and a group hidden behind one computed leaf could only
 * be replaced whole.
 */

import type { TextStyle } from 'nsh'
import type { BaseTheme } from './material-theme'
import type { TokenDefaults, TokenNode } from './token-node'
import { AnimatedNode } from 'nsh'

/** A definition's own token tree, as handed to a `derive(...)` default. */
export type ComponentTokenNode = TokenNode<Record<string, unknown>>

/** A value derived from the theme at READ time (the explicit "compute" form). */
export interface Derive<T> {
  readonly derive: (md: BaseTheme, comp: ComponentTokenNode) => T
}

/**
 * A computed default. Use it whenever the value is not a plain literal and not
 * a single reference — several tokens combined, or a transformation such as an
 * alpha-applied color. It runs against the theme being read, so it stays
 * reactive.
 *
 * The second argument is the definition's OWN resolved tree (`comp.<name>.*`
 * for a component, `md.sys` for the system layer): it is what lets an
 * aggregate row be DEFINED by its column rows — the hub's typography `type`
 * row is exactly such an aggregate ("font name: …font, font weight: …weight,
 * …"). Reading a column here means an override of that column reaches the
 * aggregate, while a direct override of the aggregate path still wins.
 */
export function derive<T>(fn: (md: BaseTheme, comp: ComponentTokenNode) => T): Derive<T> {
  return { derive: fn }
}

/**
 * What a token's default may be: the value, a derivation, or a reference —
 * a function returning a token NODE. The reference form is deliberately not
 * `T`: returning the resolved value is a type error.
 */
export type TokenDefault<T> = T | Derive<T> | ((md: BaseTheme) => TokenNode<T>)

/**
 * The column nodes of one hub typography row: `*.label-text.*` /
 * `*.supporting-text.*`. The row's `type` aggregate is composed from exactly
 * these reads, so a column override and the aggregate can never disagree.
 */
export interface TypeColumnNodes {
  font: TokenNode<string | null>
  lineHeight: TokenNode<number>
  size: TokenNode<number>
  tracking: TokenNode<number>
  weight: TokenNode<NonNullable<TextStyle['fontWeight']>>
  fontVariationSettings?: TokenNode<string | null>
}

/**
 * Composes the hub's `type` TYPOGRAPHY row from its five column rows. The
 * base style supplies any field the columns do not carry, so the aggregate is
 * never partial.
 */
export function textStyleFromColumns(base: TextStyle, columns: TypeColumnNodes): TextStyle {
  const font = columns.font()
  const style: TextStyle = {
    ...base,
    ...(font === null
      ? {}
      : { fontFamily: font }),
    fontSize: columns.size(),
    lineHeight: columns.lineHeight(),
    fontWeight: columns.weight(),
    letterSpacing: columns.tracking(),
  }
  if (columns.fontVariationSettings !== undefined) {
    const variation = columns.fontVariationSettings()
    if (variation === null)
      delete style.fontVariationSettings
    else if (variation !== undefined)
      style.fontVariationSettings = variation
  }
  return style
}

/**
 * The diagnostic a wrong default produces. A reference must return the NODE;
 * returning the value means the token was CALLED at definition time, which
 * bakes a value instead of a live reference.
 */
interface NotAReference<R> {
  readonly 'a component token default must be a literal, derive(...), or a REFERENCE returning a TokenNode — this one returns a value: do not call the token': R
}

/** Checks one leaf: a function leaf must return a token node. */
type CheckLeaf<V> = V extends (...args: never[]) => infer R
  ? R extends TokenNode<unknown>
    ? unknown
    : NotAReference<R>
  : unknown

/**
 * Walks a definition and flags every function leaf whose return is not a
 * `TokenNode` — the compile-time half of the reference rule. A native
 * animation node is a LEAF: its fields are nsh's graph, never token defaults,
 * so the walk stops there.
 */
export type CheckDef<D> = {
  readonly [K in keyof D]: D[K] extends AnimatedNode
    ? unknown
    : D[K] extends Derive<unknown>
      ? unknown
      : D[K] extends (...args: never[]) => unknown
        ? CheckLeaf<D[K]>
        : D[K] extends object
          ? CheckDef<D[K]>
          : unknown;
}

/**
 * The definitions a CONTRACT `C` accepts: the value itself (and, for an object
 * value, the nested contract whose fields may each be a reference or a
 * derivation), a whole-value `derive(...)`, or a whole-value reference.
 */
export type ComponentDefaults<C> = {
  readonly [K in keyof C]: [C[K]] extends [AnimatedNode]
    ? TokenDefault<C[K]>
    : C[K] extends readonly unknown[]
      ? TokenDefault<C[K]>
      : C[K] extends object
        ? ComponentDefaults<C[K]> | TokenDefault<C[K]>
        : TokenDefault<C[K]>;
}

/** A complete definition of the token tree `C` (any layer). */
export type TokenDefinition<C> = ComponentDefaults<C>

/**
 * A partial definition laid over a complete one by [[extendDefinition]]: every
 * field is optional, a group may be patched field by field, and any leaf may
 * take any of the three default forms.
 */
export type DefinitionPatch<C> = {
  readonly [K in keyof C]?: [C[K]] extends [AnimatedNode]
    ? TokenDefault<C[K]>
    : C[K] extends readonly unknown[]
      ? TokenDefault<C[K]>
      : C[K] extends object
        ? DefinitionPatch<C[K]> | TokenDefault<C[K]>
        : TokenDefault<C[K]>;
}

/** The value a default form resolves to (references and derivations unwrap). */
export type ResolvedDefault<V> = V extends Derive<infer T>
  ? T
  : V extends (md: BaseTheme) => TokenNode<infer T>
    ? T
    : V extends readonly unknown[]
      ? V
      : V extends AnimatedNode
        ? V
        : V extends object
          // An object-compatible PRIMITIVE passes through whole: nsh 0.4's
          // style types carry `(string & {})` union members (TextStyle's
          // `fontVariant`, LayoutStyle's `flex`, Canvas's
          // `fontVariantNumeric`), and mapping one homomorphically turns
          // String's method table into the value type — a readonly
          // method-object that is no longer assignable to the declared
          // `(string & {})` slot. Every real group reaches this branch as a
          // single object member (the outer conditional has already
          // distributed unions), so the guard only ever catches these.
          ? [V] extends [string | number | bigint | boolean | symbol]
              ? V
              : { readonly [K in keyof V]: ResolvedDefault<V[K]> }
          : V

/** A plain object (not an array, not `null`). */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** A `derive(…)` wrapper (the one object form that is a LEAF, not a group). */
function isDerive(value: unknown): value is Derive<unknown> {
  return isRecord(value) && typeof value.derive === 'function'
}

/**
 * A definition node is a group when it is a plain object that is not a
 * `derive(…)` wrapper and not a native animation node. A plain object is BOTH
 * a group and a value — the reader decides which by property access or by
 * calling the node. An AnimatedNode is a LEAF: its fields are the native
 * graph, never token defaults or override paths.
 */
function isGroup(value: unknown): value is Record<string, unknown> {
  return isRecord(value) && !isDerive(value) && !(value instanceof AnimatedNode)
}

/**
 * A definition node that can nest: a group OR an array literal (an array is
 * ONE value, but its declared indexes are readable tokens). A `derive(...)`
 * wrapper is a leaf, so the walk stops there.
 */
function isNestable(value: unknown): value is Record<string, unknown> | unknown[] {
  return isGroup(value) || Array.isArray(value)
}

/** Walks a definition to the node at `path` (undefined when absent). */
function defAt(def: unknown, path: readonly string[]): unknown {
  let node = def
  for (const segment of path) {
    if (Array.isArray(node))
      node = node[Number(segment)]
    else if (isNestable(node))
      node = (node as Record<string, unknown>)[segment]
    else return undefined
  }
  return node
}

/**
 * A definition published to the resolver (./token-node). `definition` is read
 * on every lookup, so a definition held in a signal (a provider's `system`
 * prop) is tracked by whatever reads the token. `md` is the theme references
 * and derivations evaluate against; `self` is the definition's own token tree.
 */
export function definitionDefaults(
  definition: () => unknown,
  md: () => BaseTheme,
  self: () => unknown,
): TokenDefaults {
  return {
    at(path) {
      const def = defAt(definition(), path)
      if (def === undefined)
        return undefined
      if (isDerive(def)) {
        return {
          kind: 'derive',
          run: () => def.derive(md(), self() as ComponentTokenNode),
        }
      }
      if (typeof def === 'function') {
        if (path.length === 0)
          return undefined
        return {
          kind: 'reference',
          node: () => (def as (md: BaseTheme) => TokenNode<unknown>)(md()),
        }
      }
      return { kind: 'value', value: def }
    },
  }
}

/**
 * `base` with `patch` laid over it: groups merge field by field (an absent or
 * `undefined` patch field keeps the base), anything else — a scalar, an array,
 * a reference, a `derive(...)`, an AnimatedNode — replaces the base value
 * whole. Neither argument is mutated.
 */
export function extendDefinition<D>(base: D, patch: unknown): D {
  if (patch === undefined)
    return base
  if (!isGroup(patch) || !isGroup(base))
    return patch as D
  const out: Record<string, unknown> = { ...base }
  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined)
      continue
    out[key] = extendDefinition(base[key], value)
  }
  return out as D
}
