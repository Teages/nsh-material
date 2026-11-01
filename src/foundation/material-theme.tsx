/**
 * MaterialTheme — the token-system facade (`md.*`) over the MD3 stack.
 *
 * Three namespaces, all addressed by their FINAL token path:
 * - `md.ref.palette.primary40()` — the reference layer (tonal ladders);
 * - `md.sys.color.primary()` / `md.sys.type.bodyLarge()` /
 *   `md.sys.shape.corner.large()` — the semantic layer;
 * - `md.comp.*` — the component layer (component definitions, next slice).
 *
 * Every token is a NODE (./token-node): property access extends the path and
 * says nothing about values, and CALLING the node reads it. So a token can be
 * stored, passed as a prop, composed into a `computed()`, and read WHERE it
 * reacts: nsh re-evaluates JSX expressions, not component bodies, so a value
 * read in a body freezes at mount. Dropping a node straight into a style is a
 * type error, which keeps the mistake from staying silent.
 *
 * A node's path metadata lives under a symbol (`tokenPath(node)`), because
 * each leaf's path is what a token DEFAULT uses to express a reference
 * (`(md) => md.sys.color.primary`) instead of a baked value — and a contract
 * field may legitimately be named `path`.
 *
 * Resolution walks the scope chain once per read (./theme-scope): the nearest
 * assignment wins (a scope's color SCHEME is a bulk assignment at that scope),
 * an absent one keeps walking, and the bottom of the chain is the library's
 * static baseline data (`./tokens/color.json`, or the published ladder for
 * `ref`).
 */

import { effect, signal } from "nsh";
import type { JSX, TextStyle } from "nsh";

import type { ColorScheme, ColorSchemeVariant } from "./color-scheme";
import { createColorScheme } from "./color-scheme";
import { BASELINE_REF } from "../color/baseline";
import { REF_PALETTES, REF_TONES } from "../color/ref";
import type { RefKey } from "../color/ref";
import sys from "./tokens/sys.json";
import { ROLE_NAMES, typeStyle } from "./theme";
import {
  baselineRole,
  cornerAtScope,
  refAtScope,
  roleAtScope,
  typeAtScope,
} from "./theme-resolve";
import type { CornerToken, RoleName, TypeRole } from "./theme";
import { themeScope } from "./theme-scope";
import type { ThemeOverrides, ThemeScopeNode } from "./theme-scope";
import type { TokenDefaults, TokenNamespace, TokenNode } from "./token-node";
import { tokenNodeAt, tokenPath } from "./token-node";

/** A token node (see ./token-node): property access extends the path, calling
 * reads the value. `md.sys.color.primary()` is a value, `md.sys.color.primary`
 * is the live reference. */
export type { TokenMeta, TokenNode } from "./token-node";
export { TOKEN_META, tokenPath } from "./token-node";

/** The layers every consumer has: `md.ref` and `md.sys`. A component default
 * may read ONLY these (see ./component-tokens) — that is what keeps the
 * component-token graph acyclic. */
export interface BaseTheme {
  readonly ref: {
    /** `md.ref.palette.*` — the reference tones (`primary40`), from the
     * nearest scope or the published baseline ladder. */
    readonly palette: TokenNode<Record<RefKey, string>>;
  };
  readonly sys: {
    /** `md.sys.color.*` — the 34 system color roles for the current
     * appearance and the nearest scope. */
    readonly color: TokenNode<Record<RoleName, string>>;
    /** `md.sys.type.*` — the baseline typescale as Text style fragments. */
    readonly type: TokenNode<Record<TypeRole, TextStyle>>;
    /** `md.sys.shape.corner.*` — fixed corner radii in pt (`full` is
     * container-relative, so it stays with `cornerRadius()`). */
    readonly shape: {
      readonly corner: TokenNode<Record<CornerToken, number>>;
    };
  };
}

/** The standard theme (`md.ref` + `md.sys`). Component tokens live on the
 * app's own theme created by `defineMaterialTheme`. */
export type MaterialTheme = BaseTheme;

