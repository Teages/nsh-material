/**
 * The theme scope chain — the addressing backbone of the token system.
 *
 * A scope is a node: it may assign tokens (by their FINAL long path, e.g.
 * `sys.color.primary`, `ref.palette.primary40`, `comp.button.containerColor`)
 * and it points at the scope above it. Resolution walks the chain once per
 * read and takes the nearest assignment; nothing is deep-merged, so an
 * override of one leaf never disturbs its siblings — that is what lets a
 * theme restyle one component token without restating the others.
 *
 * Why a chain of nodes and not one merged object:
 * - each node's assignments are a signal, and a read touches every node it
 *   walks PAST (not only the one that answered), so a later assignment added
 *   to the nearer scope re-resolves the read;
 * - the parent link is fixed when the provider mounts, so a scope's ancestry
 *   cannot change under a reader.
 *
 * This module holds no token values: `theme.ts` owns resolution and
 * ./material-theme owns the public accessors. It only defines the shape of an
 * assignment set and the path walk.
 */

import { context } from "nsh";
import type { Accessor } from "nsh";

import type { ColorScheme } from "./color-scheme";
import type { RefKey } from "../color/ref";
import type { CornerToken, RoleName, TypeRole } from "./theme";

/** A color that differs per appearance, for a `sys.color.*` assignment. */
export interface ColorPair {
  readonly light: string;
  readonly dark: string;
}

/**
 * What a scope assigns. Every field is deep-keyed by the token path; an
 * absent leaf means "not assigned here — keep walking up".
 *
 * `undefined` means not assigned. `null` is only meaningful where the token's
 * own type admits it (e.g. a transparent container); everywhere else it is a
 * plain value that the resolver rejects.
 */
export interface ThemeOverrides {
  /** The reference layer (md.ref.palette.*). */
  ref?: {
    /** Reference tones by their token key (`primary40`). */
    palette?: Partial<Record<RefKey, string | ColorPair>>;
  };
  /** The semantic layer (md.sys.*). */
  sys?: {
    /** One role at a time; a string is appearance-agnostic (a literal), a
     * pair follows light/dark. */
    color?: Partial<Record<RoleName, string | ColorPair>>;
    /** A whole type-style fragment (the object is ONE leaf — see the module
     * note: leaves are replaced whole, never field by field). */
    type?: Partial<Record<TypeRole, unknown>>;
    shape?: {
      corner?: Partial<Record<CornerToken, number>>;
    };
  };
  /** The component layer (md.comp.*) — owned by component definitions. */
  comp?: Record<string, unknown>;
}

/** Nothing assigned (shared by the primitives that only carry a scheme). */
export const NO_OVERRIDES: Accessor<ThemeOverrides | null> = () => null;

/** One scope: what it assigns, its scheme (a bulk `sys.color` assignment) and
 * the scope above it. */
export interface ThemeScopeNode {
  /** The bulk system-color assignment this scope provides (a runtime scheme),
   * or null. A `sys.color.*` assignment in `overrides` is more specific and
   * wins over it within the same scope. */
  readonly scheme: Accessor<ColorScheme | null>;
  /** What this scope assigns (reactive: a provider mirrors its prop here). */
  readonly overrides: Accessor<ThemeOverrides | null>;
  /**
   * Whether this scope STOPS inheritance: an unassigned token reads the app's
   * static baseline here instead of the enclosing scope's value.
   *
   * Inheritance is the default (an absent token keeps walking up). Reset is the
   * explicit form, kept for the established `scheme={null}` contract — silently
   * turning that into "inherit the parent" would have changed what existing
   * callers already render.
   */
  readonly reset: Accessor<boolean>;
  /** The enclosing scope, fixed when this one mounted. */
  readonly parent: ThemeScopeNode | null;
}

/** The default: inherit from the enclosing scope. */
export const NO_RESET: Accessor<boolean> = () => false;

/** The nearest scope, or null above every provider. */
export const themeScope = context<ThemeScopeNode | null>(null);

/**
 * The nearest assignment of `path` in the chain: `undefined` when no scope
 * assigns it. Every scope walked past is read (so its signal is tracked), which
 * is what makes a later assignment in a NEARER scope re-resolve a read that
 * previously fell through to a farther one.
 *
 * `reset` stops the walk: a resetting scope deliberately severs inheritance, so
 * an unassigned token reads the app's static baseline instead of the enclosing
 * scope's value.
 */
export function chainValue(node: ThemeScopeNode | null, path: readonly string[]): unknown {
  return assignedValues(node, path)[0];
}

/**
 * EVERY assignment of `path` in the chain, nearest first (empty when none).
 *
 * Object-valued tokens need the whole list, not just the nearest answer: a
 * nearer `{ fontWeight }` over a farther `{ fontFamily }` must merge field by
 * field, so both scopes' assignments are read. Every scope walked is also
 * TRACKED (its `overrides`/`reset` read), which is what makes a later
 * assignment in a nearer scope re-resolve a read that used to fall through.
 */
export function assignedValues(
  node: ThemeScopeNode | null,
  path: readonly string[],
): unknown[] {
  const values: unknown[] = [];
  for (let scope = node; scope !== null; scope = scope.parent) {
    const assigned = pathValue(scope.overrides(), path);
    if (assigned !== undefined) values.push(assigned);
    if (scope.reset()) break;
  }
  return values;
}

/** Reads `path` from an assignment set (no chain walk). */
export function pathValue(overrides: ThemeOverrides | null, path: readonly string[]): unknown {
  if (overrides === null) return undefined;
  let value: unknown = overrides;
  for (const segment of path) {
    if (value === null || typeof value !== "object") return undefined;
    value = (value as Record<string, unknown>)[segment];
  }
  return value;
}
