/**
 * Progress's prop surface: the four forms' public props, the flat/wavy switch and the private
 * implementations' shared props.
 *
 * References:
 * - .agents/skills/material-design/references/components/progress-indicators/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {ProgressIndicator,WavyProgressIndicator}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {ProgressIndicator,LinearProgressIndicator,CircularProgressIndicator}Tokens.kt
 */

export type ProgressShape = 'flat' | 'wavy'

export interface LinearProgressProps {
  /** Progress from 0 to 1 (NaN/±Infinity report 0); leave out for the indeterminate animation. */
  value?: number
  /** Bar height in points (default 4, or the 10dp wavy row for `shape="wavy"`). */
  height?: number
  /** Active-indicator shape: flat (default) or wavy. */
  shape?: ProgressShape
  /** The 4dp stop dot at the track's end (determinate only, default true; required below 3:1 track contrast). */
  stopIndicator?: boolean
  /**
   * Active color (default: the active-indicator role). Embedded in another component, pass the same
   * color as its label/icon (accessibility.md).
   */
  color?: string
  /** Track color; `null` removes the track for embedded use (accessibility.md: "The track should be removed"). */
  trackColor?: string | null
  testID?: string
  /** Announced to assistive technologies (default "Loading"). */
  accessibilityLabel?: string
  /** Layout-only; visual overrides go through `style`, which merges last. */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
}

export interface CircularProgressProps {
  /** Progress from 0 to 1 (NaN/±Infinity report 0); leave out for the indeterminate animation. */
  value?: number
  /** Rendered square edge in points (default 40, or the 48dp wavy row for `shape="wavy"`). */
  size?: number
  /** Stroke thickness in points (default 4). */
  strokeWidth?: number
  /** Arc color; defaults to the theme-reactive active-indicator role. */
  color?: string
  /** Track color; the indeterminate ring draws no track unless this is passed (androidx default transparent). */
  trackColor?: string
  /** Active-indicator shape: flat (default) or wavy. */
  shape?: ProgressShape
  testID?: string
  /** Announced to assistive technologies (default "Loading"). */
  accessibilityLabel?: string
  /** Layout-only; visual overrides go through `style`, which merges last. */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
}

export interface WavyLinearProgressProps {
  /**
   * Progress from 0 to 1. Leave out, or pass a non-finite value (NaN/±Infinity), for the
   * indeterminate two-line wavy loop. A finite value handoffs smoothly from the loop into the
   * determinate bar; returning to indeterminate resumes the loop from the current bar.
   */
  value?: number
  /** Full drawn height in points (default the 10dp row); finite values < 4 clamp to 4. */
  height?: number
  /** Wave color; defaults to the theme-reactive active-indicator role. */
  color?: string
  /** Track color; `null` removes the track; defaults to the theme-reactive track role. */
  trackColor?: string | null
  /** Wave height around the centerline in points (default 3, clamped to [0.5, height/2 − 1]). */
  amplitude?: number
  /** Crest-to-crest distance in points (default 40 determinate / 20 indeterminate, clamped to [8, 400]). */
  wavelength?: number
  /** The 4dp stop dot at the track's end (determinate only, default true). */
  stopIndicator?: boolean
  testID?: string
  /** Announced to assistive technologies (default "Loading"). */
  accessibilityLabel?: string
  /** Layout-only; visual overrides go through `style`, which merges last. */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
}

export interface CircularWavyProgressProps {
  /** Outer diameter in points (default the 48dp row, clamped to [12, 400]). */
  size?: number
  /** Wave color; defaults to the theme-reactive active-indicator role. */
  color?: string
  /** Track color; the indeterminate loop draws no track unless this is passed (androidx default transparent). */
  trackColor?: string
  /** Radial wave depth in points (default 1.6, clamped to [0.5, size/4 − strokeWidth/4]). */
  amplitude?: number
  /** Wave count around the ring, clamped 3..24; derived from `wavelength` when absent. */
  waves?: number
  /** Crest-to-crest distance in points (default 15); derives the wave count when `waves` is absent. */
  wavelength?: number
  /** Stroke thickness in points (default 4, clamped to [1, size/4]). */
  strokeWidth?: number
  /** Default true: the looping wavy ring. `false` renders `value` as a determinate wavy arc. */
  indeterminate?: boolean
  /**
   * Determinate progress 0..1; used when `indeterminate` is false. Leave out, or pass a non-finite
   * value (NaN/±Infinity), for the indeterminate loop. Transitions between the two handoff
   * smoothly on the same canvas.
   */
  value?: number
  testID?: string
  /** Announced to assistive technologies (default "Loading"). */
  accessibilityLabel?: string
  /** Layout-only; visual overrides go through `style`, which merges last. */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
}

export interface ImplProps {
  color?: string
  trackColor?: string | null
  testID?: string
  accessibilityLabel?: string
  class?: string
  style?: any
}