const ROLE_KEYS = ROLE_NAMES as readonly RoleName[];
const TYPE_KEYS = Object.keys(sys.type.baseline) as readonly TypeRole[];
const CORNER_KEYS = Object.keys(sys.shape.corner) as readonly CornerToken[];
const REF_KEYS = REF_PALETTES.flatMap((palette) =>
  REF_TONES.map((tone) => `${palette}${tone}` as RefKey),
);

/**
 * `md.ref.palette.*` defaults. A reference tone is a LEAF whose baseline is the
 * published ladder; the nearest scope's ladder (an explicit tone or its scheme)
 * is answered by the namespace's `scopeValue` hook, so this layer publishes the
 * bottom of the chain only. Its group is enumerable, so `md.ref.palette()`
 * reads the whole ladder.
 */
function refDefaults(): TokenDefaults {
  return {
    at(path) {
      if (path.length === 0) return undefined;
      if (path[0] !== "palette") return undefined;
      if (path.length === 1) return { kind: "group", keys: REF_KEYS };
      if (path.length > 2) return undefined;
      return { kind: "value", value: BASELINE_REF[path[1] as RefKey] };
    },
  };
}

/**
 * `md.sys.*` defaults. The nearest scope (an explicit assignment or its scheme,
 * up to `reset`) is answered by the namespace's `scopeValue` hook; a leaf only
 * publishes the app's static baseline, so the chain is walked once. The groups
 * (`md.sys.color`, `md.sys.shape.corner`) are enumerable, so calling one
 * aggregates it.
 *
 * `sys.type` is a leaf whose VALUE is an object, so an override of one field
 * (`{ fontWeight: 700 }`) merges over the baseline fragment — the resolver owns
 * that, this layer only publishes the baseline.
 */
function sysDefaults(): TokenDefaults {
  return {
    at(path) {
      const [layer, a, b] = path;
      // A path BELOW a leaf is not a default of its own: the resolver reaches
      // it by reading through the parent object (a type style's fields, say),
      // so returning the whole parent here would descend forever.
      if (layer === "color") {
        if (a === undefined) return { kind: "group", keys: ROLE_KEYS };
        if (b !== undefined) return undefined;
        // `null` scope = the app's static baseline: the per-scope answer was
        // the namespace's `scopeValue` hook, so this is not a second walk.
        return { kind: "value", value: baselineRole(a as RoleName) };
      }
      if (layer === "type") {
        if (a === undefined) return { kind: "group", keys: TYPE_KEYS };
        if (b !== undefined) return undefined;
        return { kind: "value", value: typeStyle(a as TypeRole) };
      }
      if (layer === "shape" && a === "corner") {
        if (b === undefined) return { kind: "group", keys: CORNER_KEYS };
        if (path.length > 3) return undefined;
        return { kind: "value", value: sys.shape.corner[b as CornerToken] };
      }
      return undefined;
    },
  };
}

/** The token facade bound to one scope (null = above every provider). */
function themeFor(node: ThemeScopeNode | null): BaseTheme {
  const refNs: TokenNamespace = {
    segments: ["ref"],
    scope: node,
    defaults: refDefaults(),
    // A scheme is a bulk `ref.palette` assignment at its scope, so a nearer
    // scheme answers before a farther explicit tone.
    scopeValue: (scope, path) =>
      path[0] === "palette" && path.length === 2
        ? refAtScope(scope, path[1] as RefKey)
        : undefined,
  };
  const sysNs: TokenNamespace = {
    segments: ["sys"],
    scope: node,
    defaults: sysDefaults(),
    // Same for `sys.color`: the scope's own assignment, else its scheme.
    scopeValue: (scope, path) => {
      if (path[0] === "color" && path.length === 2) return roleAtScope(scope, path[1] as RoleName);
      if (path[0] === "type" && path.length === 2) return typeAtScope(scope, path[1] as TypeRole);
      if (path[0] === "shape" && path[1] === "corner" && path.length === 3) {
        return cornerAtScope(scope, path[2] as CornerToken);
      }
      return undefined;
    },
  };
  function at<T>(ns: TokenNamespace, path: readonly string[]): TokenNode<T> {
    return tokenNodeAt(ns, path) as TokenNode<T>;
  }
  return {
    ref: { palette: at(refNs, ["palette"]) },
    sys: {
      color: at(sysNs, ["color"]),
      type: at(sysNs, ["type"]),
      shape: { corner: at(sysNs, ["shape", "corner"]) },
    },
  };
}

