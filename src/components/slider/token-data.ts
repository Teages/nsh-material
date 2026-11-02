/**
 * Slider design data (L1), moved here from ./tokens.json — every key,
 * value and provenance record is preserved, including `$comment` and `source`.
 * The schema below is the data contract: a value edit changes one field, a
 * structural edit fails `nsh check` until the schema says which rows the
 * renderer and its tests may rely on.
 *
 * md.comp.slider.* — the NON-TOKEN records only: provenance (source paths + the recorded deltas), the hub's [Deprecated]/[Deprecating] rows transcribed with their values and reasons, the CURRENT rows with no renderer channel (`unconsumed`), the unexposed configurations, and the interaction/motion/API records. Every CURRENT token row — the common 96-row set and the five Expressive size sets — is a live leaf in ./tokens.ts.
 *
 * Data only: type-only imports, no theme reads, no functions — the resolver
 * layer (./tokens.ts, ./index.tsx) projects these rows into `md.comp.*`
 * nodes. Plain objects, arrays and scalars keep the file JSON-exportable for
 * the future Rust data migration.
 */

/** The shape every row of this family's design data must keep. */
interface SliderTokenData {
  $comment: string
  version: number
  source: {
    hub: string
    androidx: string
  }
  provenance: {
    $comment: string
    mediumHandleHeight: string
    stopColors: string
    innerCorner: string
    stopTrailingSpace: string
    disabledStops: string
    handleNarrowing: string
    sizeSetNote: string
    measurements: string
  }
  unconsumed: {
    $comment: string
    stopIndicatorColorSelected: {
      path: string
      value: string
      reason: string
    }
    activeHandlePadding: {
      path: string
      value: number
      reason: string
    }
    stopIndicatorTrailingSpace: {
      path: string
      value: number
      reason: string
    }
    baselineGeometry: {
      paths: readonly (string)[]
      reason: string
    }
  }
  notExposed: {
    valueIndicatorContainerGeometry: {
      source: string
      applied: string
    }
    insetIconColor: {
      source: string
      applied: string
    }
    verticalValueIndicator: {
      source: string
      applied: string
    }
    focusIndicator: {
      source: string
      applied: string
    }
    trackCornerShrinking: {
      source: string
      whyNotExposed: string
    }
    androidxStepsModel: {
      source: string
      whyNotExposed: string
    }
    verticalOrientationInRange: {
      source: string
      applied: string
    }
    centeredInRange: {
      source: string
      applied: string
    }
  }
  behavior: {
    $comment: string
    dragSemantics: string
    rangeNearestEnd: string
    keyboard: string
    a11yRole: string
    valueAppearsOnPress: string
    endStopContrast: string
    stopSnap: string
    minTouchTarget: number
    minTouchTargetSource: string
  }
  motion: {
    $comment: string
    handleWidth: string
    valueIndicatorEnter: string
    valueIndicatorExit: string
  }
  apiMapping: {
    $comment: string
    value2: string
    step: string
    size: string
    stops: string
    insetIcon: string
    centered: string
    orientation: string
    topToBottom: string
    thumb: string
    track: string
  }
}

