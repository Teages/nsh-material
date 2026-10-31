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
 * - `createColorScheme(source, options)` — a light + dark role map PLUS the
 *   full reference ladders (`ref`, md.ref.palette.*) for one source color
 *   (tonalSpot is the Material default; content/expressive/fidelity/
 *   vibrant/neutral/monochrome/rainbow/fruitSalad select the official
 *   variants; `contrast` is the official -1..1 level). Memoized by
 *   `argb|variant|contrast`: the HCT work is done once per distinct scheme
 *   and the identity is stable, so a provider rebuilt from a seed in a
 *   component body costs nothing and never re-notifies its consumers.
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
} from "../color";
import type { DynamicColor, DynamicScheme } from "../color";
import { refLadder } from "../color/ref";
import type { RefKey } from "../color/ref";
import { NO_OVERRIDES, themeScope } from "./theme-scope";
import type { ThemeScopeNode } from "./theme-scope";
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

export { REF_TONES } from "../color/ref";
export type { RefKey, RefPalette, RefTone } from "../color/ref";

/** All 34 system roles, for both appearances, as `#rrggbb`. */
export interface ColorScheme {
  /** The normalized source color (`#rrggbb`). */
  readonly source: string;
  readonly variant: ColorSchemeVariant;
  readonly contrast: number;
  readonly light: Readonly<Record<RoleName, string>>;
  readonly dark: Readonly<Record<RoleName, string>>;
  /**
   * The FULL tonal ladders the roles were resolved from — md.ref.palette.*,
   * flat-keyed like the tokens (`ref.primary40`). Built eagerly with the
   * roles (one HCT pass, see [[createColorScheme]]'s memo), because the
   * algorithm is the expensive part and reading a reference tone must stay
   * a pure lookup.
   *
   * The palettes are shared by both appearances (the official scheme keeps
   * one palette set and picks tones per appearance).
   */
  readonly ref: Readonly<Record<RefKey, string>>;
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

/** The scheme's own palette for each reference-palette name. */
function palettesOf(dynamic: DynamicScheme): Parameters<typeof refLadder>[0] {
  return {
    primary: dynamic.primaryPalette,
    secondary: dynamic.secondaryPalette,
    tertiary: dynamic.tertiaryPalette,
    neutral: dynamic.neutralPalette,
    neutralVariant: dynamic.neutralVariantPalette,
    error: dynamic.errorPalette,
  };
}

/** Every published reference tone of one DynamicScheme, flat-keyed. */
function refOf(dynamic: DynamicScheme): Readonly<Record<RefKey, string>> {
  return refLadder(palettesOf(dynamic));
}

/**
 * Schemes already built, keyed by `argb|variant|contrast`. The algorithm
 * (HCT/CAM16 per role + the full reference ladders) is the expensive part
 * of this module, and a provider that builds its scheme from a seed in a
 * component body would otherwise pay for it on every body run. Memoizing
 * here also makes the identity stable, which is what keeps a scope's
 * signal from re-notifying consumers with an equal scheme.
 */
const SCHEME_CACHE = new Map<string, ColorScheme>();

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
  const key = `${argb}|${variant}|${contrast}`;
  const cached = SCHEME_CACHE.get(key);
  if (cached !== undefined) return cached;
  const hct = Hct.fromInt(argb);
  const lightScheme = new Ctor(hct, false, contrast);
  const out: ColorScheme = {
    source: hexFromArgb(argb),
    variant,
    contrast,
    light: rolesOf(lightScheme),
    dark: rolesOf(new Ctor(hct, true, contrast)),
    ref: refOf(lightScheme),
  };
  SCHEME_CACHE.set(key, out);
  return out;
}

/** One role of a scheme for the requested appearance. */
export function schemeRole(scheme: ColorScheme, name: RoleName, dark: boolean): string {
  return scheme[dark ? "dark" : "light"][name];
}

/** Options accepted by [[sourceColorFromPixels]]. */
export interface SourceColorOptions {
  /**
   * The buffer's channel layout — the CALLER declares it; it is never
   * inferred from the length (12 bytes are both 3 RGBA pixels and 4 RGB
   * pixels). `"rgba"` (default): 4 channels per pixel, length divisible by
   * 4, pixels with alpha < 255 skipped. `"rgb"`: 3 channels per pixel,
   * length divisible by 3, every pixel opaque.
   */
  format?: "rgba" | "rgb";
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
 * `pixels` is a flat, tightly packed buffer whose layout the caller MUST
 * declare through `options.format` (default `"rgba"`):
 * - `"rgba"`: 4 channels per pixel; `length % 4 === 0`; a pixel whose
 *   alpha is < 255 is skipped, exactly like upstream
 *   `sourceColorFromImageBytes`.
 * - `"rgb"`: 3 channels per pixel; `length % 3 === 0`; every pixel is
 *   opaque.
 * A length that does not match the declared format throws a format-specific
 * Error. There is deliberately NO length-based detection: four opaque blue
 * RGB pixels `[0,0,255, 0,0,255, 0,0,255, 0,0,255]` are 12 bytes, which
 * the old heuristic misread as RGBA and resolved to red. Returns
 * `undefined` for an empty buffer or one whose every RGBA pixel is
 * transparent.
 */
export function sourceColorFromPixels(
  pixels: ArrayLike<number>,
  options: SourceColorOptions = {},
): string | undefined {
  const count = pixels.length;
  const format = options.format ?? "rgba";
  const channels = format === "rgba" ? 4 : 3;
  if (count % channels !== 0) {
    throw new Error(
      format === "rgba"
        ? `sourceColorFromPixels: RGBA buffer length ${count} must be divisible by 4`
        : `sourceColorFromPixels: RGB buffer length ${count} must be divisible by 3`,
    );
  }
  const arGB: number[] = [];
  if (format === "rgba") {
    for (let i = 0; i < count; i += 4) {
      if (pixels[i + 3] < 255) continue;
      arGB.push(argbFromRgb(pixels[i], pixels[i + 1], pixels[i + 2]));
    }
  } else {
    for (let i = 0; i < count; i += 3) {
      arGB.push(argbFromRgb(pixels[i], pixels[i + 1], pixels[i + 2]));
    }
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
 * Provides a [[ColorScheme]] to everything under it: the low-level scope, the
 * bulk `sys.color` assignment of the theme chain (./theme-scope). `role()`
 * (./theme) and `useMaterialTheme()` read the nearest scope, so nested scopes
 * are independent and removing a scope restores the enclosing scheme or the
 * static tokens. Passing `null` deliberately restores the baseline tokens.
 *
 * `MaterialThemeProvider` is the general form (`ref` + `sys` + `comp`
 * assignments as well); this stays the minimal primitive.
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
  const reset = signal(props.scheme === null);
  const parent = themeScope();
  const node: ThemeScopeNode = {
    scheme: current,
    overrides: NO_OVERRIDES,
    // The established contract: `scheme={null}` RESETS the subtree to the
    // static tokens instead of inheriting the enclosing scheme. Mirrored into
    // a signal (see material-theme): never read props after the render.
    reset,
    parent,
  };
  effect(() => {
    current.set(props.scheme);
    reset.set(props.scheme === null);
  });
  return <themeScope.Provider value={node}>{props.children}</themeScope.Provider>;
}
