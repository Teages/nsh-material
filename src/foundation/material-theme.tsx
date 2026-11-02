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
import spacing from "./tokens/spacing.json";
import { ROLE_NAMES, elevationShadow, typescaleToTextStyle } from "./theme";
import {
  baselineRole,
  cornerAtScope,
  refAtScope,
  roleAtScope,
  typeAtScope,
} from "./theme-resolve";
import type {
  CornerToken,
  DurationToken,
  EasingSet,
  EasingToken,
  ElevationLevel,
  RoleName,
  SpringSpec,
  SpringToken,
  TypeRole,
} from "./theme";
import type { SpacingToken } from "./spacing";
import { themeScope } from "./theme-scope";
import type { ThemeOverrides, ThemeScopeNode } from "./theme-scope";
import { pathValue } from "./theme-scope";
import type { TokenDefaultNode, TokenDefaults, TokenNamespace, TokenNode } from "./token-node";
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
    /** `md.ref.typeface.{brand,plain}` — the reference font-family slots.
     * Both default to `null` (neither pinned snapshot publishes a family
     * name; androidx TypefaceTokens.kt maps both to the system sans-serif,
     * which the host's default face already is). The slots stay addressable
     * so a theme override reaches `md.sys.typescale.*.font` — and therefore
     * every `md.sys.type.*()` consumer's `fontFamily`. */
    readonly typeface: TokenNode<{ readonly brand: string | null; readonly plain: string | null }>;
  };
  readonly sys: {
    /** `md.sys.color.*` — the 35 system color roles for the current
     * appearance and the nearest scope. */
    readonly color: TokenNode<Record<RoleName, string>>;
    /** `md.sys.type.*` — the baseline typescale as Text style fragments. */
    readonly type: TokenNode<Record<TypeRole, TextStyle>>;
    /** `md.sys.typescale.*` — the hub's typescale rows with its five COLUMN
     * names (`font`, `size`, `lineHeight`, `tracking`, `weight`), so a
     * component token can reference `md.sys.typescale.label-large.size`
     * (camelCased `labelLarge`). The emphasized set is the hub's
     * `md.sys.typescale.emphasized.<role>` branch (same five columns).
     * `font` resolves through the row's ref slot (`fontRole` — brand for
     * Display/Headline/TitleLarge, plain otherwise), so it is null until a
     * theme assigns that slot (neither snapshot publishes a family). A
     * direct `sys.typescale.<role>.font` assignment still wins.
     * `md.sys.type` is the baseline TextStyle aggregate derived from these
     * columns. */
    readonly typescale: TokenNode<
      Record<TypeRole, TypescaleRow> & { readonly emphasized: Record<TypeRole, TypescaleRow> }
    >;
    /** `md.sys.measurement.space*` — the official spacing scale
     * (`space100` = 8pt … `space900` = 72pt) as addressable numbers, so a
     * theme can override a length. `spacing()` stays the static baseline
     * read; `spacingFrom(md, name)` reads this node. */
    readonly measurement: TokenNode<Record<SpacingToken, number>>;
    /** `md.sys.shape.corner.*` — fixed corner radii in pt (`full` is
     * container-relative, so it stays with `cornerRadius()`). */
    readonly shape: {
      readonly corner: TokenNode<Record<CornerToken, number>>;
    };
    /** `md.sys.elevation.level0..5` — the spec's elevation rows: the depth
     * in dp plus the nsh `boxShadow` channel that renders it. */
    readonly elevation: TokenNode<Record<ElevationLevel, ElevationRow>>;
    /** `md.sys.state.<state>.stateLayerOpacity` — the four interaction-state
     * opacity tokens (`md.sys.state.hover.state-layer-opacity` in the hub). */
    readonly state: TokenNode<{
      readonly hover: { readonly stateLayerOpacity: number };
      readonly focus: { readonly stateLayerOpacity: number };
      readonly pressed: { readonly stateLayerOpacity: number };
      readonly dragged: { readonly stateLayerOpacity: number };
      /** The hub's focus-indicator rows: `null` by default (no published
       * numeric values); a theme may assign them. */
      readonly focusIndicator: {
        readonly thickness: number | null;
        readonly outerOffset: number | null;
      };
    }>;
    /** `md.sys.motion.*` — spring physics, easing curves and durations.
     *
     * Springs use the hub's canonical path `md.sys.motion.spring.<speed>.<kind>`
     * (`fast.spatial`, `default.effects`, …) and resolve the EXPRESSIVE
     * (GM3 default) scheme. The androidx MotionScheme axis is a code-level
     * choice, not a hub token path, so the alternate standard scheme is the
     * library extension `md.sys.motion.spring.standard.<speed>.<kind>`.
     * Easing follows the hub's dotted groups (`easing.standard.decelerate`,
     * `easing.emphasized.accelerate`); the hub's base curve (`easing.standard`)
     * is the LOCAL `easing.standard.base` value channel (see EasingSet), since
     * a node cannot be both a callable curve and a group. `bezier(md,
     * "standard")` reads that channel. Durations keep their token names
     * (`short1`). */
    readonly motion: {
      readonly spring: TokenNode<{
        readonly fast: SpringRow;
        readonly default: SpringRow;
        readonly slow: SpringRow;
        readonly standard: {
          readonly fast: SpringRow;
          readonly default: SpringRow;
          readonly slow: SpringRow;
        };
      }>;
      readonly easing: Record<EasingToken, EasingCurveNode>;
      readonly duration: TokenNode<Record<DurationToken, number>>;
    };
  };
}

