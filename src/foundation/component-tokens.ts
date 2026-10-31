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
 *   const md = useCompTokens<CardToken>(CARD_DEFAULTS);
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
 * ## Identity and app-level overrides (OPTIONAL)
 *
 * Values never need an identity. A NAME is needed only to address overrides
 * (`md.comp.<name>.*`), so it is a separate, optional second argument:
 *
 * ```ts
 * // component side — same defaults, now overridable at comp.card.*
 * const md = useCompTokens<CardToken>(CARD_DEFAULTS, "card");
 * // app side — the registration key IS the name
 * const app = defineMaterialTheme({ comp: { card: CARD_DEFAULTS } });
 * ```
 *
 * Omitting the name is fully supported: the tree resolves its defaults (and
 * every `ref`/`sys` reference) in the nearest theme scope like any other
 * token, but no `comp.<name>` override is addressed to it. An anonymous
 * definition is identified by its DEFAULTS OBJECT, so a module-level defaults
 * constant is built once per scope and shared by every consumer; an inline
 * defaults literal is a distinct anonymous definition per mount (lazily built,
 * never aliased into another component). Nothing is keyed by function name,
 * call order or call stack.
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

import type { BaseTheme, TokenNode } from "./material-theme";
import { baseThemeFor } from "./material-theme";
import { themeScope } from "./theme-scope";
import type { ThemeScopeNode } from "./theme-scope";
import type { TokenDefaults, TokenNamespace } from "./token-node";
import { tokenNodeAt, tokenValueAt } from "./token-node";
import { AnimatedNode } from "nsh";
import type { Accessor, ViewStyle } from "nsh";

/**
 * A color slot nsh can animate: the VALUE type of `ViewStyle`'s animatable
 * color fields (`backgroundColor`, `borderColor`, …). A token contract should
 * normally spell the consuming field itself
 * (`NonNullable<ViewStyle["backgroundColor"]>`); this alias is the same type
 * and keeps a component-token file's leaf signatures short.
 */
export type AnimatedColor = NonNullable<ViewStyle["backgroundColor"]>;

/**
 * A color slot nsh CANNOT animate (`borderStartColor`, a ripple color, a
 * Canvas/Icon paint that takes only a `ColorValue`, any value passed through
 * `withAlpha`/`blend`). Using it in a contract is a deliberate exception, not
 * a default: it says the token is consumed as a static string by every consumer.
 */
export type StaticColor = NonNullable<ViewStyle["borderStartColor"]>;

/** A value derived from the theme at READ time (the explicit "compute" form). */
export interface Derive<T> {
  readonly derive: (md: BaseTheme) => T;
}

/**
 * A computed default. Use it whenever the value is not a plain literal and not
 * a single reference — several tokens combined, or a transformation such as an
 * alpha-applied color. It runs in the reading scope, so it stays reactive.
 */
export function derive<T>(fn: (md: BaseTheme) => T): Derive<T> {
  return { derive: fn };
}

/**
 * What a token's default may be: the value, a derivation, or a reference —
 * a function returning a token NODE. The reference form is deliberately not
 * `T`: returning the resolved value is a type error.
 */
export type TokenDefault<T> = T | Derive<T> | ((md: BaseTheme) => TokenNode<T>);

/** The diagnostic a wrong default produces. A reference must return the NODE;
 * returning the value means the token was CALLED at definition time, which
 * bakes a value instead of a live reference. */
type NotAReference<R> = {
  readonly "a component token default must be a literal, derive(...), or a REFERENCE returning a TokenNode — this one returns a value: do not call the token": R;
};

/** Checks one leaf: a function leaf must return a token node. */
type CheckLeaf<V> = V extends (...args: never[]) => infer R
  ? R extends TokenNode<unknown>
    ? unknown
    : NotAReference<R>
  : unknown;

