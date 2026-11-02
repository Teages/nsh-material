/**
 * Component tokens (md.comp.*) — one public entry, `useCompTokens`.
 *
 * ```ts
 * interface CardToken {
 *   paddingX: LengthValue;
 *   paddingY: LengthValue;
 *   backgroundColor: ColorValue;
 *   title: { fontFamily: string; fontWeight: TextStyle["fontWeight"] };
 * }
 *
 * const CARD_DEFAULTS = {
 *   paddingX: 8,
 *   paddingY: 8,
 *   backgroundColor: (md) => md.sys.color.surfaceContainerHighest, // reference
 *   title: { fontFamily: "Roboto", fontWeight: "500" },
 * };
 *
 * function Card() {
 *   const md = useCompTokens<CardToken>("card", CARD_DEFAULTS);
 *   const title = md.title;                 // pass the NODE downstream
 *   return <Text style={{ fontWeight: md.title.fontWeight() }}>…</Text>;
 * }
 * ```
 *
 * The defaults ARE the definition: there is no wrapper, no registration step
 * and no schema to fill in before a component can read its own tokens. The
 * type parameter is the component's PUBLIC contract — nsh's own value types
 * (`ColorValue`, `LengthValue`, a `TextStyle` field) — so the app-facing value
 * types do not collapse to the literals a default happens to use.
 *
 * ## Three default forms
 *
 * - **literal** — the value itself (`8`, `null`, a plain object, an array);
 * - **reference** — a function RETURNING a `TokenNode` (not its value). It is
 *   type-locked: the parameter is a theme with only `ref` + `sys`, so a
 *   component token can never reference another component token (dependencies
 *   stay acyclic), and `(md) => md.sys.color.primary()` — which would bake a
 *   value instead of a reference — is a type error, because `string` is not a
 *   `TokenNode<string>`;
 * - **derivation** — `derive((md) => …)`, an explicit constructor for a value
 *   computed from several tokens (a disabled layer is `onSurface` at 38%).
 *   Deriving is what needs to call `()`, so it gets its own unambiguous form.
 *
 * A default is evaluated in the scope that READS the token, so a definition
 * written once follows whichever theme the consumer sits under. An optional
 * token may be omitted from the defaults entirely: its handle exists, its
 * read (and every child read) is `undefined`, and path validity stays a
 * COMPILE-TIME concern — the runtime does not require a placeholder or a
 * schema. Unknown component-token paths read `undefined` for the same reason;
 * only the closed `sys`/`ref` namespaces throw on a typo.
 *
 * ## The name IS the override address (required, first)
 *
 * Every definition is addressed by its component NAME: the first argument is
 * the `comp.<name>` namespace the app registers and overrides.
 *
 * ```ts
 * // component side — defaults checked against the contract at comp.card.*
 * const md = useCompTokens<CardToken>("card", CARD_DEFAULTS);
 * // app side — the registration key IS the name
 * const app = defineMaterialTheme({ comp: { card: CARD_DEFAULTS } });
 * ```
 *
 * The name is required and first — there is no anonymous definition, no
 * synthetic namespace, and no identity from call order, function name or call
 * stack. An app that never registers the name still renders: the defaults (and
 * every `ref`/`sys` reference) resolve in the nearest theme scope, the app just
 * has no typed `md.comp.<name>` surface.
 *
 * Trees are cached per (scope, name, defaults object). Two DIFFERENT defaults
 * objects under the SAME name share the `comp.<name>` override address but stay
 * separate definitions: each falls back to its own defaults where no override
 * covers a leaf, and neither aliases the other. That is ordinary resolution
 * behavior, not a registry — registering the name in an app theme only adds the
 * typed `md.comp.<name>` surface and its overrides.
 *
 * ## Resolution (schema-free)
 *
 * Reading `md.comp.card.<path>` walks the scope chain for the token's final
 * path: the nearest assignment wins, an absent one keeps walking, and only
 * when nothing is assigned is the definition's default evaluated. Objects
 * merge field by field (`md.title()` reflects a nested `md.title.fontWeight`
 * override), arrays are replaced whole. All of that lives in ./token-node —
 * this module only publishes a definition's defaults as a namespace.
 *
 * ## Nodes, not a built tree
 *
 * A definition is NOT pre-walked into accessors. A node is created per path on
 * demand (./token-node), so `md.title` is a node, `md.title.fontWeight()` reads
 * one field and `md.title()` aggregates the object. Every object is therefore
 * both a group and a value: no marker type, no marker function, and no
 * compile-time schema escape into the runtime.
 */

