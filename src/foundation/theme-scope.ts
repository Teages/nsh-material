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
 * This module holds no token values: ./token-node owns path resolution,
 * `theme.ts` the per-scope answers and the static baseline helpers, and
 * ./material-theme the public accessors. It only defines the shape of a scope
 * and its assignment set.
 */

import { context } from "nsh";
import type { Accessor } from "nsh";

import type { ColorScheme } from "./color-scheme";
import type { RefKey } from "../color/ref";
import type { SpacingToken } from "./spacing";
import type {
  CornerToken,
  DurationToken,
  EasingSet,
  EasingToken,
  ElevationLevel,
  RoleName,
  TypeRole,
} from "./theme";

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
    /** `md.ref.typeface.{brand,plain}` — a font family name (null restores
     * the host's default face). */
    typeface?: { brand?: string | null; plain?: string | null };
  };
  /** The semantic layer (md.sys.*). */
  sys?: {
    /** One role at a time; a string is appearance-agnostic (a literal), a
     * pair follows light/dark. */
    color?: Partial<Record<RoleName, string | ColorPair>>;
    /** A whole type-style fragment (the object is ONE leaf — see the module
     * note: leaves are replaced whole, never field by field). */
    type?: Partial<Record<TypeRole, unknown>>;
    /** `md.sys.typescale.<role>.<field>` — one hub column, or a partial row
     * (`{ size: 15 }` keeps the other columns inheriting). */
    typescale?: Partial<
      Record<TypeRole, { font?: string | null; size?: number; lineHeight?: number; tracking?: number; weight?: number }>
    > & {
      /** The hub's emphasized branch (`md.sys.typescale.emphasized.<role>`). */
      emphasized?: Partial<
        Record<TypeRole, { font?: string | null; size?: number; lineHeight?: number; tracking?: number; weight?: number }>
      >;
    };
    /** `md.sys.measurement.space*` — the official spacing scale's dp rows. */
    measurement?: Partial<Record<SpacingToken, number>>;
    shape?: {
      corner?: Partial<Record<CornerToken, number>>;
    };
    /** `md.sys.elevation.level*` — the dp value or the nsh boxShadow channel
     * (or a single field of a level). */
    elevation?: Partial<Record<ElevationLevel, { dp?: number; boxShadow?: string | null }>>;
    /** `md.sys.state.<state>.stateLayerOpacity` and the focus-indicator
     * thickness/offset rows (null by default). */
    state?: Partial<
      Record<"hover" | "focus" | "pressed" | "dragged", { stateLayerOpacity?: number }>
    > & {
      focusIndicator?: { thickness?: number | null; outerOffset?: number | null };
    };
    /** `md.sys.motion.*` — a whole spring row, one curve, or one duration. */
    motion?: {
      /** The canonical hub paths `sys.motion.spring.<speed>.<kind>`, plus the
       * `.standard` scheme branch (see material-theme's BaseTheme docs). */
      spring?: Partial<Record<SpringSpeed, SpringRowOverrides>> & {
        standard?: Partial<Record<SpringSpeed, SpringRowOverrides>>;
      };
      /** `md.sys.motion.easing.<set>.<curve>` — each curve is one
       * cubic-bezier array; a partial set leaves the other rows inheriting. */
      easing?: Partial<Record<EasingToken, Partial<Record<keyof EasingSet, readonly number[]>>>>;
      duration?: Partial<Record<DurationToken, number>>;
    };
  };
  /** The component layer (md.comp.*) — owned by component definitions. */
  comp?: Record<string, unknown>;
}

/** The canonical spring speeds (hub `md.sys.motion.spring.<speed>.<kind>`). */
export type SpringSpeed = "fast" | "default" | "slow";

/** One spring row's field overrides (the row is merged field by field). */
export interface SpringRowOverrides {
  spatial?: { stiffness?: number; damping?: number };
  effects?: { stiffness?: number; damping?: number };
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

/** The nearest scope, or null above every provider. */
export const themeScope = context<ThemeScopeNode | null>(null);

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
