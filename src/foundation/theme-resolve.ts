/**
 * Internal per-scope token answers + the static color-role baseline.
 *
 * This module is NOT part of the public barrel (`src/index.ts`): it is the
 * mechanism behind `useMaterialTheme()`, not an API. Apps read color/type/
 * shape values through the `md.*` nodes; keeping these scope walkers internal
 * prevents a second, ambient color-getter surface from appearing beside the
 * node tree.
 *
 * The token resolver in ./material-theme is the only consumer: its
 * `scopeValue` hook asks what ONE scope provides, and `sysDefaults` uses
 * [[baselineRole]] for the no-scope fallback.
 */

import { colorScheme, token } from "nsh";
import type { TextStyle } from "nsh";

import type { RefKey } from "../color/ref";
import { pathValue } from "./theme-scope";
import type { ColorPair, ThemeScopeNode } from "./theme-scope";
import type { CornerToken, TypeRole } from "./theme";

/** A theme token name accepted by [[token]] (from the generated Tokens map). */
type ThemeToken = Parameters<typeof token>[0];

/**
 * Color role names (camelCase, as the JSON data spells them) → the cssVars
 * token in /theme.json. Values live ONLY in theme.json (light + dark); this
 * map is the typed bridge for the `md.sys.color` node tree and the static
 * baseline fallback.
 */
export const ROLE_TOKEN = {
  primary: "md-primary",
  onPrimary: "md-on-primary",
  primaryContainer: "md-primary-container",
  onPrimaryContainer: "md-on-primary-container",
  secondary: "md-secondary",
  onSecondary: "md-on-secondary",
  secondaryContainer: "md-secondary-container",
  onSecondaryContainer: "md-on-secondary-container",
  tertiary: "md-tertiary",
  onTertiary: "md-on-tertiary",
  tertiaryContainer: "md-tertiary-container",
  onTertiaryContainer: "md-on-tertiary-container",
  error: "md-error",
  onError: "md-on-error",
  errorContainer: "md-error-container",
  onErrorContainer: "md-on-error-container",
  surface: "md-surface",
  onSurface: "md-on-surface",
  onSurfaceVariant: "md-on-surface-variant",
  surfaceVariant: "md-surface-variant",
  surfaceContainerLowest: "md-surface-container-lowest",
  surfaceContainerLow: "md-surface-container-low",
  surfaceContainer: "md-surface-container",
  surfaceContainerHigh: "md-surface-container-high",
  surfaceContainerHighest: "md-surface-container-highest",
  surfaceDim: "md-surface-dim",
  surfaceBright: "md-surface-bright",
  surfaceTint: "md-surface-tint",
  inverseSurface: "md-inverse-surface",
  inverseOnSurface: "md-inverse-on-surface",
  inversePrimary: "md-inverse-primary",
  outline: "md-outline",
  outlineVariant: "md-outline-variant",
  scrim: "md-scrim",
} as const satisfies Record<string, ThemeToken>;

/** A system color role (`"primary"`, `"onSecondaryContainer"`, …). */
export type RoleName = keyof typeof ROLE_TOKEN;

/**
 * The app's STATIC baseline for a color role (no scope walk): the value the
 * node resolver falls back to when no scope assigns the token. This is the
 * only baseline read a consumer needs; per-scope values come from
 * [[roleAtScope]].
 */
export function baselineRole(name: RoleName): string {
  return token(ROLE_TOKEN[name]);
}

/**
 * What ONE scope provides for a color role: its explicit `sys.color.<role>`
 * assignment (a literal or a light/dark pair) or, failing that, its scheme
 * (a bulk assignment of all 34 roles). `undefined` = this scope says nothing.
 *
 * This is the per-scope half of the color resolver, used by
 * ./material-theme's `sys` scope hook, so a nearer `scheme` and a nearer
 * per-token assignment are ordered identically everywhere.
 */
export function roleAtScope(scope: ThemeScopeNode, name: RoleName): string | undefined {
  const assigned = pathValue(scope.overrides(), ["sys", "color", name]);
  if (assigned !== undefined) return asColor(assigned);
  const scheme = scope.scheme();
  if (scheme !== null) return scheme[colorScheme() === "dark" ? "dark" : "light"][name];
  return undefined;
}

/** A `sys.color.*` assignment (a literal or a light/dark pair) as one value. */
export function asColor(value: unknown): string {
  if (typeof value === "string") return value;
  const pair = value as ColorPair;
  return colorScheme() === "dark" ? pair.dark : pair.light;
}

/** What ONE scope provides for a reference tone (explicit assignment, else its
 * scheme's ladder); the per-scope half of the ref resolver. */
export function refAtScope(scope: ThemeScopeNode, key: RefKey): string | undefined {
  const assigned = pathValue(scope.overrides(), ["ref", "palette", key]);
  if (assigned !== undefined) return asColor(assigned);
  const scheme = scope.scheme();
  if (scheme !== null) return scheme.ref[key];
  return undefined;
}

/** What ONE scope assigns to a fixed corner radius (`undefined` = nothing). */
export function cornerAtScope(scope: ThemeScopeNode, corner: CornerToken): number | undefined {
  return pathValue(scope.overrides(), ["sys", "shape", "corner", corner]) as number | undefined;
}

/** What ONE scope assigns to a typescale role (`undefined` = nothing). A type
 * style is ONE token, but its fields may be overridden individually — the
 * token resolver merges the fragment field by field. */
export function typeAtScope(scope: ThemeScopeNode, r: TypeRole): TextStyle | undefined {
  return pathValue(scope.overrides(), ["sys", "type", r]) as TextStyle | undefined;
}
