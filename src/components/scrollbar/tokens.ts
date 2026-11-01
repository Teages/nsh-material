/**
 * The Scrollbar's component tokens — registration key `scrollbar`,
 * namespace `comp.scrollbar.*`.
 *
 * m3.material.io has NO scrollbar page (catalog-only), so there is no
 * `md.comp.scrollbar` hub namespace and NO hub row names to invent. Every row
 * below is the androidx `Scrollbar.kt` / `NonInteractiveScrollbarDefaults`
 * constant transcribed verbatim (2026):
 *
 *   comp.scrollbar.thumb.{color,opacity,thickness,minLength,
 *                          maxLengthFraction,mainAxisInset,crossAxisInset}
 *   comp.scrollbar.track.color
 *   comp.scrollbar.fade.{durationMillis,delayMillis}
 *
 * - **thumb**: `colorScheme.outline` at `ThumbOpacity` = 0.7f; `Thickness`
 *   4dp, `ThumbMinLength` 24dp, `ThumbMaxLengthFraction` 0.9,
 *   `MainAxisTrackInset` 2dp, `CrossAxisTrackInset` 0dp. The color and the
 *   opacity stay separate leaves because androidx publishes them as separate
 *   rows (the bottom-sheet scrim.color/opacity precedent); the renderer
 *   composes them with `withAlpha`.
 * - **track**: `Color.Transparent` — the default.
 * - **fade**: `ThumbFadeDurationMillis` 250, `ThumbFadeDelayMillis` 400.
 *
 * The draw contract (thumbLength = trackLength * viewport/content coerced
 * into [minLength, trackLength * maxLengthFraction], offset scaling, the
 * thickness/2 corner radius, fading after the delay) is behavior and stays
 * in ./tokens.json with its full citation.
 *
 * Leaf contracts: the color leaves stay `StaticColor` — the thumb color is
 * composed with `thumb.opacity` through `withAlpha` (a string operation),
 * and `track.color` is the transparent default the component documents
 * rather than paints (the painted track comes from the public `trackColor`
 * prop, which lands directly in a View `backgroundColor` and is typed
 * `AnimatedColor` there). Lengths/fractions/timings are plain numbers.
 */

import type {
  ComponentDefaults,
  StaticColor,
} from "../../foundation/component-tokens";

/** The registration key / override address (`comp.scrollbar.*`). */
export const SCROLLBAR_TOKEN_NAME = "scrollbar";

/** The scrollbar's PUBLIC value contract, declared BEFORE the defaults. */
export interface ScrollbarTokenContract {
  readonly thumb: {
    /** Static: composed with `opacity` through `withAlpha`. */
    readonly color: StaticColor;
    readonly opacity: number;
    readonly thickness: number;
    readonly minLength: number;
    readonly maxLengthFraction: number;
    readonly mainAxisInset: number;
    readonly crossAxisInset: number;
  };
  readonly track: {
    /** Static: the transparent default (the painted track is the prop). */
    readonly color: StaticColor;
  };
  readonly fade: {
    readonly durationMillis: number;
    readonly delayMillis: number;
  };
}

/** `comp.scrollbar.*` — the non-interactive scrollbar's token definitions,
 * checked against the contract above. */
export const SCROLLBAR_TOKENS: ComponentDefaults<ScrollbarTokenContract> = {
  thumb: {
    // NonInteractiveScrollbarDefaults.thumbColor = colorScheme.outline.
    color: (md) => md.sys.color.outline,
    // NonInteractiveScrollbarDefaults.ThumbOpacity = 0.7f.
    opacity: 0.7,
    // Thickness = 4dp.
    thickness: 4,
    // ThumbMinLength = 24dp.
    minLength: 24,
    // ThumbMaxLengthFraction = 0.9f.
    maxLengthFraction: 0.9,
    // MainAxisTrackInset = 2dp.
    mainAxisInset: 2,
    // CrossAxisTrackInset = 0dp.
    crossAxisInset: 0,
  },
  // NonInteractiveScrollbarDefaults.trackColor = Color.Transparent.
  track: { color: "transparent" },
  // ThumbFadeDurationMillis / ThumbFadeDelayMillis.
  fade: { durationMillis: 250, delayMillis: 400 },
};