/** Walks a definition and flags every function leaf whose return is not a
 * `TokenNode` — the compile-time half of the reference rule. A native
 * animation node is a LEAF: its fields are nsh's graph, never token defaults,
 * so the walk stops there. */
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
};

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
    ? DefaultForm<C[K]>
    : C[K] extends readonly unknown[]
      ? DefaultForm<C[K]>
      : C[K] extends object
        ? ComponentDefaults<C[K]> | DefaultForm<C[K]>
        : DefaultForm<C[K]>;
};

type DefaultForm<T> = T | Derive<T> | ((md: BaseTheme) => TokenNode<T>);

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
          : V;

/** A definition turned into read-time nodes (`md.comp.<name>.<path>`). Every
 * node is callable, so a group can also be read as one object.
 *
 * The HANDLES are required even for an optional token: a declared token always
 * has a node, and only its READ carries `undefined` (`-?` + `TokenNode<… |
 * undefined>`'s `Uncertain` propagation). */
export type TokenTree<D> = {
  readonly [K in keyof D]-?: TokenNode<ResolvedDefault<D[K]>>;
};

/** The accessor type a component's own token tree has (for prop plumbing). */
export type ComponentTokenTree<D> = TokenTree<D>;

/** A plain object (not an array, not `null`). */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** A `derive(…)` wrapper (the one object form that is a LEAF, not a group). */
function isDerive(value: unknown): value is Derive<unknown> {
  return isRecord(value) && typeof value.derive === "function";
}

/** A definition node is a group when it is a plain object that is not a
 * `derive(…)` wrapper and not a native animation node. A plain object is BOTH
 * a group and a value — the reader decides which by property access or by
 * calling the node. An AnimatedNode is a LEAF: its fields are the native
 * graph, never token defaults or override paths. */
function isGroup(value: unknown): value is Record<string, unknown> {
  return isRecord(value) && !isDerive(value) && !(value instanceof AnimatedNode);
}

/** A definition node that can nest: a group OR an array literal (an array is
 * ONE value, but its declared indexes are readable tokens). A `derive(...)`
 * wrapper is a leaf, so the walk stops there. */
function isNestable(value: unknown): value is Record<string, unknown> | unknown[] {
  return isGroup(value) || Array.isArray(value);
}

/** Walks a definition to the node at `path` (undefined when absent). */
function defAt(def: unknown, path: readonly string[]): unknown {
  let node = def;
  for (const segment of path) {
    if (Array.isArray(node)) node = node[Number(segment)];
    else if (isNestable(node)) node = (node as Record<string, unknown>)[segment];
    else return undefined;
  }
  return node;
}

/** A definition's defaults, published to the resolver (./token-node). */
function defaultsFor(defaults: object, node: ThemeScopeNode | null): TokenDefaults {
  return {
    at(path) {
      const def = defAt(defaults, path);
      if (def === undefined) return undefined;
      if (isDerive(def)) {
        return { kind: "derive", run: () => def.derive(baseThemeFor(node)) };
      }
      if (typeof def === "function") {
        if (path.length === 0) return undefined;
        return {
          kind: "reference",
          node: () => (def as (md: BaseTheme) => TokenNode<unknown>)(baseThemeFor(node)),
        };
      }
      return { kind: "value", value: def };
    },
  };
}

/**
 * Anonymous definitions get a synthetic namespace segment. It keeps them from
 * ever aliasing a REGISTERED `comp.<name>` path (a contract key may be any
 * string), while making clear in `tokenPath` that the definition has no
 * override address.
 */
const ANON_NAMES = new WeakMap<object, string>();
let anonCount = 0;

function namespaceSegments(defaults: object, name: string | undefined): readonly string[] {
  if (name !== undefined) return ["comp", name];
  let anon = ANON_NAMES.get(defaults);
  if (anon === undefined) {
    anonCount += 1;
    anon = `$anon${anonCount}`;
    ANON_NAMES.set(defaults, anon);
  }
  return ["comp", anon];
}

