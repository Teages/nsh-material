/**
 * PROVENANCE: vendored from material-foundation/material-color-utilities
 * (typescript/scheme/scheme_tonal_spot.ts) at commit bd811e4ca2ab94c4ce3cadc89c19b1820b9704b3
 * (2026-10-19). Apache-2.0; see ./LICENSE. Local change: import
 * specifiers drop the `.js` suffix so the nsh bundler resolves them.
 */
/**
 * @license
 * Copyright 2022 Google LLC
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

/**
 * A Dynamic Color theme with low to medium colorfulness and a Tertiary
 * TonalPalette with a hue related to the source color.
 *
 * The default Material You theme on Android 12 and 13.
 */
export class SchemeTonalSpot extends DynamicScheme {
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
    super({
      sourceColorHcts: Array.isArray(sourceColorOrList)
        ? sourceColorOrList
        : [sourceColorOrList],
      variant: Variant.TONAL_SPOT,
      contrastLevel,
      isDark,
      platform,
      specVersion,
    })
  }
}
