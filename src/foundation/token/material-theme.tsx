/**
 * MaterialTheme — the token-system facade (`md.*`) over the MD3 stack.
 *
 * Three namespaces, all addressed by their FINAL token path:
 * - `md.ref.palette.primary40()` — the reference layer (tonal ladders);
 * - `md.sys.color.primary()` / `md.sys.typescale.bodyLarge()` /
 *   `md.sys.shape.corner.large()` — the system layer;
 * - `md.comp.*` — the component layer (./component-tokens).
 *
 * Every token is a NODE (./token-node): property access extends the path and
 * says nothing about values, and CALLING the node reads it. So a token can be
 * stored, passed as a prop, composed into a `computed()`, and read WHERE it
 * reacts: nsh re-evaluates JSX expressions, not component bodies, so a value
 * read in a body freezes at mount. Dropping a node straight into a style is a
 * type error, which keeps the mistake from staying silent.
 *
 * ## A theme is provided, never assumed
 *
 * `MaterialThemeProvider` takes COMPLETE layers — `reference` (md.ref) and
 * `system` (md.sys) — plus optional component-token overrides, and only hands
 * them down: it merges nothing with the provider above it. `useMaterialTheme()`
 * outside every provider throws. The library ships the baseline layers
 * (./theme/baseline: `materialRef`, `lightSys`, `darkSys`) and the merge tools
 * (./theme/extend); the app picks the system layer for its appearance
 * (light/dark, contrast) itself. A subtree that changes part of the theme
 * reads the layers above it (`useMaterialThemeSource()`), extends them, and
 * provides the result.
 *
 * Both layers are DEFINITIONS (./token-definition): a leaf may be a literal, a
 * reference or a `derive(...)`, evaluated against the theme being read, so the
 * baseline typescale `font` column follows `md.ref.typeface.*`, and an
 * elevation row's shadow follows `md.sys.color.shadow`.
 *
 * The props are mirrored through `computed` accessors (a provider's `value` is
 * read once by nsh), so a changed `system` re-resolves every token read in a
 * JSX expression below it without writing signals inside an effect.
 */

import type { Accessor, JSX } from 'nsh'
import type {
  CornerToken,
  DurationToken,
  EasingSet,
  EasingToken,
  ElevationLevel,
  RefKey,
  RoleName,
  SpacingToken,
  SpringSpec,
  TypeRole,
} from './keys'
import type { TokenDefinition } from './token-definition'
import type { TokenNamespace, TokenNode } from './token-node'
import { computed, context } from 'nsh'
import { definitionDefaults } from './token-definition'
import { tokenNodeAt } from './token-node'

/**
 * A token node (see ./token-node): property access extends the path, calling
 * reads the value. `md.sys.color.primary()` is a value, `md.sys.color.primary`
 * is the live reference.
 */
export type { TokenMeta, TokenNode } from './token-node'
export { TOKEN_META, tokenPath } from './token-node'

/** One `md.sys.typescale.<role>` row: the hub's five typescale columns plus the optional variation-settings channel. */
export interface TypescaleRow {
  /**
   * The family resolved through this row's ref slot (`md.ref.typeface.
   * <fontRole>` in the baseline); `null` = no published family (host default
   * face), still addressable so a theme can set one.
   */
  readonly font: string | null
  readonly size: number
  readonly lineHeight: number
  readonly tracking: number
  readonly weight: number
  /**
   * CSS-style variable-font axis settings (e.g. `"'GRAD' 0, 'opsz' 24, 'ROND' 100"`),
   * forwarded to `TextStyle['fontVariationSettings']` when non-null; `null` = omitted.
   */
  readonly fontVariationSettings: string | null
}

/**
 * One `md.sys.elevation.level*` row: the token's value in dp plus the nsh
 * style channel (`boxShadow`) that draws it.
 */
export interface ElevationRow {
  readonly dp: number
  readonly boxShadow: string | null
}

/**
 * One easing set node: the LOCAL base value channel plus the hub's
 * decelerate/accelerate rows. The set is a GROUP so each curve is an
 * independently typed/overridable leaf; `base` maps the hub's base path (an
 * nsh adaptation, see [[EasingSet]] in ./keys).
 */
export type EasingCurveNode = TokenNode<EasingSet>

/** The androidx motion-scheme axis (`expressive` is the M3 default). */
export type MotionSchemeName = 'expressive' | 'standard'

