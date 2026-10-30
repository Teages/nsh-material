/**
 * MaterialTheme — the token-system facade (`md.sys.*`) over the MD3 stack.
 *
 * `useMaterialTheme()` binds the NEAREST theme scope and returns the system
 * tokens as accessors:
 *
 * ```tsx
 * const md = useMaterialTheme();
 * <Text style={{ color: md.sys.color.onSurface() }} />
 * ```
 *
 * Why accessors and not values: nsh re-evaluates JSX EXPRESSIONS, not
 * component bodies (a body runs once per mount), so a plain value read in a
 * body freezes at mount. An accessor can be stored, passed as a prop,
 * composed into a `computed()`, and read WHERE it reacts; and an accessor
 * cannot be dropped into a style by accident (that is a type error), so the
 * freeze mistake cannot stay silent.
 *
 * Resolution is read-time and appearance-aware: `md.sys.color.primary()`
 * reads the nearest scope's scheme for `colorScheme()` and falls back to the
 * app's static /theme.json tokens outside any scope — the SAME resolver as
 * `role()` (./theme `roleValue`), so the two cannot drift. The typescale and
 * the corner radii do not depend on the theme, so their accessors are shared
 * constant closures built once at module load.
 *
 * Scope contract (nsh): a provided context value is read once, when it is
 * looked up — so call this in a component body, and provide an ACCESSOR
 * (which `MaterialThemeProvider` does) rather than a value.
 */

import { effect, signal } from "nsh";
import type { Accessor, JSX, TextStyle } from "nsh";

import type { ColorScheme, ColorSchemeVariant } from "./color-scheme";
import { createColorScheme } from "./color-scheme";
import { schemeContext } from "./color/scheme-context";
import sys from "./tokens/sys.json";
import { ROLE_NAMES, roleValue } from "./theme";
import type { CornerToken, RoleName, TypeRole } from "./theme";
import { typeStyle } from "./theme";

/** The MD3 system tokens (`md.sys.*`), every leaf an accessor. */
export interface MaterialTheme {
  readonly sys: {
    /** `md.sys.color.*` — the 34 system color roles (md.sys.color), for the
     * current appearance and the nearest scheme scope. */
    readonly color: Readonly<Record<RoleName, Accessor<string>>>;
    /** `md.sys.type.*` — the baseline typescale as Text style fragments
     * (`fontSize`, `lineHeight`, `fontWeight`, `letterSpacing`), so a role
     * spreads straight into a style. */
    readonly type: Readonly<Record<TypeRole, Accessor<TextStyle>>>;
    /** `md.sys.shape.corner.*` — the fixed corner radii in pt. `full` is
     * container-relative (half the smaller side), so it stays with
     * `cornerRadius(corner, containerMinSide)`; the renderer knows the box,
     * this facade does not. */
    readonly shape: {
      readonly corner: Readonly<Record<CornerToken, Accessor<number>>>;
    };
  };
}

/** The typescale is theme-independent: one constant accessor per role. */
const TYPE_DOMAIN = {} as Record<TypeRole, Accessor<TextStyle>>;
for (const name of Object.keys(sys.type.baseline) as TypeRole[]) {
  const style = typeStyle(name);
  TYPE_DOMAIN[name] = () => style;
}

/** Corner radii are theme-independent: one constant accessor per corner. */
const CORNER_DOMAIN = {} as Record<CornerToken, Accessor<number>>;
for (const corner of Object.keys(sys.shape.corner) as CornerToken[]) {
  const value = sys.shape.corner[corner];
  CORNER_DOMAIN[corner] = () => value;
}
const SHAPE_DOMAIN = { corner: CORNER_DOMAIN } as const;

/** One accessor per color role, bound to `scope` (null = static tokens).
 * Deliberately plain closures, not `computed()`: a computed created in a
 * component body is DISPOSED with that component, while a read inside a
 * binding already tracks the signals it touches — memoizing a lookup that is
 * itself one signal read buys nothing and would tie the tree's lifetime to
 * whichever component touched it first. */
function colorDomain(
  scope: Accessor<ColorScheme | null> | null,
): Readonly<Record<RoleName, Accessor<string>>> {
  const colors = {} as Record<RoleName, Accessor<string>>;
  for (const name of ROLE_NAMES) {
    colors[name] =
      scope === null ? () => roleValue(name, null) : () => roleValue(name, scope());
  }
  return colors;
}

/** The theme outside every scope: the app's static /theme.json tokens. */
const BASELINE: MaterialTheme = {
  sys: { color: colorDomain(null), type: TYPE_DOMAIN, shape: SHAPE_DOMAIN },
};

/**
 * The nearest theme's tokens. Call it in a component body (a context lookup
 * is read once, at lookup); read the accessors in the JSX expression or
 * `computed()` where the value must follow a theme change.
 */
export function useMaterialTheme(): MaterialTheme {
  const scope = schemeContext();
  if (scope === null) return BASELINE;
  return { sys: { color: colorDomain(scope), type: TYPE_DOMAIN, shape: SHAPE_DOMAIN } };
}

export interface MaterialThemeProviderProps {
  /** The scheme this subtree draws with. `null` restores the app's static
   * tokens below the provider. */
  scheme?: ColorScheme | null;
  /** Shorthand for `scheme={createColorScheme(seed, { variant, contrast })}`.
   * The scheme is memoized (and cached by ./color-scheme), so passing a seed
   * from a signal costs one HCT pass per distinct seed, not one per render. */
  seed?: string;
  /** The scheme variant used with `seed` (default "tonalSpot"). */
  variant?: ColorSchemeVariant;
  /** The official contrast level used with `seed` (-1..1, default 0). */
  contrast?: number;
  children?: JSX.Element;
}

/** Resolves the provider's inputs; reads the props, so call it where they
 * must be tracked (the effect), not only in the body. */
function schemeFor(props: MaterialThemeProviderProps): ColorScheme | null {
  if (props.seed !== undefined) {
    return createColorScheme(props.seed, { variant: props.variant, contrast: props.contrast });
  }
  return props.scheme ?? null;
}

/**
 * Provides a Material theme (and with it `md.sys.*` and `role()`) to
 * everything below. Nested providers are independent; omitting both `scheme`
 * and `seed` (or passing `scheme={null}`) deliberately falls back to the
 * app's static tokens.
 *
 * The scheme is mirrored into a signal: a provided context value is read
 * once at lookup, so a changing prop has to arrive as an accessor — the same
 * contract as `ColorSchemeScope`, which stays the low-level primitive.
 */
export function MaterialThemeProvider(props: MaterialThemeProviderProps): JSX.Element {
  const current = signal<ColorScheme | null>(schemeFor(props));
  // The effect (not the body) reads the props, so a changed `scheme`/`seed`
  // reaches every consumer instead of freezing at mount.
  effect(() => current.set(schemeFor(props)));
  return <schemeContext.Provider value={current}>{props.children}</schemeContext.Provider>;
}
