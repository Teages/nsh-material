/**
 * PROVENANCE: vendored from material-foundation/material-color-utilities
 * (typescript/scheme/scheme_content.ts) at commit bd811e4ca2ab94c4ce3cadc89c19b1820b9704b3
 * (2026-10-19). Apache-2.0; see ./LICENSE. Local change: import
 * specifiers drop the `.js` suffix so the nsh bundler resolves them.
 */
/**
 * @license
 * Copyright 2023 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *      http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import type { SpecVersion } from '../dynamiccolor/color_spec'
import type { Platform } from '../dynamiccolor/dynamic_scheme'
import type { Hct } from '../hct/hct'
import { DynamicScheme } from '../dynamiccolor/dynamic_scheme'
import { Variant } from '../dynamiccolor/variant'
import { TonalPalette } from '../palettes/tonal_palette'

/**
 * A scheme that places the source color in `Scheme.primaryContainer`.
 *
 * Primary Container is the source color, adjusted for color relativity.
 * It maintains constant appearance in light mode and dark mode.
 * This adds ~5 tone in light mode, and subtracts ~5 tone in dark mode.
 * Tertiary Container is the complement to the source color, using
 * `TemperatureCache`. It also maintains constant appearance.
 */
export class SchemeContent extends DynamicScheme {
  constructor(
    sourceColorHct: Hct, isDark: boolean, contrastLevel: number,
    specVersion?: SpecVersion, platform?: Platform)
  constructor(
    sourceColorHcts: Hct[], isDark: boolean, contrastLevel: number,
    specVersion?: SpecVersion, platform?: Platform)
  constructor(
    sourceColorOrList: Hct | Hct[],
    isDark: boolean,
    contrastLevel: number,
    specVersion: SpecVersion = DynamicScheme.DEFAULT_SPEC_VERSION,
    platform: Platform = DynamicScheme.DEFAULT_PLATFORM,
  ) {
    const sourceColorHcts = Array.isArray(sourceColorOrList)
      ? sourceColorOrList
      : [sourceColorOrList]
    super({
      sourceColorHcts,
      variant: Variant.CONTENT,
      contrastLevel,
      isDark,
      platform,
      specVersion,
      tertiaryPalette: sourceColorHcts.length > 1 && platform === 'watch'
        && sourceColorHcts[0].toInt() !== sourceColorHcts[1].toInt()
        ? TonalPalette.fromHueAndChroma(
            sourceColorHcts[1].hue,
            sourceColorHcts[1].chroma,
          )
        : undefined,
    })
  }
}
