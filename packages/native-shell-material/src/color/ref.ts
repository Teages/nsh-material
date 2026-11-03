/**
 * The reference-token layer (md.ref.palette.*) — shared vocabulary for the
 * scheme generator (./color-scheme) and the static baseline ladder
 * (./color/baseline).
 *
 * The tones are the ones the MD3 reference palettes are published at
 * (0/10/…/90/95/99/100); a read is always a pure lookup, because the ladders
 * are built eagerly with the scheme (the HCT work is the expensive part).
 */

import type { TonalPalette } from './palettes/tonal_palette'
import { hexFromArgb } from './utils/string_utils'

/** The tones a reference palette is published at (md.ref.palette.*). */
export const REF_TONES = [
  0,
  10,
  20,
  30,
  40,
  50,
  60,
  70,
  80,
  90,
  95,
  99,
  100,
] as const
export type RefTone = (typeof REF_TONES)[number]
/** The reference palettes a scheme is built from (md.ref.palette.<name><tone>). */
export type RefPalette
  = | 'primary'
    | 'secondary'
    | 'tertiary'
    | 'neutral'
    | 'neutralVariant'
    | 'error'
/** The palette names, in token order. */
export const REF_PALETTES = [
  'primary',
  'secondary',
  'tertiary',
  'neutral',
  'neutralVariant',
  'error',
] as const
/** A reference-token key, spelled like the MD3 token (`primary40`). */
export type RefKey = `${RefPalette}${RefTone}`

/** Every published tone of every palette, flat-keyed like the MD3 tokens. */
export function refLadder(
  palettes: Readonly<Record<RefPalette, TonalPalette>>,
): Readonly<Record<RefKey, string>> {
  const out = {} as Record<RefKey, string>
  for (const name of REF_PALETTES) {
    const palette = palettes[name]
    for (const tone of REF_TONES) out[`${name}${tone}`] = hexFromArgb(palette.tone(tone))
  }
  return out
}