import type { TextStyle, ViewStyle } from 'nsh'
import type { BaseTheme, TokenNode } from './material-theme'
import type { ThemeScopeNode } from './theme-scope'
import type { TokenDefaults, TokenNamespace } from './token-node'
import { AnimatedNode } from 'nsh'
import { baseThemeFor } from './material-theme'
import { themeScope } from './theme-scope'
import { tokenNodeAt } from './token-node'

/**
 * A color slot nsh can animate: the VALUE type of `ViewStyle`'s animatable
 * color fields (`backgroundColor`, `borderColor`, …). A token contract should
 * normally spell the consuming field itself
 * (`NonNullable<ViewStyle["backgroundColor"]>`); this alias is the same type
 * and keeps a component-token file's leaf signatures short.
 */
export type AnimatedColor = NonNullable<ViewStyle['backgroundColor']>

/**
 * A color slot nsh CANNOT animate (`borderStartColor`, a ripple color, a
 * Canvas/Icon paint that takes only a `ColorValue`, any value passed through
 * `withAlpha`/`blend`). Using it in a contract is a deliberate exception, not
 * a default: it says the token is consumed as a static string by every consumer.
 */
export type StaticColor = NonNullable<ViewStyle['borderStartColor']>

/** The component's own token tree, as handed to a `derive(...)` default. */
export type ComponentTokenNode = TokenNode<Record<string, unknown>>

/** A value derived from the theme at READ time (the explicit "compute" form). */
export interface Derive<T> {
  readonly derive: (md: BaseTheme, comp: ComponentTokenNode) => T
}

/**
 * A computed default. Use it whenever the value is not a plain literal and not
 * a single reference — several tokens combined, or a transformation such as an
 * alpha-applied color. It runs in the reading scope, so it stays reactive.
 *
 * The second argument is the component's OWN resolved tree (`comp.<name>.*`,
 * read in the same scope): it is what lets an aggregate row be DEFINED by its
 * column rows — the hub's typography `type` row is exactly such an aggregate
 * ("font name: …font, font weight: …weight, …"). Reading a column here means an
 * override of that column reaches the aggregate, while a direct override of the
 * aggregate path still wins (an assignment replaces the derived leaf).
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
}

/**
 * Composes the hub's `type` TYPOGRAPHY row from its five column rows. The
 * base style supplies any field the columns do not carry (this repo's
 * `sys.typescale` rows publish no family column), so the aggregate is never partial.
 */
