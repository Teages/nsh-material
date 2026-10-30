/**
 * Dynamic color — real Material color scheme generation and scoping.
 *
 * Implements the official Material Color Utilities algorithm (HCT/CAM16,
 * tonal palettes, `DynamicScheme` + `MaterialDynamicColors`) for all 34
 * color roles the library's token stack uses. Sources: Google's
 * material-foundation/material-color-utilities at commit
 * bd811e4ca2ab94c4ce3cadc89c19b1820b9704b3 (Apache-2.0), vendored under
 * ./color/ (see ./color/LICENSE and each file's PROVENANCE header).
 *
 * Three pieces:
 * - `createColorScheme(source, options)` — a light + dark role map for one
 *   source color (tonalSpot is the Material default; content/expressive/
 *   fidelity/vibrant/neutral/monochrome/rainbow/fruitSalad select the
 *   official variants; `contrast` is the official -1..1 level).
 * - `sourceColorFromPixels(pixels, options)` — content-based extraction:
 *   Celebi (Wu + WSMeans) quantization, then the official Score ranking.
 * - `ColorSchemeScope` — an nsh context provider. `role()` in ./theme
 *   reads the NEAREST scope for every role, so a subtree's components
 *   re-render with the provided scheme. Outside a scope (and whenever the
 *   scope provides `null`) `role()` returns the exact legacy token value.
 *
 * DEFERRED: system wallpaper ingestion. nsh exposes no wallpaper /
 * platform dynamic-color API (grep of `.nsh/types/nsh/*` and
 * `source-code/crates/nsh-js/src` finds no such symbol), so the
 * user-generated demo takes its source from a person's color choice.
 *
 * The vendored algorithm is deterministic and integer/HCT based — no HSL
 * approximation anywhere.
 */

import { effect, signal } from "nsh";
import type { JSX } from "nsh";

import {
  Hct,
  MaterialDynamicColors,
  QuantizerCelebi,
  Score,
  SchemeContent,
  SchemeExpressive,
  SchemeFidelity,
  SchemeFruitSalad,
  SchemeMonochrome,
  SchemeNeutral,
  SchemeRainbow,
  SchemeTonalSpot,
  SchemeVibrant,
  argbFromHex,
  argbFromRgb,
  hexFromArgb,
} from "./color";
import type { DynamicColor, DynamicScheme } from "./color";
import { schemeContext } from "./color/scheme-context";
import { ROLE_NAMES, type RoleName } from "./theme";

/** The official Material variants exposed by this API. */
export type ColorSchemeVariant =
  | "tonalSpot"
  | "content"
  | "expressive"
  | "fidelity"
  | "vibrant"
  | "neutral"
  | "monochrome"
  | "rainbow"
  | "fruitSalad";

/** Options accepted by [[createColorScheme]]. */
export interface ColorSchemeOptions {
  /** The Material variant (default `"tonalSpot"`, the Material You default). */
  variant?: ColorSchemeVariant;
  /** Official contrast level, -1 (minimum) .. 1 (maximum); default 0. */
  contrast?: number;
}

/** All 34 system roles, for both appearances, as `#rrggbb`. */
export interface ColorScheme {
  /** The normalized source color (`#rrggbb`). */
  readonly source: string;
  readonly variant: ColorSchemeVariant;
  readonly contrast: number;
  readonly light: Readonly<Record<RoleName, string>>;
  readonly dark: Readonly<Record<RoleName, string>>;
}

/** The constructor surface shared by every official Scheme* variant. */
type SchemeCtor = new (source: Hct, isDark: boolean, contrast: number) => DynamicScheme;

const VARIANTS: Record<ColorSchemeVariant, SchemeCtor> = {
  tonalSpot: SchemeTonalSpot,
  content: SchemeContent,
  expressive: SchemeExpressive,
  fidelity: SchemeFidelity,
  vibrant: SchemeVibrant,
  neutral: SchemeNeutral,
  monochrome: SchemeMonochrome,
  rainbow: SchemeRainbow,
  fruitSalad: SchemeFruitSalad,
};

/** A role name is also the MaterialDynamicColors method name (verified by
 * the exhaustive `ROLE_NAMES` list from ./theme). */
type RoleColors = Record<RoleName, () => DynamicColor>;

const ROLE_COLORS = new MaterialDynamicColors() as unknown as RoleColors;

