/**
 * Component tokens (md.comp.*): a component owns its token DEFINITIONS, a
 * theme may override them, and both the app and the component read the same
 * resolved values.
 *
 * ## The definition
 *
 * ```ts
 * export const BUTTON_TOKENS = defineComponentTokens("button", {
 *   filled: {
 *     container: (md) => md.sys.color.primary,          // a reference
 *     content: (md) => md.sys.color.onPrimary,          // a reference
 *   },
 *   sizes: { md: { height: 56 } },                      // a literal group
 *   disabledContent: derive((md) => withAlpha(md.sys.color.onSurface(), 0.38)),
 * });
 * ```
 *
 * Three default forms, and they cannot be confused:
 * - **literal** — the value itself (`56`, `null`, or a plain object/array);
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
 * written once follows whichever theme the consumer sits under.
 *
 * ## Contract-first (recommended for new components)
 *
 * ```ts
 * interface CardToken {
 *   paddingX: LengthValue;
 *   backgroundColor: ColorValue;
 *   title: { fontFamily: string; fontWeight: TextStyle["fontWeight"] };
 * }
 * const CARD_TOKENS = defineComponentTokens<CardToken>("card", { … });
 * ```
 *
 * The explicit type parameter is the component's PUBLIC contract: it keeps
 * platform value types (`ColorValue`, `LengthValue`, a `TextStyle` field) in
 * the app's API instead of narrowing to the literal defaults (`"500"`), and it
 * is what a theme's override object is checked against. Material supplies the
 * names, hierarchy, defaults and references; nsh supplies the value types —
 * there is no platform-value conversion layer between them.
 *
 * ## Resolution (schema-free)
 *
 * Reading `md.comp.button.filled.container()` walks the scope chain for the
 * token's final path (`comp.button.filled.container`): the nearest assignment
 * wins, an absent one keeps walking, and only when nothing is assigned is the
 * definition's default evaluated. Objects merge field by field (`md.title()`
 * reflects a nested `md.title.fontWeight` override), arrays are replaced whole.
 * All of that lives in ./token-node — this module only publishes a
 * definition's defaults as a namespace.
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
import type { Accessor } from "nsh";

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

/** A component's token definitions, under its `md.comp.<name>` namespace. */
export interface ComponentTokens<D> {
  /** The component's namespace name (`button`). */
  readonly name: string;
  /** The nested definition: groups, literals, references and derivations. */
  readonly def: D;
}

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
 * `TokenNode` — the compile-time half of the reference rule. */
type CheckDef<D> = {
  readonly [K in keyof D]: D[K] extends Derive<unknown>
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
  readonly [K in keyof C]: C[K] extends readonly unknown[]
    ? DefaultForm<C[K]>
    : C[K] extends object
      ? ComponentDefaults<C[K]> | DefaultForm<C[K]>
      : DefaultForm<C[K]>;
};

type DefaultForm<T> = T | Derive<T> | ((md: BaseTheme) => TokenNode<T>);

/**
 * Declares a component's tokens. Groups nest; leaves are defaults.
 *
 * Two shapes, one function:
 *
 * 1. **Inferred** (`defineComponentTokens("button", { … })`): `D` is inferred
 *    from the argument, so every leaf keeps its own (narrow) value type, and
 *    `CheckDef<D>` rejects a reference-form default that returns a VALUE
 *    instead of a `TokenNode`. That is the type lock: writing
 *    `(md) => md.sys.color.primary()` fails to compile, so nobody can silently
 *    replace a live reference with a baked string.
 * 2. **Contract-first** (`defineComponentTokens<CardToken>("card", { … })`):
 *    the type parameter is the component's PUBLIC contract (platform value
 *    types), and the defaults are checked against [[ComponentDefaults]] — so a
 *    literal, a `derive(...)` and a reference are all allowed where the
 *    contract says `ColorValue`, while a wrong type is still a compile error.
 */
export function defineComponentTokens<D extends object>(
  name: string,
  def: D & CheckDef<D>,
): ComponentTokens<D>;
export function defineComponentTokens<C extends object>(
  name: string,
  def: ComponentDefaults<C>,
): ComponentTokens<C>;
export function defineComponentTokens(name: string, def: object): ComponentTokens<never> {
  return { name, def } as ComponentTokens<never>;
}