function namespaceFor(
  defaults: object,
  node: ThemeScopeNode | null,
  name: string | undefined,
): TokenNamespace {
  return {
    segments: namespaceSegments(defaults, name),
    scope: node,
    defaults: defaultsFor(defaults, node),
    // A component definition is an open, contract-first namespace: an omitted
    // optional token is ABSENT, not an illegal path (see ./token-node).
    unknownIsAbsent: true,
  };
}

/**
 * Resolves one token path: the nearest assignment for `comp.<name>.<path>`,
 * else the definition's default evaluated against the READING scope. Kept as a
 * direct entry point for callers that address a token by path.
 */
export function resolveComponentToken<D extends object>(
  defaults: D,
  path: readonly string[],
  node: ThemeScopeNode | null,
  name?: string,
): unknown {
  return tokenValueAt(namespaceFor(defaults, node, name), path);
}

/**
 * Builds (or returns) the accessor tree of one definition, bound to `node`.
 * The tree is lazy: only the root node is created here, and its children are
 * created as they are reached (./token-node).
 *
 * Trees are cached per (scope, defaults, name), so the app's `md.comp.card.*`
 * and the component's own `useCompTokens(CARD_DEFAULTS, "card")` are the SAME
 * nodes, not two views of the same value. Safe because the nodes are plain
 * closures over the scope — no `computed()`, so nothing is owned by the
 * component that happened to read first (nsh disposes a component's
 * computations with it, which would break a shared cached tree).
 *
 * The defaults OBJECT is the identity, so a module-level definition is built
 * once per scope; an inline literal is a fresh identity (a WeakMap key, never
 * a leak) and can never alias another component's tokens.
 */
const TREES = new WeakMap<ThemeScopeNode, WeakMap<object, Map<string, unknown>>>();
const ROOT_TREES = new WeakMap<object, Map<string, unknown>>();

function cacheFor(node: ThemeScopeNode | null): WeakMap<object, Map<string, unknown>> {
  if (node === null) return ROOT_TREES;
  let byDefaults = TREES.get(node);
  if (byDefaults === undefined) {
    byDefaults = new WeakMap();
    TREES.set(node, byDefaults);
  }
  return byDefaults;
}

function treeFor<D extends object>(
  defaults: D,
  node: ThemeScopeNode | null,
  name: string | undefined,
): TokenTree<D> {
  const byDefaults = cacheFor(node);
  let byName = byDefaults.get(defaults);
  if (byName === undefined) {
    byName = new Map();
    byDefaults.set(defaults, byName);
  }
  const key = name ?? "";
  let tree = byName.get(key);
  if (tree === undefined) {
    tree = tokenNodeAt(namespaceFor(defaults, node, name));
    byName.set(key, tree);
  }
  return tree as TokenTree<D>;
}

export function componentTokenTree<D extends object>(
  defaults: D,
  node: ThemeScopeNode | null,
  name?: string,
): TokenTree<D> {
  return treeFor(defaults, node, name);
}

/**
 * A component's own tokens, bound to the nearest theme. Call it in a component
 * body and read the nodes where they must react. This is the whole public
 * definition API: pass the defaults (and, only when the app should be able to
 * override them through `comp.<name>`, the name).
 *
 * Pass the NODE (`<Title tokens={md.title} />`) and read it where it is
 * consumed; call it (`md.title()`) only when an API wants the plain object.
 */
export function useCompTokens<D extends object>(
  defaults: D & CheckDef<D>,
  name?: string,
): TokenTree<D>;
export function useCompTokens<C extends object>(
  defaults: ComponentDefaults<C>,
  name?: string,
): TokenTree<C>;
export function useCompTokens(defaults: object, name?: string): TokenTree<never> {
  return treeFor(defaults, themeScope(), name) as TokenTree<never>;
}

/** Re-exported so a definition file names one import. */
export type { Accessor };