/** Resolves every role of one DynamicScheme to `#rrggbb`. */
function rolesOf(dynamic: DynamicScheme): Readonly<Record<RoleName, string>> {
  const out = {} as Record<RoleName, string>;
  for (const name of ROLE_NAMES) {
    out[name] = hexFromArgb(ROLE_COLORS[name]().getArgb(dynamic));
  }
  return out;
}

/**
 * Builds a light + dark [[ColorScheme]] from a source color.
 * `source` accepts the same forms as `argbFromHex` (`#rgb`, `#rrggbb`,
 * `#aarrggbb`). Throws on an unsupported string, like the upstream helper.
 */
export function createColorScheme(
  source: string,
  options: ColorSchemeOptions = {},
): ColorScheme {
  const variant = options.variant ?? "tonalSpot";
  const Ctor = VARIANTS[variant];
  if (!Ctor) throw new Error(`unknown color scheme variant: ${variant}`);
  const rawContrast = options.contrast ?? 0;
  const contrast = Math.max(-1, Math.min(1, rawContrast));
  const argb = argbFromHex(source);
  const hct = Hct.fromInt(argb);
  return {
    source: hexFromArgb(argb),
    variant,
    contrast,
    light: rolesOf(new Ctor(hct, false, contrast)),
    dark: rolesOf(new Ctor(hct, true, contrast)),
  };
}

/** One role of a scheme for the requested appearance. */
export function schemeRole(scheme: ColorScheme, name: RoleName, dark: boolean): string {
  return scheme[dark ? "dark" : "light"][name];
}

/** Options accepted by [[sourceColorFromPixels]]. */
export interface SourceColorOptions {
  /** Celebi's color-count cap (default 128, as upstream image_utils). */
  maxColors?: number;
  /** Score's desired color count (default 4, upstream default). */
  desired?: number;
  /** Score's chroma/usage filter (default true, upstream default). */
  filter?: boolean;
}

/**
 * Extracts the dominant source color from raw pixels — the official
 * content-based path (Celebi quantize → Score rank).
 *
 * `pixels` is a flat, tightly packed buffer. A length divisible by 4 is
 * read as RGBA (a pixel whose alpha is < 255 is skipped, exactly like
 * upstream `sourceColorFromImageBytes`); otherwise a length divisible by
 * 3 is read as opaque RGB. Returns `undefined` for an empty/all-
 * transparent buffer.
 */
export function sourceColorFromPixels(
  pixels: ArrayLike<number>,
  options: SourceColorOptions = {},
): string | undefined {
  const count = pixels.length;
  const arGB: number[] = [];
  if (count % 4 === 0) {
    for (let i = 0; i < count; i += 4) {
      if (pixels[i + 3] < 255) continue;
      arGB.push(argbFromRgb(pixels[i], pixels[i + 1], pixels[i + 2]));
    }
  } else if (count % 3 === 0) {
    for (let i = 0; i < count; i += 3) {
      arGB.push(argbFromRgb(pixels[i], pixels[i + 1], pixels[i + 2]));
    }
  } else {
    throw new Error(
      `sourceColorFromPixels: buffer length ${count} is neither RGBA (4n) nor RGB (3n)`,
    );
  }
  if (arGB.length === 0) return undefined;
  const quantized = QuantizerCelebi.quantize(arGB, options.maxColors ?? 128);
  const ranked = Score.score(quantized, {
    desired: options.desired ?? 4,
    filter: options.filter ?? true,
  });
  return ranked.length > 0 ? hexFromArgb(ranked[0]) : undefined;
}

/**
 * Provides a [[ColorScheme]] to everything under it. `role()` (./theme)
 * consults the nearest scope, so nested scopes are independent and
 * removing a scope restores the enclosing scheme or the static tokens.
 * Passing `null` deliberately restores the baseline tokens below it.
 *
 * The scheme is mirrored into a signal inside the scope: changing the
 * `scheme` prop re-renders every consumer (component bodies run once, so
 * a plain captured value would freeze).
 */
export function ColorSchemeScope(props: {
  scheme: ColorScheme | null;
  children?: JSX.Element;
}) {
  const current = signal<ColorScheme | null>(props.scheme);
  effect(() => current.set(props.scheme));
  return <schemeContext.Provider value={current}>{props.children}</schemeContext.Provider>;
}
