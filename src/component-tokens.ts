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
 *   sizes: { md: { height: 56 } },                      // a literal
 *   disabledContent: derive((md) => withAlpha(md.sys.color.onSurface(), 0.38)),
 * });
 * ```
 *
 * Three default forms, and they cannot be confused:
 * - **literal** — the value itself (`56`, `null`);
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
 * ## Resolution (schema-free)
 *
 * Reading `md.comp.button.filled.container` walks the scope chain for the
 * token's final path (`comp.button.filled.container`): the nearest assignment
 * wins, an absent one keeps walking, and only when nothing is assigned is the
 * definition's default evaluated. Nothing is deep-merged, so an override of
 * one leaf leaves its siblings inheriting.
 *
 * ## Leaves and groups
 *
 * A plain object in a definition is a GROUP. A component token whose VALUE is
 * an object (a text-style fragment, say) is therefore expressed as
 * `derive(() => ({ … }))` — explicit, and it keeps the group/leaf split
 * unambiguous without a marker type.
 */

import type { Accessor } from "nsh";

import type { BaseTheme, TokenNode } from "./material-theme";
import { baseThemeFor, tokenLeaf } from "./material-theme";
import { chainValue, themeScope } from "./theme-scope";
import type { ThemeScopeNode } from "./theme-scope";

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
  /** The nested definition: groups of leaves. */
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
 * Declares a component's tokens. Groups nest; leaves are defaults.
 *
 * The second parameter's type is `D & CheckDef<D>`: `D` is inferred from the
 * argument, so every leaf keeps its own value type (`TokenNode<string>`,
 * `TokenNode<number>`, …), while `CheckDef` rejects a reference-form default
 * that returns a VALUE instead of a `TokenNode`. That is the type lock: writing
 * `(md) => md.sys.color.primary()` fails to compile, so nobody can silently
 * replace a live reference with a baked string.
 */
export function defineComponentTokens<D extends object>(
  name: string,
  def: D & CheckDef<D>,
): ComponentTokens<D> {
  return { name, def };
}

/** Whether a definition node is a leaf (a default) rather than a group. */
type IsLeaf<V> = V extends Derive<unknown>
  ? true
  : V extends (...args: never[]) => unknown
    ? true
    : V extends object
      ? false
      : true;

/** The value a leaf's default resolves to. */
type LeafValue<V> = V extends Derive<infer T>
  ? T
  : V extends (md: BaseTheme) => TokenNode<infer T>
    ? T
    : V extends object
      ? never
      : V;

/** A definition turned into read-time accessors (`md.comp.<name>.<path>`). */
export type TokenTree<D> = {
  readonly [K in keyof D]: IsLeaf<D[K]> extends true
    ? TokenNode<LeafValue<D[K]>>
    : D[K] extends object
      ? TokenTree<D[K]>
      : never;
};

/** A definition node is a group when it is a plain object that is not a
 * `derive(…)` wrapper (an object-valued token is written as `derive`). */
function isGroup(value: unknown): value is Record<string, unknown> {
  return (
    value !== null &&
    typeof value === "object" &&
    !Object.prototype.hasOwnProperty.call(value, "derive")
  );
}

/** Walks a definition to the node at `path` (undefined when absent). */
function defAt(def: unknown, path: readonly string[]): unknown {
  let node = def;
  for (const segment of path) {
    if (!isGroup(node)) return undefined;
    node = node[segment];
  }
  return node;
}

/**
 * Resolves one leaf: the nearest assignment for `comp.<name>.<path>`, else the
 * definition's default evaluated against the READING scope.
 */
export function resolveComponentToken<D>(
  tokens: ComponentTokens<D>,
  path: readonly string[],
  node: ThemeScopeNode | null,
): unknown {
  const assigned = chainValue(node, ["comp", tokens.name, ...path]);
  if (assigned !== undefined) return assigned;
  const def = defAt(tokens.def, path);
  if (def === undefined) {
    throw new Error(`md.comp.${tokens.name}.${path.join(".")} is not a token`);
  }
  if (isGroup(def)) {
    throw new Error(`md.comp.${tokens.name}.${path.join(".")} is a token group`);
  }
  if (typeof def === "function") {
    // A reference: the node resolves in this same scope.
    return (def as (md: BaseTheme) => TokenNode<unknown>)(baseThemeFor(node))();
  }
  if (def !== null && typeof def === "object" && "derive" in def) {
    return (def as Derive<unknown>).derive(baseThemeFor(node));
  }
  return def;
}

/** Builds the accessor tree of one definition, bound to `node`. */
export function componentTokenTree<D>(
  tokens: ComponentTokens<D>,
  node: ThemeScopeNode | null,
): TokenTree<D> {
  const build = (group: Record<string, unknown>, path: readonly string[]): unknown => {
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(group)) {
      const value = group[key];
      const childPath = [...path, key];
      out[key] = isGroup(value)
        ? build(value, childPath)
        : tokenLeaf(`comp.${tokens.name}.${childPath.join(".")}`, () =>
            resolveComponentToken(tokens, childPath, node),
          );
    }
    return out;
  };
  return build(tokens.def as Record<string, unknown>, []) as TokenTree<D>;
}

/**
 * The trees are cached per (scope, definition). Safe because the leaves are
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
 * body and read the accessors where they must react. This is what lets a
 * component render unregistered — and it reads the same paths a registered
 * theme's `md.comp.*` reads, so the value a caller reads is the value the
 * component uses.
 */
export function useComponentTokens<D>(tokens: ComponentTokens<D>): TokenTree<D> {
  return cachedTree(tokens, themeScope());
}

/** The accessor type a component's own token tree has (for prop plumbing). */
export type ComponentTokenTree<D> = TokenTree<D>;

/** Re-exported so a definition file names one import. */
export type { Accessor };