/** One canonical spring row: the spatial and effects springs of one speed. */
export interface SpringRow {
  readonly spatial: SpringSpec
  readonly effects: SpringSpec
}

/** The reference layer's values (`md.ref.*`). */
export interface RefTokens {
  /** `md.ref.palette.*` — the reference tones (`primary40`). */
  readonly palette: Readonly<Record<RefKey, string>>
  /**
   * `md.ref.typeface.{brand,plain}` — the reference font-family slots.
   * `null` = the host's default face.
   */
  readonly typeface: { readonly brand: string | null, readonly plain: string | null }
}

/** The system layer's values (`md.sys.*`). */
export interface SysTokens {
  /** `md.sys.color.*` — the 35 system color roles of ONE appearance. */
  readonly color: Readonly<Record<RoleName, string>>
  /**
   * `md.sys.typescale.*` — the hub's typescale rows with its five COLUMN
   * names (`font`, `size`, `lineHeight`, `tracking`, `weight`) plus the
   * optional `fontVariationSettings` channel; the emphasized set is the hub's
   * `md.sys.typescale.emphasized.<role>` branch.
   * `typeStyleFrom(md, role)` is the nsh-native TextStyle aggregate.
   */
  readonly typescale: Readonly<Record<TypeRole, TypescaleRow>> & {
    readonly emphasized: Readonly<Record<TypeRole, TypescaleRow>>
  }
  /**
   * `md.sys.measurement.space*` — the official spacing scale
   * (`space100` = 8pt … `space900` = 72pt, 18 rows).
   */
  readonly measurement: Readonly<Record<SpacingToken, number>>
  /**
   * `md.sys.shape.corner.*` — fixed corner radii in pt, plus the two
   * non-numeric corners a theme can still replace: `none` (0dp, among the
   * nine) and `full` (`null` = container-relative, half the container's
   * smaller side; a number pins it). `cornerRadiusFrom(md, corner, side)` is
   * the reader that resolves `full`.
   */
  readonly shape: {
    readonly corner: Readonly<Record<CornerToken, number>> & { readonly full: number | null }
  }
  /** `md.sys.elevation.level0..5` — dp plus the nsh `boxShadow` channel. */
  readonly elevation: Readonly<Record<ElevationLevel, ElevationRow>>
  /**
   * `md.sys.state.<state>.stateLayerOpacity`, the shared
   * `md.sys.state.disabled.opacity` (every disabled layer composes at it) and
   * the hub's focus-indicator rows (`null` = the theme draws no ring).
   */
  readonly state: {
    readonly hover: { readonly stateLayerOpacity: number }
    readonly focus: { readonly stateLayerOpacity: number }
    readonly pressed: { readonly stateLayerOpacity: number }
    readonly dragged: { readonly stateLayerOpacity: number }
    readonly disabled: { readonly opacity: number }
    readonly focusIndicator: {
      readonly thickness: number | null
      readonly outerOffset: number | null
      readonly innerOffset: number | null
    }
  }
  /**
   * `md.sys.motion.*` — springs at the hub's canonical
   * `spring.<speed>.<kind>` (the expressive scheme) plus the library's
   * `spring.standard.<speed>.<kind>` branch; easing sets (`base` is the local
   * channel of the hub's `<set>` base curve); durations by token name.
   */
  readonly motion: {
    readonly spring: {
      readonly fast: SpringRow
      readonly default: SpringRow
      readonly slow: SpringRow
      readonly standard: {
        readonly fast: SpringRow
        readonly default: SpringRow
        readonly slow: SpringRow
      }
    }
    readonly easing: Readonly<Record<EasingToken, EasingSet>>
    readonly duration: Readonly<Record<DurationToken, number>>
  }
}

/** A complete reference layer, as a provider takes it. */
export type RefDefinition = TokenDefinition<RefTokens>

/** A complete system layer, as a provider takes it. */
export type SysDefinition = TokenDefinition<SysTokens>

/**
 * Component-token overrides, nested by the component's token name
 * (`{ card: { filled: { container: '#fff' } } }`, `{ sheet: { bottom: … } }`).
 * A component reads its own defaults where nothing here covers a leaf.
 */
export interface ComponentOverrideTree {
  readonly [name: string]: unknown
}

/**
 * The layers every consumer has: `md.ref` and `md.sys`. A component default
 * may read ONLY these (see ./component-tokens) — that is what keeps the
 * component-token graph acyclic.
 */
