/**
 * Scrollbar design data (L1), moved here from ./tokens.json — every key,
 * value and provenance record is preserved, including `$comment` and `source`.
 * The schema below is the data contract: a value edit changes one field, a
 * structural edit fails `nsh check` until the schema says which rows the
 * renderer and its tests may rely on.
 *
 * md.comp.scrollbar — the 2026 non-interactive scrollbar. m3.material.io has NO scrollbar page (catalog-only), so every row comes from androidx Material3 Scrollbar.kt / NonInteractiveScrollbarDefaults (2026). The COLOR and geometry/timing rows are component TOKENS now: ./tokens.ts (comp.scrollbar.*) carries thumb color/opacity/thickness/min-length/fraction/insets, track.color and the fade timings. This file keeps the draw-contract behavior/provenance; its numeric values are the fallbacks the PURE exported geometry helper uses outside a component scope and must stay in sync with the token defaults.
 *
 * Data only: type-only imports, no theme reads, no functions — the resolver
 * layer (./tokens.ts, ./index.tsx) projects these rows into `md.comp.*`
 * nodes. Plain objects, arrays and scalars keep the file JSON-exportable for
 * the future Rust data migration.
 */

/** The shape every row of this family's design data must keep. */
interface ScrollbarTokenData {
  $comment: string
  version: number
  source: {
    androidx: string
    hub: string
  }
  thickness: number
  thumbMinLength: number
  thumbMaxLengthFraction: number
  mainAxisInset: number
  crossAxisInset: number
  fadeDurationMillis: number
  fadeDelayMillis: number
}

/** `scrollbar` design data — values transcribed with their sources in the records below. */
export const SCROLLBAR_TOKEN_DATA = {
  $comment: 'md.comp.scrollbar — the 2026 non-interactive scrollbar. m3.material.io has NO scrollbar page (catalog-only), so every row comes from androidx Material3 Scrollbar.kt / NonInteractiveScrollbarDefaults (2026). The COLOR and geometry/timing rows are component TOKENS now: ./tokens.ts (comp.scrollbar.*) carries thumb color/opacity/thickness/min-length/fraction/insets, track.color and the fade timings. This file keeps the draw-contract behavior/provenance; its numeric values are the fallbacks the PURE exported geometry helper uses outside a component scope and must stay in sync with the token defaults.',
  version: 1,
  source: {
    androidx: 'androidx-material3/Scrollbar.kt — NonInteractiveScrollbarDefaults: ThumbOpacity 0.7f, thumbColor = colorScheme.outline.copy(alpha = 0.7), Thickness 4.dp, ThumbMinLength 24.dp, ThumbMaxLengthFraction 0.9f, MainAxisTrackInset 2.dp, CrossAxisTrackInset 0.dp, ThumbFadeDurationMillis 250, ThumbFadeDelayMillis 400; trackColor default Color.Transparent. Draw contract: visible only when contentSize > viewportSize (strictly), thumbLength = (trackLength * viewport/content).coerceIn(min, trackLength * maxFraction), thumbOffset = offset / (content - viewport) * (trackLength - thumbLength), thumb corner radius = thickness / 2; vertical track at the end edge (right in LTR), horizontal at the bottom; fading starts at 1 on a scroll offset change, waits 400ms of no further offset change, then animates to 0 over 250ms.',
    hub: 'm3.material.io has no scrollbar page; the entry is catalogOnly. No hub rows exist to cite.',
  },
  thickness: 4,
  thumbMinLength: 24,
  thumbMaxLengthFraction: 0.9,
  mainAxisInset: 2,
  crossAxisInset: 0,
  fadeDurationMillis: 250,
  fadeDelayMillis: 400,
} satisfies ScrollbarTokenData
