/**
 * Internal barrel for the vendored Material color utilities.
 *
 * PROVENANCE: material-foundation/material-color-utilities `typescript/`,
 * commit bd811e4ca2ab94c4ce3cadc89c19b1820b9704b3 (2026-10-19),
 * Apache-2.0 (see ./LICENSE). Only the non-test modules needed by the
 * public `../color-scheme` API are vendored; `index.ts` is ours (the
 * upstream one also re-exports image/theme helpers that depend on DOM
 * and are replaced by `sourceColorFromPixels`).
 */

export type { DynamicColor } from './dynamiccolor/dynamic_color'
export { DynamicScheme } from './dynamiccolor/dynamic_scheme'
export type { Platform } from './dynamiccolor/dynamic_scheme'
export { MaterialDynamicColors } from './dynamiccolor/material_dynamic_colors'
export { Variant } from './dynamiccolor/variant'
export { Cam16 } from './hct/cam16'
export { Hct } from './hct/hct'
export { ViewingConditions } from './hct/viewing_conditions'
export { TonalPalette } from './palettes/tonal_palette'
export { QuantizerCelebi } from './quantize/quantizer_celebi'
export { SchemeContent } from './scheme/scheme_content'
export { SchemeExpressive } from './scheme/scheme_expressive'
export { SchemeFidelity } from './scheme/scheme_fidelity'
export { SchemeFruitSalad } from './scheme/scheme_fruit_salad'
export { SchemeMonochrome } from './scheme/scheme_monochrome'
export { SchemeNeutral } from './scheme/scheme_neutral'
export { SchemeRainbow } from './scheme/scheme_rainbow'
export { SchemeTonalSpot } from './scheme/scheme_tonal_spot'
export { SchemeVibrant } from './scheme/scheme_vibrant'
export { Score } from './score/score'
export { alphaFromArgb, argbFromRgb, blueFromArgb, greenFromArgb, redFromArgb } from './utils/color_utils'
export { argbFromHex, hexFromArgb } from './utils/string_utils'
