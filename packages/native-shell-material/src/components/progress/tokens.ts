/**
 * The Progress indicators' component tokens (`md.comp.progress-indicator.*`).
 *
 * References:
 * - .agents/skills/material-design/references/components/progress-indicators/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   {ProgressIndicator,LinearProgressIndicator,CircularProgressIndicator}Tokens.kt
 * - .agents/skills/material-3/references/androidx-material3/
 *   {ProgressIndicator,WavyProgressIndicator}.kt
 *
 * One row set is shared by linear and circular, flat and wavy, determinate and
 * indeterminate. Every row keeps the hub's own name (multi-word ids camelCased:
 * `active-indicator` → `activeIndicator`, `with-wave` → `withWave`,
 * `track-active-indicator-space` → `trackActiveIndicatorSpace`, …).
 *
 * Override paths:
 *
 *   md.comp.progress-indicator.{activeIndicator,track,stopIndicator}.{color,shape}
 *   md.comp.progress-indicator.linear.{height,withWave.height,
 *       activeIndicator.{thickness,wave.amplitude,wave.wavelength},
 *       track.thickness,stopIndicator.{size,trailingSpace},
 *       trackActiveIndicatorSpace,indeterminate.activeIndicator.wave.wavelength}
 *   md.comp.progress-indicator.circular.{size,withWave.size,
 *       activeIndicator.{thickness,wave.amplitude,wave.wavelength},
 *       track.thickness,trackActiveIndicatorSpace}
 *
 * The obsolete rows are never published: the common set's four `[Deprecated]`
 * rows (the per-form rows carry the current numbers), the
 * `[Deprecated] linear.thick.*` / `circular.thick.*` variants (the hub: "No
 * longer tokenized as a variant, but rather a sample configuration in code"),
 * and the two deprecated baseline sets (`md.comp.linear-progress-indicator`,
 * `md.comp.circular-progress-indicator`).
 *
 * There are no TYPOGRAPHY rows in this family, so no `derive` aggregate is
 * needed. Colors are system role references; the geometry rows are literals.
 */

import type {
  AnimatedColor,
  ComponentDefaults,
} from '../../foundation/token/component-tokens'
import type { CornerToken } from '../../foundation/token/keys'

/** A shape row: `md.sys.shape.corner.*`, including the `full` alias. */
export type ProgressCorner = CornerToken | 'full'

/** The color+shape slots shared by the three common indicator elements. */
export interface ProgressElementTokenContract {
  color: AnimatedColor
  shape: ProgressCorner
}

/** `md.comp.progress-indicator.linear.*` — the horizontal form's rows. */
export interface ProgressLinearTokenContract {
  height: number
  withWave: { height: number }
  activeIndicator: {
    thickness: number
    wave: { amplitude: number, wavelength: number }
  }
  track: { thickness: number }
  stopIndicator: { size: number, trailingSpace: number }
  trackActiveIndicatorSpace: number
  indeterminate: {
    activeIndicator: { wave: { wavelength: number } }
  }
}

/** `md.comp.progress-indicator.circular.*` — the ring's rows. */
export interface ProgressCircularTokenContract {
  size: number
  withWave: { size: number }
  activeIndicator: {
    thickness: number
    wave: { amplitude: number, wavelength: number }
  }
  track: { thickness: number }
  trackActiveIndicatorSpace: number
}

/** The Progress indicator's PUBLIC value contract. */
export interface ProgressTokenContract {
  activeIndicator: ProgressElementTokenContract
  track: ProgressElementTokenContract
  stopIndicator: ProgressElementTokenContract
  linear: ProgressLinearTokenContract
  circular: ProgressCircularTokenContract
}

/**
 * `md.comp.progress-indicator.*` — the merged progress-indicator
 * definitions, checked against the contract above.
 */
export const PROGRESS_TOKENS: ComponentDefaults<ProgressTokenContract> = {
  activeIndicator: {
    color: md => md.sys.color.primary,
    shape: 'full',
  },
  track: {
    color: md => md.sys.color.secondaryContainer,
    shape: 'full',
  },
  stopIndicator: {
    color: md => md.sys.color.primary,
    shape: 'full',
  },
  linear: {
    height: 4,
    withWave: { height: 10 },
    activeIndicator: {
      thickness: 4,
      wave: {
        amplitude: 3,
        wavelength: 40,
      },
    },
    track: { thickness: 4 },
    stopIndicator: {
      size: 4,
      trailingSpace: 0,
    },
    trackActiveIndicatorSpace: 4,
    indeterminate: {
      activeIndicator: {
        wave: { wavelength: 20 },
      },
    },
  },
  circular: {
    size: 40,
    withWave: { size: 48 },
    activeIndicator: {
      thickness: 4,
      wave: {
        amplitude: 1.6,
        wavelength: 15,
      },
    },
    track: { thickness: 4 },
    trackActiveIndicatorSpace: 4,
  },
}