/** The value a default form resolves to (references and derivations unwrap). */
export type ResolvedDefault<V> = V extends Derive<infer T>
  ? T
  : V extends (md: BaseTheme) => TokenNode<infer T>
    ? T
    : V extends readonly unknown[]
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

/** A plain object (not an array, not `null`). */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** A `derive(…)` wrapper (the one object form that is a LEAF, not a group). */
function isDerive(value: unknown): value is Derive<unknown> {
  return isRecord(value) && typeof value.derive === "function";
}

/** A definition node is a group when it is a plain object that is not a
 * `derive(…)` wrapper. A plain object is BOTH a group and a value — the reader
 * decides which by property access or by calling the node. */
function isGroup(value: unknown): value is Record<string, unknown> {
  return isRecord(value) && !isDerive(value);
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
function defaultsFor<D>(tokens: ComponentTokens<D>, node: ThemeScopeNode | null): TokenDefaults {
  return {
    at(path) {
      const def = defAt(tokens.def, path);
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

function namespaceFor<D>(
  tokens: ComponentTokens<D>,
  node: ThemeScopeNode | null,
): TokenNamespace {
  return { segments: ["comp", tokens.name], scope: node, defaults: defaultsFor(tokens, node) };
}

/**
 * Resolves one token path: the nearest assignment for `comp.<name>.<path>`,
 * else the definition's default evaluated against the READING scope. Kept as a
 * direct entry point for callers that address a token by path.
 */
export function resolveComponentToken<D>(
  tokens: ComponentTokens<D>,
  path: readonly string[],
  node: ThemeScopeNode | null,
): unknown {
  return tokenValueAt(namespaceFor(tokens, node), path);
}

/**
 * Builds the accessor tree of one definition, bound to `node`. The tree is
 * lazy: only the root node is created here, and its children are created as
 * they are reached (./token-node).
 */
export function componentTokenTree<D>(
  tokens: ComponentTokens<D>,
  node: ThemeScopeNode | null,
): TokenTree<D> {
  return tokenNodeAt(namespaceFor(tokens, node)) as unknown as TokenTree<D>;
}

/**
 * The trees are cached per (scope, definition). Safe because the nodes are
 * plain closures over the scope — no `computed()`, so nothing is owned by the
 * component that happened to read first (nsh disposes a component's
 * computations with it, which would break a shared cached tree).
 */
const TREES = new WeakMap<ThemeScopeNode, Map<ComponentTokens<object>, unknown>>();
const ROOT_TREES = new Map<ComponentTokens<object>, unknown>();

function cachedTree<D>(tokens: ComponentTokens<D>, node: ThemeScopeNode | null): TokenTree<D> {
  if (node === null) {
    let tree = ROOT_TREES.get(tokens as ComponentTokens<object>);
    if (tree === undefined) {
      tree = componentTokenTree(tokens, null);
      ROOT_TREES.set(tokens as ComponentTokens<object>, tree);
    }
    return tree as TokenTree<D>;
  }
  let byToken = TREES.get(node);
  if (byToken === undefined) {
    byToken = new Map();
    TREES.set(node, byToken);
  }
  let tree = byToken.get(tokens as ComponentTokens<object>);
  if (tree === undefined) {
    tree = componentTokenTree(tokens, node);
    byToken.set(tokens as ComponentTokens<object>, tree);
  }
  return tree as TokenTree<D>;
}

/**
 * A component's OWN tokens, bound to the nearest theme. Call it in a component
 * body and read the nodes where they must react. This is what lets a component
 * render unregistered — and it reads the same paths a registered theme's
 * `md.comp.*` reads, so the value a caller reads is the value the component
 * uses.
 *
 * Pass the NODE (`<Title tokens={md.title} />`) and read it where it is
 * consumed; call it (`md.title()`) only when an API wants the plain object.
 */
export function useCompTokens<D>(tokens: ComponentTokens<D>): TokenTree<D> {
  return cachedTree(tokens, themeScope());
}

/** The pre-`useCompTokens` name, kept for the component families written
 * against it (`useCompTokens` is the public spelling). */
export const useComponentTokens = useCompTokens;

/** The accessor type a component's own token tree has (for prop plumbing). */
export type ComponentTokenTree<D> = TokenTree<D>;

/** Re-exported so a definition file names one import. */
export type { Accessor };
