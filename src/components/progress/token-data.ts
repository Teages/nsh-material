/**
 * Progress design data (L1), moved here from ./tokens.json — every key,
 * value and provenance record is preserved, including `$comment` and `source`.
 * The schema below is the data contract: a value edit changes one field, a
 * structural edit fails `nsh check` until the schema says which rows the
 * renderer and its tests may rely on.
 *
 * COLOR tables now live in ./tokens.ts (md.comp.progress.* definitions; geometry, motion and behavior stay here). md.comp.progress-indicator — the MERGED M3 Expressive progress-indicator token sets (common + linear + circular), transcribed from the hub components/progress-indicators/specs.md snapshot (lastmod 2026-02-27, snapshot 2026-05-21) and cross-checked against androidx material3 tokens/ProgressIndicatorTokens.kt + LinearProgressIndicatorTokens.kt + CircularProgressIndicatorTokens.kt (v0_4_0/v0_7_0) + ProgressIndicator.kt + WavyProgressIndicator.kt (behavior evidence: determinate/indeterminate draw math, indeterminate keyframes, wavy amplitude/wave-speed). The hub REPLACED the old per-variant sets (md.comp.linear-progress-indicator, md.comp.circular-progress-indicator — both deprecated, transcribed under the retired baseline sets) with one merged family; its headline changes vs the pre-rebuild build: the track is SECONDARY-CONTAINER (the deprecated linear set's surface-container-highest), the circular default size is 40dp (the deprecated set's 48dp), the Expressive design adds a 4dp track↔active-indicator gap and a 4dp linear stop indicator. Source conflicts resolve per the token provenance notes: the hub sets requirements; androidx deltas are recorded, never silently merged.
 *
 * Data only: type-only imports, no theme reads, no functions — the resolver
 * layer (./tokens.ts, ./index.tsx) projects these rows into `md.comp.*`
 * nodes. Plain objects, arrays and scalars keep the file JSON-exportable for
 * the future Rust data migration.
 */

import type { CornerToken } from '../../foundation/theme'

/** The shape every row of this family's design data must keep. */
interface ProgressTokenData {
  $comment: string
  version: number
  naming: {
    $comment: string
    common: string
    linear: string
    circular: string
    deprecated: string
  }
  source: {
    hub: string
    androidx: string
  }
  apiMapping: {
    '$comment': string
    'value': string
    'height': string
    'size': string
    'strokeWidth': string
    'color/trackColor': string
    'shape': string
    'stopIndicator': string
    'accessibilityLabel': string
    'indeterminate': string
    'amplitude/wavelength/waves': string
    'noGapProp': string
    'noStrokeCapProp': string
  }
  common: {
    $comment: string
    source: string
    shape: {
      activeIndicator: CornerToken | 'full'
      track: CornerToken | 'full'
      stopIndicator: CornerToken | 'full'
      note: string
    }
  }
  linear: {
    $comment: string
    source: string
    height: number
    withWaveHeight: number
    thickness: number
    trackThickness: number
    stopSize: number
    trackActiveSpace: number
    stopTrailingSpace: number
    waveAmplitude: number
    waveWavelength: number
    indeterminateWaveWavelength: number
    stopIndicatorAndroidxDelta: string
  }
  circular: {
    $comment: string
    source: string
    size: number
    withWaveSize: number
    thickness: number
    trackThickness: number
    trackActiveSpace: number
    waveAmplitude: number
    waveWavelength: number
  }
  behavior: {
    $comment: string
    stopIndicatorRule: string
    lowProgressDot: string
    trackGap: string
    rtl: string
    circularSizeRange: string
    linearMinWidth: string
    edgePadding: string
    inButton: string
    a11yRole: string
    a11yLabel: string
  }
  motion: {
    $comment: string
    linearIndeterminate: {
      source: string
      cycle: number
      lines: readonly {
        headDelay: number
        headDuration: number
        tailDelay: number
        tailDuration: number
      }[]
      rampEasing: string
      applied: string
    }
    circularIndeterminate: {
      source: string
      cycle: number
      globalRotationDegrees: number
      additionalRotation: readonly [number, number, number, number]
      additionalRotationStepMs: number
      additionalRotationHoldMs: number
      additionalRotationEasing: string
      progressMin: number
      progressMax: number
      progressEasing: string
      trackDefault: string
      applied: string
    }
    determinateProgress: {
      source: string
      spring: string
      applied: string
    }
    wavy: {
      source: string
      waveSpeed: string
      determinateEnvelope: {
        flatBelow: number
        flatAbove: number
        durationMs: number
        increaseEasing: string
        decreaseEasing: string
        applied: string
      }
      indeterminateAmplitude: string
      circularIndeterminateTopology: {
        applied: string
        residue: string
        segments: string
        track: string
        engineFinding: string
        evidence: string
      }
      circularIndeterminateApproximation: string
    }
  }
  notExposed: {
    $comment: string
    gapSizeProps: {
      source: string
      whyNotExposed: string
    }
    strokeCap: {
      source: string
      whyNotExposed: string
    }
    amplitudeLambda: {
      source: string
      whyNotExposed: string
    }
    waveSpeedProp: {
      source: string
      whyNotExposed: string
    }
    progressAnimationSpec: {
      source: string
      whyNotExposed: string
    }
    rtlMirroring: {
      source: string
      whyNotExposed: string
    }
  }
}