/** `slider` design data — values transcribed with their sources in the records below. */
export const SLIDER_TOKEN_DATA = {
  $comment: 'md.comp.slider.* — the NON-TOKEN records only: provenance (source paths + the recorded deltas), the hub\'s [Deprecated]/[Deprecating] rows transcribed with their values and reasons, the CURRENT rows with no renderer channel (`unconsumed`), the unexposed configurations, and the interaction/motion/API records. Every CURRENT token row — the common 96-row set and the five Expressive size sets — is a live leaf in ./tokens.ts.',
  version: 2,
  source: {
    hub: 'md3-reference-hub docs/components/sliders/ — specs.md (TOKEN_TABLE: md.comp.slider, 96 rows; md.comp.slider.{xsmall(5),small(5),medium(7),large(7),xlarge(7)}), guidelines.md (standard/centered/range use, stops semantics \'the slider handle snaps to the closest stop\', the end-stop 3:1 contrast rule, inset-icon don\'ts), accessibility.md (handle shrink + value appear on press, keyboard table, labeling), overview.md (M3 Expressive May 2025: orientation/sizes/inset icon; Dec 2023 refresh: handle narrows, track shape adjusts at the edges)',
    androidx: 'androidx-material3 tokens/SliderTokens.kt (v2_3_5) + Slider.kt (SliderDefaults.colors, ThumbContent interaction->width/2 narrowing, drawTrack segment/gap/inside-corner math, drawStopIndicator, stepsToTickFractions, sliderSemantics setProgress)',
  },
  provenance: {
    $comment: 'Recorded deltas between the hub (authoritative) and androidx. Values live in ./tokens.ts; only the disagreements and the Measurements-table deltas stay here.',
    mediumHandleHeight: 'the medium TOKEN SET pins active.handle.height = 44dp while the hub Measurements table says 52dp for M (and contradicts L\'s 68 row); the token set wins (the machine-readable source), the 52dp reading is recorded, not applied',
    stopColors: 'the hub colors the active-side stop indicator on-primary and the inactive side + end stops on-secondary-container (stop-indicator.color-selected / .color + {active,inactive}.stop-indicator.container.color). androidx defaultSliderColors wires the ticks SWAPPED (active tick = secondary-container, inactive tick = primary) and paints the default END stop with the active track color — the hub rows win on both',
    innerCorner: 'md.comp.slider.active.track.inner-corner.corner-size = rounded corners 0 (square); androidx TrackInsideCornerSize = 2dp private — hub wins',
    stopTrailingSpace: 'md.comp.slider.stop-indicator.trailing-space = 4dp; androidx StopIndicatorTrailingSpace = 6dp — hub value published, the renderer insets the end stop by the track CORNER radius instead (see unconsumed)',
    disabledStops: 'the current rows disabled.{active,inactive}.stop-indicator.container.color publish a COLOR only (no opacity); the deprecated disabled.stop-indicator.container.opacity = 0.38 belonged to the superseded single-container row and is NOT applied',
    handleNarrowing: 'the current generation changes NO colors across hover/focus (their handle colors are deprecated): only the WIDTH reacts (hover 4dp, focus/pressed 2dp), matching androidx ThumbContent halving the thumb on any interaction. The pressed row keeps its own current handle color',
    sizeSetNote: 'hub specs footnote: S/M/L/XL are \'Available as tokens on other platforms\' — \'To change the size, swap the default size tokens md.comp.slider.xsmall.[...] with those of the desired size\'. The `size` prop IS that token swap, applied at render time',
    measurements: 'the hub Measurements table: track height 16/24/40/56/96, handle height 44/44/52/68/108 (M token row 44 wins, above), handle width 4, track shape 8/8/12/16/28, inset icon size --/--/24/24/32 — the size-set rows agree except the recorded M handle delta',
  },
  unconsumed: {
    $comment: 'CURRENT rows with no renderer channel — declared in ./tokens.ts, not deleted (the gap stays visible), with the reason.',
    stopIndicatorColorSelected: {
      path: 'md.comp.slider.stop-indicator.color-selected',
      value: 'md.sys.color.on-primary',
      reason: 'a same-role duplicate of active.stop-indicator.container.color (both on-primary). The per-side container rows drive the per-step dots (with their opacity rows) and stop-indicator.color drives the end stops; this alias has no separate rendered element. Published for override completeness only.',
    },
    activeHandlePadding: {
      path: 'md.comp.slider.active.handle.padding',
      value: 6,
      reason: 'androidx never reads ActiveHandlePadding either (declared in SliderTokens.kt, unused by Slider.kt); no layout rule is defined for it. Published for override completeness only.',
    },
    stopIndicatorTrailingSpace: {
      path: 'md.comp.slider.stop-indicator.trailing-space',
      value: 4,
      reason: 'the trailing end stop is inset by the track CORNER radius (androidx drawTrack: stopIndicatorOffset = end - cornerSize), not by this space; the hub publishes no alternative mapping. Published for override completeness only.',
    },
    baselineGeometry: {
      paths: [
        'md.comp.slider.active.track.height',
        'md.comp.slider.inactive.track.height',
        'md.comp.slider.handle.height',
        'md.comp.slider.active.handle.height',
        'md.comp.slider.active.track.shape',
        'md.comp.slider.inactive.track.shape',
        'md.comp.slider.active.track.outer-corner.corner-size',
      ],
      reason: 'the baseline (non-expressive) geometry rows: every slider selects one of the five size sets, and each set publishes its own numeric active.handle.height / active.track.shape.leading / inactive.track.shape.trailing rows that override these. The renderer reads the selected size set (the hub\'s documented token swap); the common rows are the baseline fallbacks and are overridden by every set.',
    },
  },
  notExposed: {
    valueIndicatorContainerGeometry: {
      source: 'no active token row sizes the value-indicator container (the old label.container.height 28dp is [Deprecating]; the Measurements table\'s 44/48 belongs to the same retiring generation)',
      applied: 'the pill shrink-wraps its label with the pre-rebuild paddings (8/2) and an extra-small corner — a pre-rebuild engineering measurement, not a token row',
    },
    insetIconColor: {
      source: 'no hub/androidx row colors the inset icon',
      applied: 'it sits ON the active track, so the hub Color section\'s on-primary role is used (md.sys.color.onPrimary, read directly in the renderer). UNVERIFIED as an exact token mapping.',
    },
    verticalValueIndicator: {
      source: 'no hub row places the value indicator on a vertical slider',
      applied: 'the indicator is horizontal-only (recorded, not improvised)',
    },
    focusIndicator: {
      source: 'androidx draws a private inset focus ring (LocalRippleThemeConfiguration Focus.InsetRing); the hub set has no focus-indicator rows',
      applied: 'no numeric token exists; the keyboard-focus cue is the handle narrowing (focus.handle.width = 2dp, applied)',
    },
    trackCornerShrinking: {
      source: 'androidx drawTrack enableCornerShrinking + overview Dec 2023 \'Slider tracks adjust in shape when sliding to the edge\'',
      whyNotExposed: 'per-frame outer-corner interpolation as the handle nears the edges — the View stack (static per-corner radii) cannot interpolate a radius with position without a custom draw; recorded as the known visual delta',
    },
    androidxStepsModel: {
      source: 'androidx `steps: Int` counts discrete values BETWEEN endpoints; keyboard page-walks by actualSteps/10',
      whyNotExposed: 'our API\'s `step` granularity model is kept (pre-rebuild compatibility); the stops grid derives from it. A steps-count prop would be a second, conflicting discrete model',
    },
    verticalOrientationInRange: {
      source: 'guidelines \'Avoid using range sliders vertically\'; androidx ships no vertical range',
      applied: 'a range slider renders horizontal even when orientation is vertical',
    },
    centeredInRange: {
      source: 'the hub/androidx have no centered range variant',
      applied: 'centered is single-mode only',
    },
  },
  behavior: {
    $comment: 'interaction + a11y rules with sources; numeric values that are pre-rebuild API values (no hub row) say so.',
    dragSemantics: 'a press or drag SEEKS to the pointer (androidx pressOffset/drag logic: the value jumps to the touch and follows it); continuous onChange reports while dragging; the direction-locked claim (horizontal intent for a horizontal slider, vertical intent for a vertical one) is the pre-rebuild machinery KEPT',
    rangeNearestEnd: 'in range mode a gesture grabs the handle NEAREST the touch and keeps it for the whole gesture (the pre-rebuild rule, kept; slots may cross — the drawn track sorts them)',
    keyboard: 'hub accessibility keyboard table: Tab moves focus to the handle; Arrows increase/decrease by one step; Home/End set the first/last values. Applied through the root\'s keymap while focused (never while disabled)',
    a11yRole: 'accessibility.md: \'It should have the slider role\' — nsh exposes the adjustable role; accessibilityValue carries min/max/now',
    valueAppearsOnPress: 'accessibility.md Interaction & style: \'The slider handle shrinks in width and the value appears…\' — the width narrows on press/drag/focus ALWAYS; the value indicator additionally appears when the caller opts in with labeled',
    endStopContrast: 'guidelines: \'All sliders have stops at the end of the inactive track to ensure at least a 3:1 contrast with the background.\' Applied as the always-on trailing end stop (removed only when its segment does not exist — value at max)',
    stopSnap: 'guidelines: \'Stop indicators show which predetermined values can be chosen on the slider. The slider handle snaps to the closest stop.\' — with a `step` the value ALREADY snaps to the step grid (clampStep), which IS the stop grid; the renderer caps the stops layer at 100 dots',
    minTouchTarget: 48,
    minTouchTargetSource: 'sys.json a11y.minTouchTarget — the slider root (handle-height tall) lifts via hitSlopForTarget',
  },
  motion: {
    $comment: 'the hub slider token sets define NO motion/spring rows and androidx\'s thumb narrowing SNAPS — the slider carries no invented springs.',
    handleWidth: 'SNAPS between handle.width/pressed.handle.width (androidx ThumbContent evidence: interactions switch the size directly); no transition applied, no token invented',
    valueIndicatorEnter: 'fade + 4pt rise at the ENTER_TRANSIENT pairing (emphasized decelerate, 150ms, ./motion) — the pre-rebuild mechanism kept verbatim; no token row exists',
    valueIndicatorExit: 'fade at EXIT_OVERLAY (emphasized accelerate, 200ms) with unmount after the fade — the tooltip mount/exit pattern; no token row exists',
  },
  apiMapping: {
    $comment: 'the pre-rebuild API stays byte-compatible (value/value2/min/max/step/onChange/onChangeRange/labeled/disabled/accessibilityLabel/testID/class/style); the Expressive additions are size, stops, insetIcon, centered, orientation, topToBottom and the thumb/track render slots.',
    value2: 'its PRESENCE turns on RANGE mode (hub variant table \'Range — Available\'): two handles, the active track drawn between the SORTED pair, slots may cross while dragging. A DELIBERATE divergence from androidx, kept for byte-compatibility — androidx thumbs never cross and its reports are sorted',
    step: 'value granularity; the value always rounds onto the step grid measured from min (pre-rebuild semantics, NOT androidx\'s `steps` count). The stops configuration draws one stop indicator per step-grid point',
    size: 'the hub\'s five size sets: md.comp.slider.{xsmall,small,medium,large,xlarge}.*. Default xs (the hub: \'XS (existing default)\'; the pre-rebuild 16dp track + 44dp handle IS the XS configuration)',
    stops: 'the hub\'s stops configuration: one stop indicator per selectable step-grid value. The trailing END stop is NOT this prop — it is part of the standard track (guidelines contrast rule) and renders whenever its inactive segment exists',
    insetIcon: 'the hub\'s inset icon configuration (\'Optional inset icon; standard slider only\'). Renders at sizes m/l/xl ONLY (the hub Measurements table gives sizes 24/24/32dp and \'--\' for XS/S). Colored on-primary (recorded interpretation, see notExposed.insetIconColor)',
    centered: 'the hub\'s centered variant; drawn per androidx CenteredTrack/drawTrack(isCentered). Single mode only; insetIcon is ignored on it (guidelines \'Don\'t use an inset icon on a centered slider\')',
    orientation: 'the hub configuration \'Orientation: Horizontal (default), Vertical\'; standard sliders only (a range slider renders horizontal). The value indicator is horizontal-only',
    topToBottom: 'androidx VerticalSlider\'s param name. OUR DEFAULT IS FALSE — the hub\'s vertical slider reads \'Zero is at the bottom\'; androidx\'s default TRUE loses, DELTA RECORDED',
    thumb: 'androidx\'s thumb render slot verbatim; replaces the default BAR while the anchor positioning stays the component\'s. The default bar is exported as SliderThumb. androidx MEASURES a custom thumb and feeds thumbWidth into the track gap; ours keeps the standard bar gap geometry (recorded UNMEASURED)',
    track: 'androidx\'s track render slot verbatim; replaces the WHOLE default track layer (segments, end stops, the stops configuration and the inset icon)',
  },
} satisfies SliderTokenData
