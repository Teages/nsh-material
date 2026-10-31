/**
 * `defineMaterialTheme` — an app's theme, with only the component tokens it
 * registers in its TYPE.
 *
 * ```tsx
 * const app = defineMaterialTheme({ comp: { button: BUTTON_TOKENS } });
 *
 * function Toolbar() {
 *   const md = app.useTheme();
 *   md.comp.button.filled.container();   // typed — button is registered
 *   // md.comp.card                        // type error — never registered
 *   return <Button label="Save" />;
 * }
 *
 * <app.Provider
 *   scheme={createColorScheme("#6750a4")}
 *   overrides={{ comp: { button: { filled: { content: "#00ff00" } } } }}
 * >
 *   <Toolbar />
 * </app.Provider>
 * ```
 *
 * `overrides.comp` is CHECKED: only registered components exist, and their
 * keys/values must match the component's token contract (./component-tokens).
 *
 * Registration is a TYPE and OVERRIDE concern, not a rendering one: a component
 * always renders, with the defaults its own `useCompTokens` resolves
 * (./component-tokens). Registering a component in the app's theme is what adds
 * `md.comp.<name>` to the app's API and lets a theme override those tokens.
 *
 * The plain `useMaterialTheme()`/`MaterialThemeProvider` stay the standard
 * entry: `md.ref` + `md.sys`, no component tokens, no type pollution.
 */

import type { JSX } from "nsh";

import type { ComponentTokens, ResolvedDefault, TokenTree } from "./component-tokens";
import { componentTokenTree } from "./component-tokens";
import type { BaseTheme } from "./material-theme";
import { MaterialThemeProvider, useMaterialTheme } from "./material-theme";
import type { MaterialThemeProviderProps } from "./material-theme";
import type { ThemeOverrides } from "./theme-scope";
import { themeScope } from "./theme-scope";

/** The registered components' token nodes (`md.comp.*`). */
export type ComponentTheme<C> = {
  readonly [K in keyof C]: C[K] extends ComponentTokens<infer D> ? TokenTree<D> : never;
};

/** A nested PARTIAL of a token value tree — what an override may assign. */
export type OverrideTree<T> = T extends readonly unknown[]
  ? T
  : T extends object
    ? { readonly [K in keyof T]?: OverrideTree<T[K]> }
    : T;

/** The `comp` half of an app theme's overrides: only REGISTERED components, and
 * only fields their contract declares (a wrong key or a wrong value type is a
 * compile error, not a silently ignored assignment). */
export type ComponentOverrides<C> = {
  readonly [K in keyof C]?: C[K] extends ComponentTokens<infer D>
    ? OverrideTree<ResolvedDefault<D>>
    : never;
};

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
   * its `overrides.comp` is checked against those components' contracts. */
  readonly Provider: (props: AppThemeProviderProps<C>) => JSX.Element;
  /** The theme, including the registered `md.comp.*` namespaces. Call it in a
   * component body; read the accessors where they must react. */
  useTheme(): AppTheme<C>;
}

/**
 * Declares which component tokens this app's theme exposes. Components do not
 * need to be registered to render — registration is what puts them in
 * `useTheme().comp` and makes their paths overridable through the theme.
 */
export function defineMaterialTheme<C extends Record<string, ComponentTokens<any>>>(
  definition: { comp: C },
): MaterialThemeDefinition<C> {
  const registered = Object.entries(definition.comp) as [
    keyof C & string,
    ComponentTokens<unknown>,
  ][];

  function Provider(props: AppThemeProviderProps<C>): JSX.Element {
    return <MaterialThemeProvider {...(props as MaterialThemeProviderProps)} />;
  }

  function useTheme(): AppTheme<C> {
    const base = useMaterialTheme();
    // Every registered component's tree reads the SAME scope, so the values an
    // app reads here are the values the components resolve for themselves.
    const scope = themeScope();
    const comp = {} as Record<string, unknown>;
    for (const [name, tokens] of registered) {
      comp[name] = componentTokenTree(tokens, scope);
    }
    return { ...base, comp: comp as ComponentTheme<C> };
  }

  return { Provider, useTheme };
}
