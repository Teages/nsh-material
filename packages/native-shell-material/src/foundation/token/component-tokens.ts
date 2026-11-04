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
 * A default is evaluated in the theme that READS the token, so a definition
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
 * every `ref`/`sys` reference) resolve in the nearest theme, the app just has
 * no typed `md.comp.<name>` surface.
 *
 * Trees are cached per (theme source, name, defaults object). Two DIFFERENT defaults
 * objects under the SAME name share the `comp.<name>` override address but stay
 * separate definitions: each falls back to its own defaults where no override
 * covers a leaf, and neither aliases the other. That is ordinary resolution
 * behavior, not a registry — registering the name in an app theme only adds the
 * typed `md.comp.<name>` surface and its overrides.
 *
 * ## Resolution (schema-free)
 *
 * Reading `md.comp.card.<path>` consults the provider's `components`
 * overrides for the token's final path; only when nothing is assigned is the
 * definition's default evaluated. Objects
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

import type { ViewStyle } from 'nsh'
import type { BaseTheme, ThemeSource } from './material-theme'
import type { CheckDef, ComponentDefaults, ResolvedDefault } from './token-definition'
import type { TokenNode } from './token-node'
import { themeOf, useMaterialThemeSource } from './material-theme'
import { definitionDefaults } from './token-definition'
import { pathValue, tokenNodeAt } from './token-node'

export type {
  ComponentDefaults,
  ComponentTokenNode,
  Derive,
  ResolvedDefault,
  TokenDefault,
  TypeColumnNodes,
} from './token-definition'
export { derive, textStyleFromColumns } from './token-definition'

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

/**
 * The definition's name segments: the REQUIRED component name is the override
 * address (`comp.<name>`), never a synthetic placeholder. A dotted name follows
 * the hub's own nested namespaces (`"sheet.bottom"` → `comp.sheet.bottom.*`).
 */
function nameSegments(name: string): readonly string[] {
  return name.split('.')
}

/**
 * Builds (or returns) the accessor tree of one definition, bound to `source`.
 * The tree is lazy: only the root node is created here, and its children are
 * created as they are reached (./token-node).
 *
 * Trees are cached per (source, name, defaults), so the app's `md.comp.card.*`
 * and the component's own `useCompTokens("card", CARD_DEFAULTS)` are the SAME
 * nodes, not two views of the same value. Safe because the nodes are plain
 * closures over the source — no `computed()`, so nothing is owned by the
 * component that happened to read first (nsh disposes a component's
 * computations with it, which would break a shared cached tree).
 *
 * The defaults OBJECT is the definition's identity within one name, so a
 * module-level definition is built once per source; an inline literal is a
 * fresh identity (a WeakMap key, never a leak) and can never alias another
 * component's tokens.
 */
const TREES = new WeakMap<ThemeSource, WeakMap<object, Map<string, unknown>>>()

function treeFor<D extends object>(
  defaults: D,
  source: ThemeSource,
  name: string,
): TokenTree<D> {
  let byDefaults = TREES.get(source)
  if (byDefaults === undefined) {
    byDefaults = new WeakMap()
    TREES.set(source, byDefaults)
  }
  let byName = byDefaults.get(defaults)
  if (byName === undefined) {
    byName = new Map()
    byDefaults.set(defaults, byName)
  }
  let tree = byName.get(name)
  if (tree === undefined) {
    const segments = nameSegments(name)
    const md = (): BaseTheme => themeOf(source)
    tree = tokenNodeAt({
      segments: ['comp', ...segments],
      defaults: definitionDefaults(() => defaults, md, () => treeFor(defaults, source, name)),
      assigned: () => pathValue(source.components(), segments),
      // A component definition is an open, contract-first namespace: an
      // omitted optional token is ABSENT, not an illegal path (./token-node).
      unknownIsAbsent: true,
    })
    byName.set(name, tree)
  }
  return tree as TokenTree<D>
}

/**
 * The token tree of one definition in a given theme source — the same nodes
 * `useCompTokens` returns under a provider with that source.
 *
 * The return type keeps BOTH calling conventions typed (no overloads: the
 * contract-keyed shape must not win resolution over the plain one — reverse
 * inference through `ComponentDefaults<C>`'s conditional template degrades a
 * bare literal's keys to `unknown`):
 *
 * - a definition declared as `ComponentDefaults<C>` (how exported token
 *   definitions are annotated) matches the template with `C` recovered whole,
 *   so the tree is keyed by the CONTRACT `C` (the same contract-keyed shape
 *   [[useCompTokens]] gives its callers);
 * - an un-annotated literal fails the template match and keeps its own keys
 *   (`TokenTree<literal>`), leaves fully typed exactly as a plain `TokenTree<D>`
 *   would key them.
 *
 * Declaration only — the runtime nodes are the same either way.
 */
export function componentTokenTree<D extends object>(
  defaults: D,
  source: ThemeSource,
  name: string,
): TokenTree<[D] extends [ComponentDefaults<infer C>] ? C : D> {
  // The resolver builds one runtime tree; the contract-or-own keying above is
  // a declaration-layer choice no generic relation can prove, so the body
  // goes through the same seam [[useCompTokens]]'s implementation does.
  return treeFor(defaults, source, name) as TokenTree<never>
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
  return treeFor(defaults, useMaterialThemeSource(), name) as TokenTree<never>
}
