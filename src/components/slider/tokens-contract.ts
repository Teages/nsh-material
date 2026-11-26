/**
 * The Slider's `md.comp.slider` row shapes: one contract per row group, plus the size set.
 *
 * References:
 * - .agents/skills/material-design/references/components/sliders/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Slider.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/SliderTokens.kt
 */

import type { TextStyle } from 'nsh'
import type { AnimatedColor, StaticColor } from '../../foundation/token/component-tokens'
import type { CornerToken } from '../../foundation/token/keys'

/** One typography row: the five columns plus the `type` aggregate the renderer hands the Text. */
export interface SliderLabelTextTokenContract {
  /** `null` = no published family (host default face). */
  readonly font: string | null
  readonly size: number
  readonly lineHeight: number
  readonly tracking: number
  readonly weight: NonNullable<TextStyle['fontWeight']>
  /** DERIVED from exactly the five columns above. */
  readonly type: TextStyle
}

/**
 * `stop-indicator.*` (size, shape, the two color rows, trailing space) and the `.container.*`
 * per-side rows.
 */
export interface SliderStopIndicatorTokenContract {
  readonly size: number
  /** `corner.full` is container-relative (`cornerRadiusFrom`). */
  readonly shape: CornerToken | 'full'
  readonly trailingSpace: number
  /** The inactive/mixed side + the end stops. */
  readonly color: AnimatedColor
  /** The active side. */
  readonly colorSelected: AnimatedColor
}

/** `.stop-indicator.container.*` — the per-side color and its opacity row. */
export interface SliderStopContainerTokenContract {
  /** Static: composed with its opacity row through `withAlpha`. */
  readonly color: StaticColor
  readonly opacity: number
}

/** One track segment's row group (`active.track.*` adds the two corner-size rows). */
export interface SliderTrackTokenContract {
  readonly height: number
  readonly shape: CornerToken | 'full'
  readonly color: AnimatedColor
}

/** The enabled track rows; the active side adds the two corner-size rows. */
export interface SliderActiveTrackTokenContract extends SliderTrackTokenContract {
  readonly outerCorner: { readonly cornerSize: CornerToken | 'full' }
  /** The hub's `active.track.inner-corner.corner-size`: 2dp on the edge facing the handle. */
  readonly innerCorner: { readonly cornerSize: number }
}

/** One handle row group (the active side adds the leading/trailing space and padding). */
export interface SliderHandleTokenContract {
  readonly height: number
  readonly width: number
  readonly shape: CornerToken | 'full'
  readonly color: AnimatedColor
}

/** The enabled handle + the hub's active-handle geometry rows. */
export interface SliderActiveHandleTokenContract extends SliderHandleTokenContract {
  readonly leadingSpace: number
  readonly trailingSpace: number
  readonly padding: number
}

/**
 * A disabled row group: the hub's own role color plus its own opacity row, composed by the
 * renderer through `withAlpha`.
 */
export interface SliderDisabledTrackTokenContract {
  readonly color: StaticColor
  readonly opacity: number
}

/** `disabled.*`. */
export interface SliderDisabledTokenContract {
  readonly active: {
    readonly track: SliderDisabledTrackTokenContract
    readonly stopIndicator: { readonly container: { readonly color: StaticColor } }
  }
  readonly inactive: {
    readonly track: SliderDisabledTrackTokenContract
    readonly stopIndicator: { readonly container: { readonly color: StaticColor } }
  }
  readonly handle: {
    readonly color: StaticColor
    readonly opacity: number
    /** The disabled handle rests at its FULL width. */
    readonly width: number
  }
}

/**
 * Hover: only the width — `hover.handle.color` is [Deprecate per NTC update] and never applied.
 */
export interface SliderHoverTokenContract {
  readonly handle: { readonly width: number }
}

/** Focus: `focus.handle.color` is [Deprecating], so only the width is read. */
export interface SliderFocusTokenContract {
  readonly active: { readonly track: { readonly color: AnimatedColor } }
  readonly inactive: { readonly track: { readonly color: AnimatedColor } }
  readonly handle: { readonly width: number }
}

export interface SliderPressedTokenContract {
  readonly handle: { readonly color: AnimatedColor, readonly width: number }
  readonly active: { readonly track: { readonly color: AnimatedColor } }
  readonly inactive: { readonly track: { readonly color: AnimatedColor } }
}

/** One Expressive size set (`md.comp.slider.<size>`). */
export interface SliderSizeTokenContract {
  readonly active: {
    readonly track: {
      readonly height: number
      readonly shape: { readonly leading: number }
    }
    readonly handle: { readonly height: number }
  }
  readonly inactive: {
    readonly track: {
      readonly height: number
      readonly shape: { readonly trailing: number }
    }
  }
  /** Only medium/large/xlarge publish icon rows (xs/s: absent). */
  readonly icon?: { readonly padding: number, readonly size: number }
}

/** `md.comp.slider.*`: the Slider's public value contract. */
export interface SliderTokenContract {
  readonly stopIndicator: SliderStopIndicatorTokenContract
  readonly active: {
    readonly track: SliderActiveTrackTokenContract
    readonly handle: SliderActiveHandleTokenContract
    readonly stopIndicator: { readonly container: SliderStopContainerTokenContract }
  }
  readonly inactive: {
    readonly track: SliderTrackTokenContract
    readonly stopIndicator: { readonly container: SliderStopContainerTokenContract }
  }
  readonly handle: SliderHandleTokenContract
  readonly disabled: SliderDisabledTokenContract
  readonly hover: SliderHoverTokenContract
  readonly focus: SliderFocusTokenContract
  readonly pressed: SliderPressedTokenContract
  readonly valueIndicator: {
    readonly container: { readonly color: AnimatedColor }
    readonly label: {
      readonly labelText: SliderLabelTextTokenContract & { readonly color: AnimatedColor }
    }
    readonly active: { readonly bottomSpace: number }
  }
  readonly xsmall: SliderSizeTokenContract
  readonly small: SliderSizeTokenContract
  readonly medium: SliderSizeTokenContract
  readonly large: SliderSizeTokenContract
  readonly xlarge: SliderSizeTokenContract
}