export interface BaseTheme {
  readonly ref: TokenNode<RefTokens>
  readonly sys: TokenNode<SysTokens>
}

/**
 * The standard theme (`md.ref` + `md.sys`). Component tokens live on the
 * app's own theme created by `defineMaterialTheme`.
 */
export type MaterialTheme = BaseTheme

/** The layers one provider hands down (each read reactively). */
export interface ThemeSource {
  readonly reference: Accessor<RefDefinition>
  readonly system: Accessor<SysDefinition>
  readonly components: Accessor<ComponentOverrideTree | null>
}

/** What a theme is built from. */
export interface ThemeLayers {
  reference: RefDefinition
  system: SysDefinition
  components?: ComponentOverrideTree | null
}

/** The nearest provider's layers (null outside every provider). */
const themeSourceContext = context<ThemeSource | null>(null)

/**
 * A theme source over FIXED layers, for code that reads tokens outside the
 * component tree (tests, data built at module level). Components take theirs
 * from the nearest `MaterialThemeProvider`.
 */
export function createThemeSource(layers: ThemeLayers): ThemeSource {
  const components = layers.components ?? null
  return {
    reference: () => layers.reference,
    system: () => layers.system,
    components: () => components,
  }
}

function nodeOf<T>(ns: TokenNamespace): TokenNode<T> {
  return tokenNodeAt(ns) as TokenNode<T>
}

/**
 * One facade per source, cached. Safe to share across components because every
 * leaf is a plain closure over the source (no `computed()`), so nothing is
 * owned by whichever component read it first — nsh disposes a component's
 * computations with that component, which would break a shared tree.
 */
const FACADES = new WeakMap<ThemeSource, BaseTheme>()

/** The `md.ref` + `md.sys` nodes of one theme source. */
export function themeOf(source: ThemeSource): BaseTheme {
  const cached = FACADES.get(source)
  if (cached !== undefined)
    return cached
  const md = (): BaseTheme => themeOf(source)
  const theme: BaseTheme = {
    ref: nodeOf<RefTokens>({
      segments: ['ref'],
      defaults: definitionDefaults(source.reference, md, () => md().ref),
    }),
    sys: nodeOf<SysTokens>({
      segments: ['sys'],
      defaults: definitionDefaults(source.system, md, () => md().sys),
    }),
  }
  FACADES.set(source, theme)
  return theme
}

/**
 * The nearest provider's layers. Call it in a component body (a context lookup
 * is read once, at lookup). Throws outside every `MaterialThemeProvider`.
 */
export function useMaterialThemeSource(): ThemeSource {
  const source = themeSourceContext()
  if (source === null) {
    throw new Error(
      'No Material theme: render this component under <MaterialThemeProvider reference={…} system={…}> '
      + '(the library ships materialRef, lightSys and darkSys)',
    )
  }
  return source
}

/**
 * The nearest theme's tokens. Call it in a component body; read the nodes in
 * the JSX expression or `computed()` where the value must follow a theme
 * change. Throws outside every `MaterialThemeProvider`.
 */
export function useMaterialTheme(): BaseTheme {
  return themeOf(useMaterialThemeSource())
}

export interface MaterialThemeProviderProps {
  /** The complete reference layer (`md.ref`), e.g. `materialRef`. */
  reference: RefDefinition
  /** The complete system layer (`md.sys`), e.g. `lightSys` / `darkSys`. */
  system: SysDefinition
  /**
   * Component-token overrides (`md.comp.*`), nested by component token name.
   * Components keep their own defaults wherever this says nothing.
   */
  components?: ComponentOverrideTree | null
  children?: JSX.Element
}

/**
 * Provides a complete Material theme to everything below. It does not merge
 * with the provider above it: to change part of an enclosing theme, read
 * `useMaterialThemeSource()`, extend its layers (`extendSys`, `extendRef`,
 * `extendComponents`) and pass the result.
 */
export function MaterialThemeProvider(props: MaterialThemeProviderProps): JSX.Element {
  // Computed accessors (not the body) read the props, so a changed layer
  // reaches every consumer instead of freezing at mount while memoizing
  // expression props such as `extendComponents(...)`.
  const reference = computed(() => props.reference)
  const system = computed(() => props.system)
  const components = computed<ComponentOverrideTree | null>(() => props.components ?? null)
  const source: ThemeSource = { reference, system, components }
  return <themeSourceContext.Provider value={source}>{props.children}</themeSourceContext.Provider>
}
