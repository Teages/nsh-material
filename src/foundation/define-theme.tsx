/**
 * `defineMaterialTheme` — an app's theme, with only the component tokens it
 * registers in its TYPE.
 *
 * ```tsx
 * // a component owns plain defaults (src/components/card/tokens.ts)
 * const md = useCompTokens<CardToken>("card", CARD_DEFAULTS);
 *
 * // the app names the same defaults under comp.card to make them overridable
 * const app = defineMaterialTheme({ comp: { card: CARD_DEFAULTS } });
 *
 * function Toolbar() {
 *   const md = app.useTheme();
 *   md.comp.card.filled.container();   // typed — card is registered
 *   // md.comp.button                    // type error — never registered
 *   return <Button label="Save" />;
 * }
 *
 * <app.Provider
 *   scheme={createColorScheme("#6750a4")}
 *   overrides={{ comp: { card: { filled: { content: "#00ff00" } } } }}
 * >
 *   <Toolbar />
 * </app.Provider>
 * ```
 *
 * The registration KEY is the component-token namespace: `{ comp: { card } }`
 * means `comp.card.*`. It must match the name the component passes to
 * `useCompTokens` (./component-tokens); the defaults object itself is only the
 * value source and carries no identity.
 *
 * `overrides.comp` is CHECKED: only registered components exist, and their
 * keys/values must match the defaults' value types.
 *
 * Registration is a TYPE and OVERRIDE concern, not a rendering one: a component
 * always renders, with the defaults its own `useCompTokens` resolves
 * (./component-tokens). Registering a component in the app's theme is what adds
 * `md.comp.<name>` to the app's API and lets a theme override those tokens.
 *
 * The plain `useMaterialTheme()`/`MaterialThemeProvider` stay the standard
 * entry: `md.ref` + `md.sys`, no component tokens, no type pollution.
 */

import type { AnimatedNode, JSX } from "nsh";

import type { ComponentDefaults, ResolvedDefault, TokenTree } from "./component-tokens";
import { componentTokenTree } from "./component-tokens";
import type { BaseTheme } from "./material-theme";
import { MaterialThemeProvider, useMaterialTheme } from "./material-theme";
import type { MaterialThemeProviderProps } from "./material-theme";
import type { ThemeOverrides } from "./theme-scope";
import { themeScope } from "./theme-scope";

/** The registered components' token nodes (`md.comp.*`). */
export type ComponentTheme<C> = {
  readonly [K in keyof C]: TokenTree<C[K]>;
};

/** A nested PARTIAL of a token value tree — what an override may assign.
 * A native animation node is ONE value: an override replaces it whole (an
 * AnimatedNode's members are nsh's graph, not token fields, so they are never
 * partially overridable). */
export type OverrideTree<T> = T extends readonly unknown[]
  ? T
  : T extends AnimatedNode
    ? T
    : T extends object
      ? { readonly [K in keyof T]?: OverrideTree<T[K]> }
      : T;

/** One override path, nested by its SEGMENTS: a registration key that is itself
 * a nested namespace (`"sheet.side"` — the hub's `md.comp.sheet.side.*`, the
 * shape a family's `useCompTokens` name uses) must be written nested
 * (`{ sheet: { side: … } }`), because the scope resolves overrides by walking
 * the object path (./theme-scope `pathValue`), never by splitting a dotted
 * KEY. Typing it the other way let a well-typed dotted assignment paint
 * nothing. */
type NestedOverride<Name extends string, V> = Name extends `${infer Head}.${infer Rest}`
  ? { readonly [K in Head]?: NestedOverride<Rest, V> }
  : { readonly [K in Name]?: V };

/** The union of the registered names' override trees as ONE object (each
 * component's entry may be absent). */
type UnionToIntersection<U> = (U extends unknown ? (k: U) => void : never) extends (
  k: infer I
) => void
  ? I
  : never;

/** The `comp` half of an app theme's overrides: only REGISTERED components, and
 * only fields their defaults declare (a wrong key or a wrong value type is a
 * compile error, not a silently ignored assignment). */
export type ComponentOverrides<C> = UnionToIntersection<
  {
    readonly [K in keyof C & string]: NestedOverride<K, OverrideTree<ResolvedDefault<C[K]>>>;
  }[keyof C & string]
>;

/** The standard overrides plus the typed `comp` layer. */
export type AppThemeOverrides<C> = Omit<ThemeOverrides, "comp"> & {
  readonly comp?: ComponentOverrides<C>;
};

/** The app theme's provider props (same as the plain provider, with the typed
 * override object). */
export type AppThemeProviderProps<C> = Omit<MaterialThemeProviderProps, "overrides"> & {
  overrides?: AppThemeOverrides<C>;
};

/** A theme WITH component tokens: the standard layers plus `md.comp`. */
export interface AppTheme<C> extends BaseTheme {
  readonly comp: ComponentTheme<C>;
}

export interface MaterialThemeDefinition<C> {
  /** The scope provider. Same props as `MaterialThemeProvider` (scheme, seed,
   * overrides); it also carries the registered component tokens below it, and
   * its `overrides.comp` is checked against those components' defaults. */
  readonly Provider: (props: AppThemeProviderProps<C>) => JSX.Element;
  /** The theme, including the registered `md.comp.*` namespaces. Call it in a
   * component body; read the accessors where they must react. */
  useTheme(): AppTheme<C>;
}

/**
 * Declares which component tokens this app's theme exposes, keyed by the
 * namespace each component uses (`{ comp: { card: CARD_DEFAULTS } }`).
 * Components do not need to be registered to render — registration is what puts
 * them in `useTheme().comp` and makes their paths overridable through the theme.
 *
 * `C` is the component's PUBLIC contract. It can be inferred from a plain
 * defaults object (every existing definition), or stated explicitly —
 * `defineMaterialTheme<{ card: CardTokenContract }>({ comp: { card: CARD_DEFAULTS } })`
 * — so a contract-first component keeps its declared value types (including
 * the surfaces a `null`/narrow default cannot express) through
 * `md.comp.*` and `overrides.comp.*`. The DEFAULTS are still checked against
 * `ComponentDefaults<C>`; no wrapper or registration step is added.
 */
export function defineMaterialTheme<C extends Record<string, object>>(definition: {
  comp: { [K in keyof C]: ComponentDefaults<C[K]> };
}): MaterialThemeDefinition<C> {
  const registered = Object.entries(definition.comp) as [keyof C & string, object][];

  function Provider(props: AppThemeProviderProps<C>): JSX.Element {
    return <MaterialThemeProvider {...(props as MaterialThemeProviderProps)} />;
  }

  function useTheme(): AppTheme<C> {
    const base = useMaterialTheme();
    // Every registered component's tree reads the SAME scope, so the values an
    // app reads here are the values the components resolve for themselves.
    const scope = themeScope();
    const comp = {} as Record<string, unknown>;
    for (const [name, defaults] of registered) {
      comp[name] = componentTokenTree(defaults, scope, name);
    }
    return { ...base, comp: comp as ComponentTheme<C> };
  }

  return { Provider, useTheme };
}