export function textStyleFromColumns(base: TextStyle, columns: TypeColumnNodes): TextStyle {
  const font = columns.font()
  return {
    ...base,
    ...(font === null
      ? {}
      : { fontFamily: font }),
    fontSize: columns.size(),
    lineHeight: columns.lineHeight(),
    fontWeight: columns.weight(),
    letterSpacing: columns.tracking(),
  }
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
type CheckDef<D> = {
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
 * The defaults a CONTRACT `C` accepts: the platform value itself (and, for an
 * object value, the nested contract whose fields may each be a reference or a
 * derivation), a whole-value `derive(...)`, or a whole-value reference.
 *
 * This is what lets the explicit-contract form and the three default forms
 * coexist: `backgroundColor: ColorValue` may be written as a color, as
 * `derive(...)`, or as `(md) => md.sys.color.surface`.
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
          ? { readonly [K in keyof V]: ResolvedDefault<V[K]> }
          : V

/**
 * A definition turned into read-time nodes (`md.comp.<name>.<path>`). Every
 * node is callable, so a group can also be read as one object.
 *
 * The HANDLES are required even for an optional token: a declared token always
 * has a node, and only its READ carries `undefined` (`-?` + `TokenNode<… |
 * undefined>`'s `Uncertain` propagation).
 */
export type TokenTree<D> = {
  readonly [K in keyof D]-?: TokenNode<ResolvedDefault<D[K]>>;
}

/** The accessor type a component's own token tree has (for prop plumbing). */
export type ComponentTokenTree<D> = TokenTree<D>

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

/** A definition's defaults, published to the resolver (./token-node). */
function defaultsFor(defaults: object, node: ThemeScopeNode | null, name: string): TokenDefaults {
  return {
    at(path) {
      const def = defAt(defaults, path)
      if (def === undefined)
        return undefined
      if (isDerive(def)) {
        return {
          kind: 'derive',
          // The second argument is this component's own tree, so an aggregate
          // default can read its column siblings (see derive's doc).
          run: () =>
            def.derive(
              baseThemeFor(node),
              treeFor(defaults, node, name) as unknown as ComponentTokenNode,
            ),
        }
      }
      if (typeof def === 'function') {
        if (path.length === 0)
          return undefined
        return {
          kind: 'reference',
          node: () => (def as (md: BaseTheme) => TokenNode<unknown>)(baseThemeFor(node)),
        }
      }
      return { kind: 'value', value: def }
    },
  }
}

/**
 * The definition's namespace segments: the REQUIRED component name is the
 * override address (`comp.<name>`), never a synthetic placeholder. A dotted
 * name follows the hub's own nested namespaces (`"sheet.bottom"` →
 * `comp.sheet.bottom.*`); existing names contain no dot and keep one segment.
 */
function namespaceSegments(name: string): readonly string[] {
  return [
    'comp',
    ...name.split('.'),
  ]
}

function namespaceFor(
  defaults: object,
  node: ThemeScopeNode | null,
  name: string,
): TokenNamespace {
  return {
    segments: namespaceSegments(name),
    scope: node,
    defaults: defaultsFor(defaults, node, name),
    // A component definition is an open, contract-first namespace: an omitted
    // optional token is ABSENT, not an illegal path (see ./token-node).
    unknownIsAbsent: true,
  }
}

/**
 * Builds (or returns) the accessor tree of one definition, bound to `node`.
 * The tree is lazy: only the root node is created here, and its children are
 * created as they are reached (./token-node).
 *
 * Trees are cached per (scope, name, defaults), so the app's `md.comp.card.*`
 * and the component's own `useCompTokens("card", CARD_DEFAULTS)` are the SAME
 * nodes, not two views of the same value. Safe because the nodes are plain
 * closures over the scope — no `computed()`, so nothing is owned by the
 * component that happened to read first (nsh disposes a component's
 * computations with it, which would break a shared cached tree).
 *
 * The defaults OBJECT is the definition's identity within one name, so a
 * module-level definition is built once per scope; an inline literal is a fresh
 * identity (a WeakMap key, never a leak) and can never alias another
 * component's tokens.
 */
const TREES = new WeakMap<ThemeScopeNode, WeakMap<object, Map<string, unknown>>>()
const ROOT_TREES = new WeakMap<object, Map<string, unknown>>()

function cacheFor(node: ThemeScopeNode | null): WeakMap<object, Map<string, unknown>> {
  if (node === null)
    return ROOT_TREES
  let byDefaults = TREES.get(node)
  if (byDefaults === undefined) {
    byDefaults = new WeakMap()
    TREES.set(node, byDefaults)
  }
  return byDefaults
}

function treeFor<D extends object>(
  defaults: D,
  node: ThemeScopeNode | null,
  name: string,
): TokenTree<D> {
  const byDefaults = cacheFor(node)
  let byName = byDefaults.get(defaults)
  if (byName === undefined) {
    byName = new Map()
    byDefaults.set(defaults, byName)
  }
  let tree = byName.get(name)
  if (tree === undefined) {
    tree = tokenNodeAt(namespaceFor(defaults, node, name))
    byName.set(name, tree)
  }
  return tree as TokenTree<D>
}

export function componentTokenTree<D extends object>(
  defaults: D,
  node: ThemeScopeNode | null,
  name: string,
): TokenTree<D> {
  return treeFor(defaults, node, name)
}

/**
 * A component's own tokens, bound to the nearest theme. Call it in a component
 * body and read the nodes where they must react. This is the whole public
 * definition API: the component NAME (required, first) and its defaults.
 *
 * `name` is the override address (`md.comp.<name>.*`); the app registers the
 * same defaults under the same key to expose that address. There is no
 * anonymous form and no second argument order.
 *
 * Pass the NODE (`<Title tokens={md.title} />`) and read it where it is
 * consumed; call it (`md.title()`) only when an API wants the plain object.
 */
export function useCompTokens<C extends object>(
  name: string,
  defaults: ComponentDefaults<C> & CheckDef<ComponentDefaults<C>>,
): TokenTree<C>
export function useCompTokens(name: string, defaults: object): TokenTree<never> {
  return treeFor(defaults, themeScope(), name) as TokenTree<never>
}
