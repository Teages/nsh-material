/**
 * The Progress indicators' component tokens (`md.comp.progress-indicator.*`).
 *
 * These are the token DEFINITIONS of the hub's MERGED
 * md.comp.progress-indicator set — one row set shared by linear and circular,
 * flat and wavy, determinate and indeterminate. The DEFINITIONS follow the
 * hub's own row names (multi-word ids camelCased):
 *
 *   md.comp.progress-indicator.active-indicator.color
 *   md.comp.progress-indicator.track.color
 *   md.comp.progress-indicator.stop-indicator.color
 *   md.comp.progress-indicator.active-indicator.shape
 *   md.comp.progress-indicator.track.shape
 *   md.comp.progress-indicator.stop-indicator.shape
 *   md.comp.progress-indicator.linear.height
 *   md.comp.progress-indicator.linear.with-wave.height
 *   md.comp.progress-indicator.linear.active-indicator.thickness
 *   md.comp.progress-indicator.linear.track.thickness
 *   md.comp.progress-indicator.linear.stop-indicator.size
 *   md.comp.progress-indicator.linear.track-active-indicator-space
 *   md.comp.progress-indicator.linear.stop-indicator.trailing-space
 *   md.comp.progress-indicator.linear.active-indicator.wave.amplitude
 *   md.comp.progress-indicator.linear.active-indicator.wave.wavelength
 *   md.comp.progress-indicator.linear.indeterminate.active-indicator.wave.wavelength
 *   md.comp.progress-indicator.circular.size
 *   md.comp.progress-indicator.circular.with-wave.size
 *   md.comp.progress-indicator.circular.active-indicator.thickness
 *   md.comp.progress-indicator.circular.track.thickness
 *   md.comp.progress-indicator.circular.track-active-indicator-space
 *   md.comp.progress-indicator.circular.active-indicator.wave.amplitude
 *   md.comp.progress-indicator.circular.active-indicator.wave.wavelength
 *
 * All 23 NON-DEPRECATED rows are published. The obsolete rows are recorded,
 * never published:
 *
 * - the common set's four `[Deprecated]` rows (active-indicator.thickness /
 *   track.thickness / stop-indicator.size / active-indicator-track-space) —
 *   the per-form baseline rows below carry the current numbers;
 * - the `[Deprecated] linear.thick.*` / `circular.thick.*` variants — the hub
 *   itself says "No longer tokenized as a variant, but rather a sample
 *   configuration in code";
 * - the two deprecated baseline sets (`md.comp.linear-progress-indicator`,
 *   `md.comp.circular-progress-indicator`) — superseded by the merged set.
 *
 * There are no TYPOGRAPHY rows in this family, so no `derive` aggregate is
 * needed. Colors are system role references; geometry/shape rows are literals
 * sourced from ./tokens.json (the numeric source the pure geometry module
 * still reads for its standalone defaults).
 *
 * ## Where the tables come from
 *
 * Hub `components/progress-indicators/specs.md` snapshot 2026-02-27
 * (snapshot_at 2026-05-21), cross-checked against androidx material3
 * `tokens/ProgressIndicatorTokens.kt` + `LinearProgressIndicatorTokens.kt` +
 * `CircularProgressIndicatorTokens.kt` (v0_4_0 / v0_7_0) — row-for-row equal.
 *
 * ## Paths (the override keys)
 *
 *   md.comp.progress-indicator.{activeIndicator,track,stopIndicator}.{color,shape}
 *   md.comp.progress-indicator.linear.*
 *   md.comp.progress-indicator.circular.*
 */
import type {
  AnimatedColor,
  ComponentDefaults,
} from "../../foundation/component-tokens";
import type { CornerToken } from "../../foundation/theme";
import data from "./tokens.json";

