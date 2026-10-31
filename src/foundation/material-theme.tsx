/**
 * MaterialTheme — the token-system facade (`md.*`) over the MD3 stack.
 *
 * Three namespaces, all addressed by their FINAL token path:
 * - `md.ref.palette.primary40()` — the reference layer (tonal ladders);
 * - `md.sys.color.primary()` / `md.sys.type.bodyLarge()` /
 *   `md.sys.shape.corner.large()` — the semantic layer;
 * - `md.comp.*` — the component layer (component definitions, next slice).
 *
 * Every leaf is an ACCESSOR, so a token can be stored, passed as a prop,
 * composed into a `computed()`, and read WHERE it reacts:
 * nsh re-evaluates JSX expressions, not component bodies, so a value read in
 * a body freezes at mount. Dropping an accessor straight into a style is a
 * type error, which keeps the mistake from staying silent.
 *
 * Each leaf also carries its `path`, which is what a token DEFAULT uses to
 * express a reference (`(md) => md.sys.color.primary`) instead of a value.
 *
 * Resolution walks the scope chain once per read (./theme-scope): the nearest
 * assignment wins, an absent one keeps walking, and the bottom of the chain is
 * the app's static `/theme.json` tokens (or the baseline ladder for `ref`).
 */

import { effect, signal } from "nsh";
import type { Accessor, JSX, TextStyle } from "nsh";

import type { ColorScheme, ColorSchemeVariant } from "./color-scheme";
import { createColorScheme } from "./color-scheme";
import { REF_PALETTES, REF_TONES } from "../color/ref";
import type { RefKey } from "../color/ref";
import sys from "../tokens/sys.json";
import { ROLE_NAMES, cornerIn, refIn, roleIn, typeIn } from "./theme";
import type { CornerToken, RoleName, TypeRole } from "./theme";
import { themeScope } from "./theme-scope";
import type { ThemeOverrides, ThemeScopeNode } from "./theme-scope";

/** A token: call it to read the value in the current scope; keep it (do not
 * call it) to pass a reference to another token's definition. */
export interface TokenNode<T> extends Accessor<T> {
  /** The token's final (long) path, e.g. `sys.color.primary`. */
  readonly path: string;
}

/** One namespace's leaves: `md.sys.color.primary` etc. */
type TokenTree<T> = { readonly [K in keyof T]: TokenNode<T[K]> };

/** The layers every consumer has: `md.ref` and `md.sys`. A component default
 * may read ONLY these (see ./component-tokens) — that is what keeps the
 * component-token graph acyclic. */
export interface BaseTheme {
  readonly ref: {
    /** `md.ref.palette.*` — the reference tones (`primary40`), from the
     * nearest scope's scheme or the published baseline ladder. */
    readonly palette: TokenTree<Record<RefKey, string>>;
  };
  readonly sys: {
    /** `md.sys.color.*` — the 34 system color roles for the current
     * appearance and the nearest scope. */
    readonly color: TokenTree<Record<RoleName, string>>;
    /** `md.sys.type.*` — the baseline typescale as Text style fragments. */
    readonly type: TokenTree<Record<TypeRole, TextStyle>>;
    /** `md.sys.shape.corner.*` — fixed corner radii in pt (`full` is
     * container-relative, so it stays with `cornerRadius()`). */
    readonly shape: {
      readonly corner: TokenTree<Record<CornerToken, number>>;
    };
  };
}

/** The standard theme (`md.ref` + `md.sys`). Component tokens live on the
 * app's own theme created by `defineMaterialTheme`. */
export type MaterialTheme = BaseTheme;

/** Builds one accessor leaf with its path attached (shared with
 * ./component-tokens, so every namespace's leaves are the same kind of value). */
export function tokenLeaf<T>(path: string, read: () => T): TokenNode<T> {
  const node = (() => read()) as TokenNode<T>;
  (node as { path: string }).path = path;
  return node;
}

/** Builds a namespace's leaves from a reader over its keys. */
function tree<T extends string, V>(
  prefix: string,
  keys: readonly T[],
  read: (key: T) => V,
): TokenTree<Record<T, V>> {
  const out = {} as Record<T, TokenNode<V>>;
  for (const key of keys) out[key] = tokenLeaf(`${prefix}.${key}`, () => read(key));
  return out as TokenTree<Record<T, V>>;
}

const ROLE_KEYS = ROLE_NAMES as readonly RoleName[];
const TYPE_KEYS = Object.keys(sys.type.baseline) as readonly TypeRole[];
const CORNER_KEYS = Object.keys(sys.shape.corner) as readonly CornerToken[];
const REF_KEYS = REF_PALETTES.flatMap((palette) =>
  REF_TONES.map((tone) => `${palette}${tone}` as RefKey),
);

/** The token facade bound to one scope (null = above every provider). */
function themeFor(node: ThemeScopeNode | null): BaseTheme {
  return {
    ref: { palette: tree("ref.palette", REF_KEYS, (key) => refIn(node, key)) },
    sys: {
      color: tree("sys.color", ROLE_KEYS, (name) => roleIn(node, name)),
      type: tree("sys.type", TYPE_KEYS, (role) => typeIn(node, role)),
      shape: { corner: tree("sys.shape.corner", CORNER_KEYS, (corner) => cornerIn(node, corner)) },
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
 * Provides a Material theme to everything below: `md.*` and `role()` both read
 * the nearest scope. Nested providers are independent; omitting `scheme` and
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