/**
 * One facade per scope, cached. Safe to share across components because every
 * leaf is a plain closure over the scope (no `computed()`), so nothing is owned
 * by whichever component read it first — nsh disposes a component's
 * computations with that component, which would break a shared tree.
 */
const FACADES = new WeakMap<ThemeScopeNode, BaseTheme>();

/** The theme of one scope (used by component-token defaults, which must
 * evaluate in the READING scope). */
export function baseThemeFor(node: ThemeScopeNode | null): BaseTheme {
  if (node === null) return ROOT_THEME;
  const cached = FACADES.get(node);
  if (cached !== undefined) return cached;
  const built = themeFor(node);
  FACADES.set(node, built);
  return built;
}

/** The theme outside every provider (built once: its leaves read the app's
 * static tokens, and no component owns them). */
const ROOT_THEME: BaseTheme = themeFor(null);

/**
 * The nearest theme's tokens. Call it in a component body (a context lookup is
 * read once, at lookup); read the accessors in the JSX expression or
 * `computed()` where the value must follow a theme change.
 */
export function useMaterialTheme(): BaseTheme {
  return baseThemeFor(themeScope());
}

export interface MaterialThemeProviderProps {
  /** The scheme this subtree draws with: a bulk `sys.color` assignment.
   * `null` restores the app's static tokens below the provider. */
  scheme?: ColorScheme | null;
  /** Shorthand for `scheme={createColorScheme(seed, { variant, contrast })}`.
   * The scheme is memoized (./color-scheme), so passing a seed from a signal
   * costs one HCT pass per distinct seed, not one per render. */
  seed?: string;
  /** The scheme variant used with `seed` (default "tonalSpot"). */
  variant?: ColorSchemeVariant;
  /** The official contrast level used with `seed` (-1..1, default 0). */
  contrast?: number;
  /** Per-token assignments, keyed by the FINAL token path
   * (`sys.color.primary`, `ref.palette.primary40`). Nothing is deep-merged:
   * each leaf is replaced whole, and an absent leaf keeps inheriting. */
  overrides?: ThemeOverrides;
  children?: JSX.Element;
}

/** Resolves the provider's inputs; reads the props, so call it where they must
 * be tracked (the effect), not only in the body. */
function schemeFor(props: MaterialThemeProviderProps): ColorScheme | null {
  if (props.seed !== undefined) {
    return createColorScheme(props.seed, { variant: props.variant, contrast: props.contrast });
  }
  return props.scheme ?? null;
}

/**
 * Provides a Material theme to everything below: every `md.*` node reads the
 * nearest scope. Nested providers are independent; omitting `scheme` and
 * `seed` (or passing `scheme={null}`) falls back to the app's static tokens,
 * while `overrides` can still assign individual tokens.
 */
export function MaterialThemeProvider(props: MaterialThemeProviderProps): JSX.Element {
  const scheme = signal<ColorScheme | null>(schemeFor(props));
  const overrides = signal<ThemeOverrides | null>(props.overrides ?? null);
  const reset = signal(props.seed === undefined && props.scheme === null);
  const parent = themeScope();
  const node: ThemeScopeNode = {
    scheme,
    overrides,
    // `scheme={null}` is the explicit reset (as in ColorSchemeScope); an
    // OMITTED scheme inherits the enclosing scope. Mirrored into a signal so
    // no accessor reads `props` after the render (a deferred prop read is
    // both untracked and unsafe).
    reset,
    parent,
  };
  // The effect (not the body) reads the props, so a changed scheme/seed or a
  // changed overrides object reaches every consumer instead of freezing.
  effect(() => scheme.set(schemeFor(props)));
  effect(() => overrides.set(props.overrides ?? null));
  effect(() => reset.set(props.seed === undefined && props.scheme === null));
  return <themeScope.Provider value={node}>{props.children}</themeScope.Provider>;
}