/** The progress rows of the shared JSON (geometry + legacy/motion records). */
interface ProgressTokenData {
  common: {
    shape: {
      activeIndicator: ProgressCorner;
      track: ProgressCorner;
      stopIndicator: ProgressCorner;
    };
  };
  linear: {
    height: number;
    withWaveHeight: number;
    thickness: number;
    trackThickness: number;
    stopSize: number;
    trackActiveSpace: number;
    stopTrailingSpace: number;
    waveAmplitude: number;
    waveWavelength: number;
    indeterminateWaveWavelength: number;
  };
  circular: {
    size: number;
    withWaveSize: number;
    thickness: number;
    trackThickness: number;
    trackActiveSpace: number;
    waveAmplitude: number;
    waveWavelength: number;
  };
}

/** A shape row: `md.sys.shape.corner.*`, including the `full` alias. */
export type ProgressCorner = CornerToken | "full";

const PROGRESS = data as unknown as ProgressTokenData;

/** The color+shape slots shared by the three common indicator elements. */
export interface ProgressElementTokenContract {
  color: AnimatedColor;
  shape: ProgressCorner;
}

/** `md.comp.progress-indicator.linear.*` — the horizontal form's rows. */
export interface ProgressLinearTokenContract {
  height: number;
  withWave: { height: number };
  activeIndicator: {
    thickness: number;
    wave: { amplitude: number; wavelength: number };
  };
  track: { thickness: number };
  stopIndicator: { size: number; trailingSpace: number };
  trackActiveIndicatorSpace: number;
  indeterminate: {
    activeIndicator: { wave: { wavelength: number } };
  };
}

/** `md.comp.progress-indicator.circular.*` — the ring's rows. */
export interface ProgressCircularTokenContract {
  size: number;
  withWave: { size: number };
  activeIndicator: {
    thickness: number;
    wave: { amplitude: number; wavelength: number };
  };
  track: { thickness: number };
  trackActiveIndicatorSpace: number;
}

/** The Progress indicator's PUBLIC value contract. */
export interface ProgressTokenContract {
  activeIndicator: ProgressElementTokenContract;
  track: ProgressElementTokenContract;
  stopIndicator: ProgressElementTokenContract;
  linear: ProgressLinearTokenContract;
  circular: ProgressCircularTokenContract;
}

/** `md.comp.progress-indicator.*` — the merged progress-indicator
 * definitions, checked against the contract above. */
export const PROGRESS_TOKENS: ComponentDefaults<ProgressTokenContract> = {
  activeIndicator: {
    color: (md) => md.sys.color.primary,
    shape: PROGRESS.common.shape.activeIndicator,
  },
  track: {
    color: (md) => md.sys.color.secondaryContainer,
    shape: PROGRESS.common.shape.track,
  },
  stopIndicator: {
    color: (md) => md.sys.color.primary,
    shape: PROGRESS.common.shape.stopIndicator,
  },
  linear: {
    height: PROGRESS.linear.height,
    withWave: { height: PROGRESS.linear.withWaveHeight },
    activeIndicator: {
      thickness: PROGRESS.linear.thickness,
      wave: {
        amplitude: PROGRESS.linear.waveAmplitude,
        wavelength: PROGRESS.linear.waveWavelength,
      },
    },
    track: { thickness: PROGRESS.linear.trackThickness },
    stopIndicator: {
      size: PROGRESS.linear.stopSize,
      trailingSpace: PROGRESS.linear.stopTrailingSpace,
    },
    trackActiveIndicatorSpace: PROGRESS.linear.trackActiveSpace,
    indeterminate: {
      activeIndicator: {
        wave: { wavelength: PROGRESS.linear.indeterminateWaveWavelength },
      },
    },
  },
  circular: {
    size: PROGRESS.circular.size,
    withWave: { size: PROGRESS.circular.withWaveSize },
    activeIndicator: {
      thickness: PROGRESS.circular.thickness,
      wave: {
        amplitude: PROGRESS.circular.waveAmplitude,
        wavelength: PROGRESS.circular.waveWavelength,
      },
    },
    track: { thickness: PROGRESS.circular.trackThickness },
    trackActiveIndicatorSpace: PROGRESS.circular.trackActiveSpace,
  },
};