/** One `md.sys.typescale.<role>` row: the hub's five typescale columns. */
export interface TypescaleRow {
  /** The family resolved through this row's ref slot (`md.ref.typeface.
   * <fontRole>`); `null` = no published family (host default face), still
   * addressable so a theme override can set one. */
  readonly font: string | null;
  readonly size: number;
  readonly lineHeight: number;
  readonly tracking: number;
  readonly weight: number;
}

/** One `md.sys.elevation.level*` row: the token's value in dp plus the nsh
 * style channel (`boxShadow`) that draws it. */
export interface ElevationRow {
  readonly dp: number;
  readonly boxShadow: string | null;
}

/** One easing set node: the LOCAL base value channel plus the hub's
 * decelerate/accelerate rows. The set is a GROUP so each curve is an
 * independently typed/overridable leaf; `base` maps the hub's base path (an
 * nsh adaptation, see [[EasingSet]] in ./theme). */
export type EasingCurveNode = TokenNode<EasingSet>;

/** The androidx motion-scheme axis (`expressive` is the M3 default). */
export type MotionSchemeName = "expressive" | "standard";

/** One canonical spring row: the spatial and effects springs of one speed. */
export interface SpringRow {
  readonly spatial: SpringSpec;
  readonly effects: SpringSpec;
}

/** The standard theme (`md.ref` + `md.sys`). Component tokens live on the
 * app's own theme created by `defineMaterialTheme`. */
export type MaterialTheme = BaseTheme;

const ROLE_KEYS = ROLE_NAMES as readonly RoleName[];
const TYPE_KEYS = Object.keys(sys.type.baseline) as readonly TypeRole[];
const CORNER_KEYS = Object.keys(sys.shape.corner) as readonly CornerToken[];
const ELEVATION_KEYS = Object.keys(sys.elevation.levels) as readonly ElevationLevel[];
const STATE_KEYS = ["hover", "focus", "pressed", "dragged"] as const;
const STATE_GROUP_KEYS = [...STATE_KEYS, "focusIndicator"] as const;
const FOCUS_INDICATOR_KEYS = ["thickness", "outerOffset"] as const;
const TYPESCALE_FIELDS = sys.type.typescaleFields as readonly (keyof TypescaleRow)[];
const MOTION_KEYS = ["spring", "easing", "duration"] as const;
const EASING_TOKENS = ["standard", "emphasized"] as const;
const EASING_CURVE_KEYS = ["base", "decelerate", "accelerate"] as const satisfies readonly (keyof EasingSet)[];
const SPRING_SPEEDS = ["fast", "default", "slow"] as const;
const SPRING_KINDS = ["spatial", "effects"] as const;
const TYPEFACE_KEYS = ["brand", "plain"] as const;
const MEASUREMENT_KEYS = spacing.tokens.map((row) => row.name) as readonly SpacingToken[];
/** `spatial` -> `Spatial` (the data's flat androidx spelling). */
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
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
      if (path[0] === "typeface") {
        if (path.length === 1) return { kind: "group", keys: TYPEFACE_KEYS };
        if (path.length > 2) return undefined;
        if (!(TYPEFACE_KEYS as readonly string[]).includes(path[1])) return undefined;
        // No family in either pinned snapshot: null means the host's face.
        return { kind: "value", value: null };
      }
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
/**
 * The design-data node at `path`: a JSON object is a GROUP (its keys are
 * addressable), an array or a scalar is ONE value. This is the generic form
 * for data blocks whose shape already matches the token paths
 * (`sys.motion.*`); blocks that need a rename keep an explicit branch.
 */