/** `progress` design data — values transcribed with their sources in the records below. */
export const PROGRESS_TOKEN_DATA = {
  $comment: 'COLOR tables now live in ./tokens.ts (md.comp.progress.* definitions; geometry, motion and behavior stay here). md.comp.progress-indicator — the MERGED M3 Expressive progress-indicator token sets (common + linear + circular), transcribed from the hub components/progress-indicators/specs.md snapshot (lastmod 2026-02-27, snapshot 2026-05-21) and cross-checked against androidx material3 tokens/ProgressIndicatorTokens.kt + LinearProgressIndicatorTokens.kt + CircularProgressIndicatorTokens.kt (v0_4_0/v0_7_0) + ProgressIndicator.kt + WavyProgressIndicator.kt (behavior evidence: determinate/indeterminate draw math, indeterminate keyframes, wavy amplitude/wave-speed). The hub REPLACED the old per-variant sets (md.comp.linear-progress-indicator, md.comp.circular-progress-indicator — both deprecated, transcribed under the retired baseline sets) with one merged family; its headline changes vs the pre-rebuild build: the track is SECONDARY-CONTAINER (the deprecated linear set\'s surface-container-highest), the circular default size is 40dp (the deprecated set\'s 48dp), the Expressive design adds a 4dp track↔active-indicator gap and a 4dp linear stop indicator. Source conflicts resolve per the token provenance notes: the hub sets requirements; androidx deltas are recorded, never silently merged.',
  version: 2,
  naming: {
    $comment: 'hub row <-> TS path mapping. All 23 non-deprecated rows are DEFINITIONS in ./tokens.ts under md.comp.progress-indicator.*; this JSON keeps the numeric source (still read by the standalone pure geometry helpers), the motion evidence and the deprecated/engineering records.',
    common: 'md.comp.progress-indicator.{active-indicator,track,stop-indicator}.{color,shape} -> comp.progressIndicator.{activeIndicator,track,stopIndicator}.{color,shape}',
    linear: 'md.comp.progress-indicator.linear.{height,with-wave.height,active-indicator.thickness,track.thickness,stop-indicator.size,track-active-indicator-space,stop-indicator.trailing-space,active-indicator.wave.amplitude,active-indicator.wave.wavelength,indeterminate.active-indicator.wave.wavelength} -> comp.progressIndicator.linear.{height,withWave.height,activeIndicator.thickness,track.thickness,stopIndicator.size,trackActiveIndicatorSpace,stopIndicator.trailingSpace,activeIndicator.wave.amplitude,activeIndicator.wave.wavelength,indeterminate.activeIndicator.wave.wavelength}',
    circular: 'md.comp.progress-indicator.circular.{size,with-wave.size,active-indicator.thickness,track.thickness,track-active-indicator-space,active-indicator.wave.amplitude,active-indicator.wave.wavelength} -> comp.progressIndicator.circular.{size,withWave.size,activeIndicator.thickness,track.thickness,trackActiveIndicatorSpace,activeIndicator.wave.amplitude,activeIndicator.wave.wavelength}',
    deprecated: 'md.comp.progress-indicator.{active-indicator.thickness,track.thickness,stop-indicator.size,active-indicator-track-space}, the linear/circular thick.* variants and the two baseline sets (md.comp.linear-progress-indicator / md.comp.circular-progress-indicator) are NOT published; recorded under notExposed and the retired baseline sets.',
  },
  source: {
    hub: 'md3-reference-hub docs/components/progress-indicators/ — specs.md (md.comp.progress-indicator 10 tokens + .linear 17 + .circular 11 + the two deprecated baseline sets + Anatomy/Color/Measurements), guidelines.md (determinate/indeterminate use, stop-indicator rule, low-progress dot, flat/wavy shapes, in-button configuration, RTL mirroring, circular size range 24..240, linear 4dp end padding, linear ≥40dp width), accessibility.md (progressbar role, labels naming the process, 3:1 contrast rules)',
    androidx: 'androidx-material3 tokens/ProgressIndicatorTokens.kt (v0_4_0) + tokens/LinearProgressIndicatorTokens.kt (v0_7_0) + tokens/CircularProgressIndicatorTokens.kt (v0_7_0) + ProgressIndicator.kt (determinate/indeterminate draw math, drawStopIndicator, LinearIndicatorTrackGapSize/CircularIndicatorTrackGapSize, indeterminate keyframes + easings, ProgressAnimationSpec) + WavyProgressIndicator.kt + internal/{Linear,Circular}WavyProgressModifiers.kt (wavy defaults, indicatorAmplitude envelope, wave speed, amplitude enter/exit tweens)',
  },
  apiMapping: {
    '$comment': 'the pre-rebuild API stays byte-compatible: LinearProgress(value/height/testID/class/style), CircularProgress(value/size/strokeWidth/color/trackColor/testID/class/style), WavyLinearProgress(height/color/trackColor/amplitude/wavelength/testID/accessibilityLabel/class/style), CircularWavyProgress(size/color/trackColor/amplitude/waves/strokeWidth/indeterminate/value/testID/accessibilityLabel/class/style). Expressive additions are additive (Button precedent).',
    'value': 'progress 0..1; undefined = indeterminate (LinearProgress/CircularProgress/WavyLinearProgress). Values clamp into 0..1 at draw; NaN reports 0 and infinite values coerce (androidx semantics: coerceIn with the \'if NaN then 0\' guard in progressBarRangeInfo).',
    'height': 'linear drawn height; default md.comp.progress-indicator.linear.height 4dp. The deprecated thick rows are not a token variant (hub: \'a sample configuration in code\') — callers pass height, like the pre-rebuild API.',
    'size': 'circular drawn square edge; default md.comp.progress-indicator.circular.size 40dp (hub merged set — LEGACY CHANGE, the pre-rebuild default 48 was the deprecated md.comp.circular-progress-indicator.size; recorded in the prior build).',
    'strokeWidth': 'circular stroke; default the set\'s 4dp thickness rows.',
    'color/trackColor': 'per-instance overrides of the common color rows (active indicator / track). The indeterminate circular draws NO track unless a trackColor is passed — androidx circularIndeterminateTrackColor = Color.Transparent is the official default (legacy delta: the pre-rebuild indeterminate ring drew the track by default).',
    'shape': 'NEW prop (additive, LinearProgress + CircularProgress) — the hub Configuration table\'s \'Shape: Flat (default) / Wavy\': renders the wavy active indicator at the hub wavy geometry (linear.with-wave.height 10dp / circular.with-wave.size 48dp). Same renderers the Wavy* components use.',
    'stopIndicator': 'NEW prop (additive, linear forms) — the hub\'s stop indicator (\'a 4dp circle that marks the end of a linear determinate progress indicator\'); default true: androidx draws it unconditionally and the hub accessibility page requires it whenever the track contrast is below 3:1. Callers on a ≥3:1 surface may pass false (guidelines: \'Only remove the stop indicator if there\'s a visual contrast of at least 3:1\'). Never drawn on indeterminate or circular forms (guidelines).',
    'accessibilityLabel': 'accessibility.md: \'write an accessibility label that describes the kind and amount of progress… the label should include the process\'. The fallback \'Loading\' is an engineering default for unlabeled indicators; determinate forms report role progressbar + accessibilityValue 0..100.',
    'indeterminate': 'CircularWavyProgress\'s opt-out stays: the wavy family defaults to its looping form; false renders the determinate wavy arc (hub Shape matrix: determinate × wavy is an official configuration).',
    'amplitude/wavelength/waves': 'wavy geometry overrides in dp/counts; the DEFAULTS are the token rows (linear 3dp/40dp determinate/20dp indeterminate, circular 1.6dp/15dp). `waves` on CircularWavyProgress stays as an explicit count override; when absent the count derives from the hub wavelength (waves = round(2πr / wavelength)) — the pre-rebuild fixed default of 7 was a legacy guess (recorded in legacy).',
    'noGapProp': 'androidx exposes gapSize per call; the token track-active-indicator-space 4dp is fixed here (a second knob for one token would fork the data) — recorded under notExposed.gapSizeProps.',
    'noStrokeCapProp': 'androidx exposes strokeCap (Round on every default, all four StrokeCap constants in its defaults block); nsh draws round caps only — recorded under notExposed.strokeCap.',
  },
  common: {
    $comment: 'md.comp.progress-indicator — the 10 common tokens shared by circular and linear. The three deprecated rows of the older generation (thickness/stop-size/active-indicator-track-space 4dp) agree numerically with the per-form sets that supersede them.',
    source: 'md.comp.progress-indicator.{active-indicator,track,stop-indicator}.color = md.sys.color.{primary,secondary-container,primary}; .{active-indicator,track,stop-indicator}.shape = md.sys.shape.corner.full; [Deprecated] .active-indicator.thickness/.track.thickness/.stop-indicator.size/.active-indicator-track-space = 4dp; androidx ProgressIndicatorTokens.{ActiveIndicatorColor,TrackColor,StopColor} + {ActiveShape,TrackShape,StopShape} = CornerFull — agree row-for-row',
    shape: {
      activeIndicator: 'full',
      track: 'full',
      stopIndicator: 'full',
      note: 'rendered through canvas round caps/joins (corner-full strokes), not view radii — the legacy deprecated sets\' corner-none rows are superseded',
    },
  },
  linear: {
    $comment: 'md.comp.progress-indicator.linear — the current 17-token linear set. The [Deprecated] \'thick\' block is not a token variant (\'a sample configuration in code\') and is transcribed under notExposed.deprecatedThickVariants.',
    source: 'md.comp.progress-indicator.linear.{height,with-wave.height,active-indicator.thickness,track.thickness,stop-indicator.size,track-active-indicator-space,stop-indicator.trailing-space,active-indicator.wave.amplitude,active-indicator.wave.wavelength,indeterminate.active-indicator.wave.wavelength}; androidx LinearProgressIndicatorTokens.{Height,WaveHeight,ActiveThickness,TrackThickness,StopSize,TrackActiveSpace,StopTrailingSpace,ActiveWaveAmplitude,ActiveWaveWavelength,IndeterminateActiveWaveWavelength} (v0_7_0) — agree row-for-row',
    height: 4,
    withWaveHeight: 10,
    thickness: 4,
    trackThickness: 4,
    stopSize: 4,
    trackActiveSpace: 4,
    stopTrailingSpace: 0,
    waveAmplitude: 3,
    waveWavelength: 40,
    indeterminateWaveWavelength: 20,
    stopIndicatorAndroidxDelta: 'androidx determinate LinearProgressIndicator calls drawStopIndicator unconditionally; ours draws it while the track exists (value < 1) — at progress 1 the track (whose end the dot marks) is gone; guidelines: \'The stop indicator is a 4dp circle that marks the end of a linear determinate progress indicator\'. Recorded, not merged.',
  },
  circular: {
    $comment: 'md.comp.progress-indicator.circular — the current 11-token circular set. The [Deprecated] \'thick\' block is transcribed under notExposed.deprecatedThickVariants.',
    source: 'md.comp.progress-indicator.circular.{size,with-wave.size,active-indicator.thickness,track.thickness,track-active-indicator-space,active-indicator.wave.amplitude,active-indicator.wave.wavelength}; androidx CircularProgressIndicatorTokens.{Size,WaveSize,ActiveThickness,TrackThickness,TrackActiveSpace,ActiveWaveAmplitude,ActiveWaveWavelength} (v0_7_0) — agree row-for-row',
    size: 40,
    withWaveSize: 48,
    thickness: 4,
    trackThickness: 4,
    trackActiveSpace: 4,
    waveAmplitude: 1.6,
    waveWavelength: 15,
  },
  behavior: {
    $comment: 'usage + a11y rules with sources; no numeric invention.',
    stopIndicatorRule: 'guidelines: \'The stop indicator is a 4dp circle that marks the end of a linear determinate progress indicator to meet Material\'s accessibility standards. It\'s not used for indeterminate or circular progress indicators. The stop indicator is required if the track has a contrast below 3:1 with its container or the surface behind the container.\' Applied: drawn on determinate LINEAR forms while the track exists, opt-out via stopIndicator={false} for ≥3:1 surfaces.',
    lowProgressDot: 'guidelines: \'The active indicator appears as soon as progress begins. At low percentages where space is limited, this should appear as a dot\' — falls out of the round-cap stroke (a sub-thickness bar renders as a dot); no extra row.',
    trackGap: 'the Expressive track-active-indicator-space 4dp separates the active indicator from the track on both forms; androidx draw math adjusts it by the stroke for round caps (linear: gapSize + strokeWidth; circular: gapSweep = (gap + stroke)/(π·diameter)·360°) — applied verbatim.',
    rtl: 'guidelines: \'Linear progress indicators should be mirrored horizontally for products using right-to-left languages. Circular progress indicators don\'t need to be mirrored.\' — not applied: nsh exposes no RTL direction signal to components (recorded; report filed).',
    circularSizeRange: 'guidelines large-screens: \'Circular progress indicators can range from 24dp to 240dp… The waveform should scale with the size.\' PLACEMENT guidance, not a hard clamp — the hard clamp stays [12, 400] so escape-hatch uses keep working (Button\'s in-button loading spinner draws size 18, and the in-button configuration is official); the guidance is recorded here.',
    linearMinWidth: 'guidelines: linear indicators \'shouldn\'t be used in any elements smaller than 40dp\' — placement guidance; the canvas fills its box whatever the width.',
    edgePadding: 'guidelines + measurements: \'The padding on each end should be 4dp minimum\' / \'the linear progress indicator is inset from the edge of the screen by 4dp\' — placement (the caller insets the full-width bar); not drawn internally (androidx likewise only coerces caps by half the stroke).',
    inButton: 'guidelines: circular indicators in buttons — \'In very small buttons, use the flat shape since the wavy shape is not as visible at that size\' and \'change the active indicator color to be the same color as the button\'s icon or label text, and remove the track\'. Button\'s loading spinner (button.tsx) follows this: size 18, color = the variant content color, no trackColor passed (and the indeterminate track defaults to none).',
    a11yRole: 'accessibility.md: \'Use the progress bar accessibility role\' — determinate AND indeterminate forms carry role progressbar (androidx keeps progressSemantics on indeterminate circulars/wavies too; the pre-rebuild wavy loop\'s no-role choice is corrected, see legacy).',
    a11yLabel: 'accessibility.md: labels should \'include the process, such as loading\' — callers pass accessibilityLabel; fallback \'Loading\'.',
  },
  motion: {
    $comment: 'the hub progress docs define NO motion tokens; every timing here is androidx implementation evidence (ProgressIndicator.kt / WavyProgressIndicator.kt), transcribed with its source and applied through nsh keyframes (per-keyframe easing, offsets = fractions of the cycle) — the engine mapping is recorded per block.',
    linearIndeterminate: {
      source: 'androidx ProgressIndicator.kt: LinearAnimationDuration 1750; FirstLineHead 0..1000ms, FirstLineTail 250..1250ms, SecondLineHead 650..1500ms, SecondLineTail 900..1750ms, each ramp LinearIndeterminateProgressEasing = EasingEmphasizedAccelerateCubicBezier, holds elsewhere; two active lines + track segments split around them with the 4dp gap (gapSizeFraction)',
      cycle: 1750,
      lines: [
        {
          headDelay: 0,
          headDuration: 1000,
          tailDelay: 250,
          tailDuration: 1000,
        },
        {
          headDelay: 650,
          headDuration: 850,
          tailDelay: 900,
          tailDuration: 850,
        },
      ],
      rampEasing: 'emphasized.accelerate',
      applied: 'four AnimatedValues, each an infinite 1750ms keyframes loop with the androidx offsets (offset = delay/duration, ramp end = (delay+duration)/duration, explicit hold at 1) and EASING_EMPHASIZED_ACCELERATE on the ramp keyframes; track segments drawn around the lines per androidx drawIndeterminateLinearIndicator',
    },
    circularIndeterminate: {
      source: 'androidx ProgressIndicator.kt: CircularAnimationProgressDuration 6000; global rotation 0→1080° linear (circularIndeterminateGlobalRotationAnimationSpec); additional rotation keyframes 90°@300ms / hold@1500 / 180°@1800 / hold@3000 / 270°@3300 / hold@4500 / 360°@4800 / hold@6000 with EasingEmphasizedDecelerateCubicBezier ramps (circularIndeterminateRotationAnimationSpec); arc progress 0.1→0.87@3000ms EasingStandardCubicBezier → 0.1@6000ms (circularIndeterminateProgressAnimationSpec, CircularIndeterminateMin/MaxProgress); the arc starts at 270° (12 o\'clock) and rotates clockwise',
      cycle: 6000,
      globalRotationDegrees: 1080,
      additionalRotation: [
        90,
        180,
        270,
        360,
      ],
      additionalRotationStepMs: 300,
      additionalRotationHoldMs: 1500,
      additionalRotationEasing: 'emphasized.decelerate',
      progressMin: 0.1,
      progressMax: 0.87,
      progressEasing: 'standard',
      trackDefault: 'none — androidx circularIndeterminateTrackColor = Color.Transparent: the indeterminate ring draws NO track unless the caller passes trackColor (legacy delta: the pre-rebuild indeterminate ring drew the track by default)',
      applied: 'three AnimatedValues (global linear keyframes; additional-rotation and progress keyframes with per-keyframe EASING_EMPHASIZED_DECELERATE / EASING_STANDARD); the draw composes startAngle = 270° + global + additional, sweep = progress·360°, with the same gap sweep as the determinate form when a track is drawn',
    },
    determinateProgress: {
      source: 'androidx ProgressIndicatorDefaults.ProgressAnimationSpec — a RECOMMENDATION for callers animating between progress values (\'By default there is no animation between progress values\'); SpringSpec(DampingRatioNoBouncy, StiffnessVeryLow, visibilityThreshold 1/1000)',
      spring: 'noBouncy / veryLow',
      applied: 'NOT applied — the component is controlled (value drives the draw directly, like androidx\'s own default); a caller may animate its signal. Recorded so the recommendation is not lost.',
    },
    wavy: {
      source: 'androidx WavyProgressIndicator.kt: waveSpeed default = wavelength (\'one wave length per second\'); determinate amplitude = WavyProgressIndicatorDefaults.indicatorAmplitude — 0 at progress ≤ 0.1 or ≥ 0.95, else 1 (\'Sets the amplitude to the max on 10%, and back to zero on 95%\'); amplitude changes tween MotionTokens.DurationLong2 with EasingStandardCubicBezier increasing / EasingEmphasizedAccelerateCubicBezier decreasing (Increasing/DecreasingAmplitudeAnimationSpec); the INDETERMINATE wavy linear takes a FIXED amplitude Float (1 default) with the wave OFFSET animating linearly forever (internal/LinearWavyProgressModifiers.kt), and the indeterminate wavy ring runs the SAME global/additional-rotation + progress animations as the flat indeterminate ring (internal/CircularWavyProgressModifiers.kt imports)',
      waveSpeed: '1 wavelength per second (phase advances 2π per 1000ms; nsh: a linear infinite AnimatedValue through the sin/cos tables — zero JS per frame)',
      determinateEnvelope: {
        flatBelow: 0.1,
        flatAbove: 0.95,
        durationMs: 500,
        increaseEasing: 'standard',
        decreaseEasing: 'emphasized.accelerate',
        applied: 'an AnimatedValue envelope timed on value changes with the androidx pair (DurationLong2 = 500ms per ./motion DURATION)',
      },
      indeterminateAmplitude: 'constant 1 (androidx) — the pre-rebuild breathing envelope (sin² pulse) was invented from announcement-level material and is REMOVED (recorded in the prior build)',
      circularIndeterminateTopology: {
        applied: 'the official ROTATING WAVY ARC replaces the closed loop: the flat ring\'s exact 6s choreography (motion.circularIndeterminate — androidx internal/CircularWavyProgressModifiers.kt runs the same modifiers for the wavy arc) drives a STATIC sample grid (8 samples per wave, 72 at the default 9 waves), so the arc needs no per-frame topology change and zero JS per frame; each sample\'s arc-length coordinate d_i(t) = ((θ_i − rot(t)) mod 2π)·r moves with the rotation (node chain: (rot/360 + 0.75) negated, + i/samples, mod 1); the wave reads ARC LENGTH from the arc start (androidx anchor): sin(waves·2π·d_i − 2π·phase) through the sine tables at the official 1 λ/s; per-sample visibility rides ANIMATED globalAlpha (wavyArcGate: 0 beyond the arc end = progress, 1 one fade in, linear between — alpha 0 renders nothing on every engine)',
        residue: 'APPROXIMATION vs androidx\'s crisp round caps: the arc start/end soften through the per-sample alpha fade (≈ 2.5 samples ≈ 12.5° at the default grid) instead of landing a round cap exactly at the sweep end; single-sample sub-paths meet in overlapping round caps (no joins between them), adding sub-pixel (<0.1pt) bumps where the wave bends; the boundary clamp of the sketch (d_i capped at sweep·r) folds into the fade — boundary samples fade out rather than piling at the cap',
        segments: 'one stroked sub-path per sample (72 at the default 9 waves) — finer than the plan sketch\'s ~9-14 so the boundary fade stays ~2.5 samples instead of a 25-40° segment; the node graph is ~13 nodes/sample (measured first-record delta in the wave report)',
        track: 'when trackColor is passed the FLAT track arc draws behind the wavy arc with the same gap sweep as the flat indeterminate (androidx draws the track unwaved)',
        engineFinding: 'the visibility gate MUST ride globalAlpha, not stroke width: the web canvas ignores a `lineWidth = 0` assignment (the Canvas2D spec keeps the previous value — a \'zero-width stroke\' leaves a 1px hairline there), so the linear indeterminate\'s segmentWidth trick is web-unsafe; globalAlpha 0 renders nothing on every engine (proven by the deterministic gate fixture, experiment log /tmp/geom2-*) — the LINEAR indeterminate\'s segmentWidth/collapseAfter gates CONFIRMED leaking exactly these full-strength track strokes at gate-closed positions on the packaged web engine (engine probe + component-level fixed-phase A/B replay, artifacts/linear-hairline/), and the six linear gates now ride animated globalAlpha like the arc (fixed in the same file)',
        evidence: 'geometry/gate spec pinned headlessly (wavyArcTopology/wavyArcGate in progress.test.tsx); deterministic gate fixture + runtime visuals artifacts/geo-m2-wavy-*.png (light+dark, detected max/min-sweep frames)',
      },
      circularIndeterminateApproximation: 'RETIRED record (the gap this field described is CLOSED — replaced by circularIndeterminateTopology above): it documented why the wavy indeterminate kept the pre-rebuild closed loop (\'a per-frame-varying arc topology cannot be expressed as a fixed nsh node graph (the vertex count would change with the sweep)\'). The premise held only while visibility had to ride the PATH: with the arc living in the per-sample arc-length coordinates and visibility riding per-sample stroke widths, the rotating arc IS a static node graph. Kept verbatim for provenance: \'androidx drives the wavy ring as a ROTATING WAVY ARC (the flat indeterminate sweep + rotation, with the wave riding the arc); a per-frame-varying arc topology cannot be expressed as a fixed nsh node graph (the vertex count would change with the sweep), so the wavy ring keeps the pre-rebuild CLOSED-LOOP form — the wave travels around a full ring at the official 1 λ/s with the hub geometry. DOCUMENTED APPROXIMATION, not androidx\'s choreography; revisit if the canvas gains per-frame path re-recording.\'',
    },
  },
  notExposed: {
    $comment: 'official rows/params transcribed for completeness with no slot in the backward-compatible API — exposing them is a separate API decision.',
    gapSizeProps: {
      source: 'androidx LinearProgressIndicator/CircularProgressIndicator/Wavy* gapSize parameters (default the TrackActiveSpace tokens) + the StrokeCap.Butt / height>width adjustments in drawLinearIndicator/drawCircularIndicator',
      whyNotExposed: 'one token (track-active-indicator-space 4dp) drives the gap; a second knob would fork the data. The cap/oversize adjustments only matter for caps nsh cannot draw',
    },
    strokeCap: {
      source: 'androidx strokeCap parameters (LinearStrokeCap/CircularDeterminateStrokeCap/CircularIndeterminateStrokeCap all StrokeCap.Round) + drawStopIndicator\'s round-vs-square branch',
      whyNotExposed: 'every official default is Round and the common shape rows say corner-full; nsh draws round caps only ( Butt/square caps would need a second drawing path per form)',
    },
    amplitudeLambda: {
      source: 'androidx determinate wavy amplitude: (progress: Float) -> Float (WavyProgressIndicatorDefaults.indicatorAmplitude is the official default)',
      whyNotExposed: 'a per-value callback on a controlled prop is React-paradigm stateflow; nsh applies the official default envelope (0 below 0.1 / above 0.95) — callers shape the envelope with `amplitude` instead',
    },
    waveSpeedProp: {
      source: 'androidx waveSpeed parameter (default = wavelength: 1 wavelength per second)',
      whyNotExposed: 'the default IS the token behavior; no hub row varies it — recorded, not guessed',
    },
    progressAnimationSpec: {
      source: 'androidx ProgressIndicatorDefaults.ProgressAnimationSpec (caller-side recommendation)',
      whyNotExposed: 'the API is controlled; animating between values is the caller\'s signal (see motion.determinateProgress.applied)',
    },
    rtlMirroring: {
      source: 'guidelines responsive-layout: linear indicators mirror in RTL',
      whyNotExposed: 'no RTL direction signal reaches nsh components; recorded as a framework gap (behavior.rtl)',
    },
  },
} satisfies ProgressTokenData
