/**
 * The Progress indicators' component tokens (`md.comp.progress-indicator.*`): one row set shared by
 * linear and circular, flat and wavy, determinate and indeterminate.
 *
 * References:
 * - .agents/skills/material-design/references/components/progress-indicators/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {ProgressIndicator,LinearProgressIndicator,CircularProgressIndicator}Tokens.kt
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {ProgressIndicator,WavyProgressIndicator}.kt
 *
 * NOTE: the hub's `[Deprecated]` rows are never published — the common set's four, `linear.thick.*`
 * / `circular.thick.*`, and the two baseline sets; the per-form rows carry the current numbers.
 */

import type {
  AnimatedColor,
  ComponentDefaults,
} from '../../foundation/token/component-tokens'
import type { CornerToken } from '../../foundation/token/keys'

/** A shape row (`md.sys.shape.corner.*`), including the `full` alias. */
export type ProgressCorner = CornerToken | 'full'

export interface ProgressElementTokenContract {
  color: AnimatedColor
  shape: ProgressCorner
}

/** `md.comp.progress-indicator.linear.*`: the horizontal form's rows. */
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

/** `md.comp.progress-indicator.circular.*`: the ring's rows. */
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

/** The Progress indicator's public value contract. */
export interface ProgressTokenContract {
  activeIndicator: ProgressElementTokenContract
  track: ProgressElementTokenContract
  stopIndicator: ProgressElementTokenContract
  linear: ProgressLinearTokenContract
  circular: ProgressCircularTokenContract
}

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