function dataAt(data: unknown, path: readonly string[]): TokenDefaultNode | undefined {
  let value: unknown = data;
  for (const segment of path) {
    if (Array.isArray(value) || typeof value !== "object" || value === null) return undefined;
    if (!(segment in (value as Record<string, unknown>))) return undefined;
    value = (value as Record<string, unknown>)[segment];
  }
  if (value === undefined) return undefined;
  if (typeof value === "object" && value !== null && !Array.isArray(value)) {
    return { kind: "group", keys: Object.keys(value) };
  }
  return { kind: "value", value };
}

function sysDefaults(node: ThemeScopeNode | null): TokenDefaults {
  /** The hub's five typescale columns as a Text style fragment — the ONE
   * conversion both `sys.typescale` and the `sys.type` TextStyle aggregate use,
   * so the two namespaces cannot disagree. */
  const styleFromRow = (row: TypescaleRow): TextStyle => typescaleToTextStyle(row);
  return {
    at(path) {
      const [layer, a, b, c] = path;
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
      // `md.sys.type.<role>` is the TextStyle aggregate for one row of
      // `md.sys.typescale.<role>.<column>`. It is DERIVED from the typescale
      // resolution in the reading scope (never from a second copy of the
      // numbers), so a `sys.typescale` override reaches every consumer of
      // `md.sys.type` — and a direct `sys.type.<role>` assignment still wins,
      // because the resolver merges it over this derived default field by
      // field (the module's "an assignment replaces a leaf" rule).
      if (layer === "type") {
        if (a === undefined) return { kind: "group", keys: TYPE_KEYS };
        if (b !== undefined) return undefined;
        const role = a as TypeRole;
        return {
          kind: "derive",
          run: () => styleFromRow(baseThemeFor(node).sys.typescale[role]()),
        };
      }
      // `md.sys.typescale.<role>.<field>` — the hub's typescale namespace with
      // its COLUMN names. The data's fragment spells the fields fontSize /
      // fontWeight / letterSpacing; this branch is the rename between them and
      // publishes `font` as a null default (no family in either snapshot).
      if (layer === "typescale") {
        if (a === undefined) {
          return { kind: "group", keys: [...TYPE_KEYS, "emphasized"] };
        }
        // The hub's emphasized branch: md.sys.typescale.emphasized.<role>.<col>.
        const set = a === "emphasized" ? "emphasized" : "baseline";
        const roleKey = set === "emphasized" ? b : a;
        const fieldKey = set === "emphasized" ? c : b;
        if (roleKey === undefined) return { kind: "group", keys: TYPE_KEYS };
        if (!(TYPE_KEYS as readonly string[]).includes(roleKey)) return undefined;
        if (fieldKey === undefined) return { kind: "group", keys: TYPESCALE_FIELDS };
        // The row is a leaf read through its value; deeper paths are not
        // defaults of their own.
        if (set === "baseline" ? path.length > 3 : path.length > 4) return undefined;
        const row = sys.type[set][roleKey as TypeRole];
        // The spec's typeface chain: each TypeScaleTokens row names a ref
        // slot (data `fontRole`) — androidx maps the Display*, Headline* and
        // TitleLarge rows to `TypefaceTokens.Brand` and every other role to
        // `TypefaceTokens.Plain` (baseline and emphasized agree). An
        // unassigned row therefore reads `md.ref.typeface.<slot>` in this
        // scope, so a brand override never reaches a plain row and vice
        // versa. A direct `sys.typescale.<role>.font` assignment still wins
        // (the namespace's scopeValue answers it before this default).
        if (fieldKey === "font") {
          const slot = row.fontRole;
          if (slot !== "brand" && slot !== "plain") return undefined;
          return { kind: "derive", run: () => baseThemeFor(node).ref.typeface[slot]() };
        }
        if (fieldKey === "size") return { kind: "value", value: row.size };
        if (fieldKey === "lineHeight") return { kind: "value", value: row.lineHeight };
        if (fieldKey === "tracking") return { kind: "value", value: row.tracking };
        if (fieldKey === "weight") return { kind: "value", value: row.weight };
        return undefined;
      }
      // `md.sys.measurement.space*` — the spacing scale's values live in
      // ./tokens/spacing.json (the ONE source); this branch exposes them
      // under the spec's namespace so a scope can override a length.
      if (layer === "measurement") {
        if (a === undefined) return { kind: "group", keys: MEASUREMENT_KEYS };
        if (b !== undefined) return undefined;
        const row = spacing.tokens.find((entry) => entry.name === a);
        return row === undefined ? undefined : { kind: "value", value: row.dp };
      }
      if (layer === "shape" && a === "corner") {
        if (b === undefined) return { kind: "group", keys: CORNER_KEYS };
        if (path.length > 3) return undefined;
        return { kind: "value", value: sys.shape.corner[b as CornerToken] };
      }
      // `md.sys.elevation.level*` — the spec flattens the levels directly
      // under the layer; the data keeps them under `levels`, so this branch is
      // the one rename between the data file and the token path.
      if (layer === "elevation") {
        if (a === undefined) return { kind: "group", keys: ELEVATION_KEYS };
        if (b !== undefined) return undefined; // fields of a level read through its value
        const row = sys.elevation.levels[a as ElevationLevel];
        if (row === undefined) return undefined;
        // The row's baked black is re-tinted with the reading scope's
        // md.sys.color.shadow (a no-op for the default black, exact bytes
        // preserved) — so every consumer of the elevation ROW follows a
        // shadow-color theme override. A direct boxShadow assignment still
        // wins: the resolver merges it over this derived row.
        return {
          kind: "derive",
          run: () => ({
            dp: row.dp,
            boxShadow: elevationShadow(row.boxShadow, baseThemeFor(node).sys.color.shadow()),
          }),
        };
      }
      // `md.sys.state.<state>.stateLayerOpacity` — the hub path; the data
      // groups all four rows under `stateLayerOpacity`.
      if (layer === "state") {
        if (a === undefined) return { kind: "group", keys: STATE_GROUP_KEYS };
        if (a === "focusIndicator") {
          if (b === undefined) return { kind: "group", keys: FOCUS_INDICATOR_KEYS };
          if (path.length > 3) return undefined;
          // The data publishes null (no numeric value in either snapshot); the
          // row is addressable so a theme can set it. Never a fabricated value.
          if (b === "thickness") return { kind: "value", value: sys.state.focusIndicator.thickness };
          if (b === "outerOffset") return { kind: "value", value: sys.state.focusIndicator.outerOffset };
          return undefined;
        }
        if (b !== undefined) return undefined;
        if (!(STATE_KEYS as readonly string[]).includes(a)) return undefined;
        const opacity = sys.state.stateLayerOpacity[a as (typeof STATE_KEYS)[number]];
        return { kind: "value", value: { stateLayerOpacity: opacity } };
      }
      // `md.sys.motion.{spring,easing,duration}`.
      if (layer === "motion") {
        if (a === undefined) return { kind: "group", keys: MOTION_KEYS };
        if (!(MOTION_KEYS as readonly string[]).includes(a)) return undefined;
        if (a === "easing") {
          if (b === undefined) return { kind: "group", keys: EASING_TOKENS };
          if (!(EASING_TOKENS as readonly string[]).includes(b)) return undefined;
          const set = sys.motion.easing[b as EasingToken];
          // The set is a GROUP of three curves (see EasingSet): the LOCAL
          // `base` value channel maps the hub's `<set>` base path, and the two
          // direction rows are the hub's siblings.
          if (c === undefined) return { kind: "group", keys: EASING_CURVE_KEYS };
          if (!(EASING_CURVE_KEYS as readonly string[]).includes(c)) return undefined;
          if (path.length > 4) return undefined;
          return { kind: "value", value: set[c as keyof EasingSet] };
        }
        if (a === "duration") return dataAt(sys.motion, path.slice(1));
        // Canonical spring path: hub `md.sys.motion.spring.<speed>.<kind>`
        // (the expressive/GM3-default scheme), plus the library's `standard`
        // branch for the alternate androidx MotionScheme. The flat data names
        // (`fastSpatial`) are the androidx token spellings, not token paths —
        // this branch is the ONLY rename between data and path.
        const [schemeOrSpeed, speedOrKind, maybeKind] = path.slice(2);
        if (schemeOrSpeed === undefined) {
          return { kind: "group", keys: [...SPRING_SPEEDS, "standard"] };
        }
        if (schemeOrSpeed === "standard") {
          if (speedOrKind === undefined) return { kind: "group", keys: [...SPRING_SPEEDS] };
          if (!(SPRING_SPEEDS as readonly string[]).includes(speedOrKind)) return undefined;
          if (maybeKind === undefined) return { kind: "group", keys: SPRING_KINDS };
          if (path.length > 5) return undefined;
          const row = sys.motion.spring.standard[`${speedOrKind}${cap(maybeKind)}` as SpringToken];
          return row === undefined ? undefined : { kind: "value", value: row };
        }
        if (!(SPRING_SPEEDS as readonly string[]).includes(schemeOrSpeed)) return undefined;
        if (speedOrKind === undefined) return { kind: "group", keys: SPRING_KINDS };
        if (path.length > 4) return undefined;
        if (!(SPRING_KINDS as readonly string[]).includes(speedOrKind)) return undefined;
        const row = sys.motion.spring.expressive[`${schemeOrSpeed}${cap(speedOrKind)}` as SpringToken];
        return row === undefined ? undefined : { kind: "value", value: row };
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
    // scheme answers before a farther explicit tone. Typeface slots are plain
    // assignments (`ref.typeface.plain`).
    scopeValue: (scope, path) => {
      if (path[0] === "palette" && path.length === 2) {
        return refAtScope(scope, path[1] as RefKey);
      }
      if (path[0] === "typeface" && path.length === 2) {
        return pathValue(scope.overrides(), ["ref", ...path]);
      }
      return undefined;
    },
  };
  const sysNs: TokenNamespace = {
    segments: ["sys"],
    scope: node,
    defaults: sysDefaults(node),
    // Same for `sys.color`: the scope's own assignment, else its scheme.
    scopeValue: (scope, path) => {
      if (path[0] === "color" && path.length === 2) return roleAtScope(scope, path[1] as RoleName);
      if (path[0] === "type" && path.length === 2) return typeAtScope(scope, path[1] as TypeRole);
      if (path[0] === "typescale") {
        return pathValue(scope.overrides(), ["sys", ...path]);
      }
      if (path[0] === "shape" && path[1] === "corner" && path.length === 3) {
        return cornerAtScope(scope, path[2] as CornerToken);
      }
      // Everything else (`sys.elevation`, `sys.state`, `sys.motion`) is a
      // plain assignment read: nothing here has a scheme or a bulk form, so
      // the generic override path is the correct scope answer.
      return pathValue(scope.overrides(), ["sys", ...path]);
    },
  };
  function at<T>(ns: TokenNamespace, path: readonly string[]): TokenNode<T> {
    return tokenNodeAt(ns, path) as TokenNode<T>;
  }
  return {
    ref: {
      palette: at(refNs, ["palette"]),
      typeface: at(refNs, ["typeface"]),
    },
    sys: {
      color: at(sysNs, ["color"]),
      type: at(sysNs, ["type"]),
      typescale: at(sysNs, ["typescale"]),
      measurement: at(sysNs, ["measurement"]),
      shape: { corner: at(sysNs, ["shape", "corner"]) },
      elevation: at(sysNs, ["elevation"]),
      state: at(sysNs, ["state"]),
      motion: {
        spring: at(sysNs, ["motion", "spring"]),
        easing: {
          standard: at<EasingSet>(sysNs, ["motion", "easing", "standard"]),
          emphasized: at<EasingSet>(sysNs, ["motion", "easing", "emphasized"]),
        },
        duration: at(sysNs, ["motion", "duration"]),
      },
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
