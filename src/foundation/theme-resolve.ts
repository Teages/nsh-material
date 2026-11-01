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

import { colorScheme } from "nsh";
import type { TextStyle } from "nsh";

import type { RefKey } from "../color/ref";
import color from "./tokens/color.json";
import { pathValue } from "./theme-scope";
import type { ColorPair, ThemeScopeNode } from "./theme-scope";
import type { CornerToken, TypeRole } from "./theme";

/**
 * The app's STATIC baseline scheme: the 35 system color roles, per appearance,
 * from ./tokens/color.json — the library's own design data.
 *
 * The JSON is the ONE source of role names and values: [[RoleName]] is its key
 * type and [[ROLE_NAMES]] its key list, so the node tree, the scheme generator
 * and the data cannot drift. `manifests.test.ts` guards that both appearances
 * carry the same keys.
 */
export type RoleName = keyof typeof color.light;

/** Every system color role, in the baseline data's order (`md.sys.color.*`). */
export const ROLE_NAMES = Object.keys(color.light) as readonly RoleName[];

/** The static baseline values, per appearance. */
export const BASELINE_COLOR = color as unknown as {
  readonly light: Readonly<Record<RoleName, string>>;
  readonly dark: Readonly<Record<RoleName, string>>;
};

/**
 * The app's STATIC baseline for a color role (no scope walk): the value the
 * node resolver falls back to when no scope assigns the token. This is the
 * only baseline read a consumer needs; per-scope values come from
 * [[roleAtScope]].
 *
 * Reactive through `colorScheme()` (the environment's appearance), so a read
 * inside a JSX expression or a `computed()` follows a light/dark flip.
 */
export function baselineRole(name: RoleName): string {
  return colorScheme() === "dark" ? BASELINE_COLOR.dark[name] : BASELINE_COLOR.light[name];
}

/**
 * What ONE scope provides for a color role: its explicit `sys.color.<role>`
 * assignment (a literal or a light/dark pair) or, failing that, its scheme
 * (a bulk assignment of all 35 roles). `undefined` = this scope says nothing.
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
