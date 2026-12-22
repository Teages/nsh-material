/**
 * The Slider's public surface types: the props, the `thumb`/`track` slot state and the two ends.
 *
 * References:
 * - .agents/skills/material-design/references/components/sliders/{specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Slider.kt
 */

import type { JSX } from 'nsh'
import type { IconSlot } from '../../foundation/icon-slot'
import type { AnimatedColor } from '../../foundation/token/component-tokens'

/** The Expressive size sets: xs 16dp track (default), s 24, m 40, l 56, xl 96. */
export type SliderSize = 'xs' | 's' | 'm' | 'l' | 'xl'

/** An inset icon slot: an element rendered as it is, or a constructor the slider mounts with its reactive size and colour. */
export type SliderIcon = IconSlot

/** Layout axis (hub "Orientation"; androidx `state.orientation`). */
export type SliderOrientation = 'horizontal' | 'vertical'

/** Which end a gesture or the keyboard drives: 0 = `value`, 1 = `value2`. */
export type SliderEnd = 0 | 1

/** What a `thumb`/`track` slot receives: androidx SliderState's surface as live data. */
export interface SliderState {
  /** The first end's value (single mode: THE value). */
  value: number
  /** The second end's value in range mode; undefined otherwise. */
  value2: number | undefined
  /** The handle's fraction along the track, 0..1 (per handle in a range; `track` gets slot 0's). */
  fraction: number
  /** A drag is in flight (androidx isDragging). */
  dragged: boolean
  /**
   * Whether the thumb has focus, from the keyboard or the pointer; nsh exposes no
   * focus-visible flag to JS (drives the default bar's narrowing; androidx keeps
   * isFocused internal).
   */
  focused: boolean
  disabled: boolean
  orientation: SliderOrientation
  /** The active track's thickness for the size row (`active.track.height`; 16 for xs). */
  trackHeight: number
  /** The inactive track's thickness (`inactive.track.height`; 16 for xs). */
  inactiveTrackHeight: number
  /**
   * The gap in px a custom track keeps clear each side of the thumb centre: half the thumb's
   * MEASURED extent along the track plus `handleGap` (androidx's ThumbTrackGapSize + half the
   * thumb). With no `thumb` slot, or before the slot is measured, it falls back to half the
   * active handle width + `handleGap`.
   */
  handleWidth: number
  /** `active.handle.leading-space`: the gap token each side of the thumb (6dp). */
  handleGap: number
  /** The track's outer corner radii: `active.track.shape.leading` and `inactive.track.shape.trailing`. */
  trackCorner: { leading: number, trailing: number }
  /** The end-stop dot drawn at the inactive track's ends. */
  stopIndicator: {
    /** `stop-indicator.size` (4dp). */
    size: number
    /** `stop-indicator.trailing-space` (4dp). */
    trailingSpace: number
    /** The end-stop colour for the current state. */
    color: AnimatedColor
  }
  /** The active track's fill for the current state (interaction and disabled resolved). */
  activeTrackColor: AnimatedColor
  /** The inactive track's fill for the current state (interaction and disabled resolved). */
  inactiveTrackColor: AnimatedColor
  /** The end stops' colour for the current state (`stop-indicator.color`). */
  endStopColor: AnimatedColor
}

export interface SliderProps {
  /** The value (the source of truth; a seek only reports). Range mode: the FIRST end. */
  value: number
  /** The second end — its presence turns on range mode. Slots may cross; the track sorts them. */
  value2?: number
  /** Lowest value (default 0). */
  min?: number
  /** Highest value (default 100). */
  max?: number
  /** Value granularity (default 1): values snap onto the grid measured from `min` — the stops grid. */
  step?: number
  /** Called continuously while a drag or tap moves the value (single mode). */
  onChange?: (next: number) => void
  /** Range mode's callback: both slots in slot order `[value, value2]` (not sorted). */
  onChangeRange?: (next: [number, number]) => void
  /** Shows the value indicator above the active handle while dragging (hub "Value Indicator"). */
  labeled?: boolean
  /** Expressive size: xs 16dp track (default), s 24, m 40, l 56, xl 96. */
  size?: SliderSize
  /** One 4dp indicator per step-grid value; the trailing end stop is part of the track, not this. */
  stops?: boolean
  /** Inset icon (sizes m/l/xl, standard sliders): a constructor recoloured from the track, or an element. */
  insetIcon?: SliderIcon
  /** The fill grows from the track's midpoint (single mode): for ranges that straddle zero. */
  centered?: boolean
  /** Layout axis (default "horizontal"); vertical applies to standard sliders only. */
  orientation?: SliderOrientation
  /** Vertical direction: false (default) is the hub's zero-at-the-bottom; true is androidx's top-min. */
  topToBottom?: boolean
  /**
   * The thumb slot: replaces the default bar while the anchor positioning stays the component's.
   * The slot owns that thumb's whole drawing, its keyboard focus ring included: M3 specs a ring
   * for the default handle only, so the component paints none inside the slot, single and range
   * mode alike. Range mode renders the slot beside the thumb's a11y stop, not inside it, so
   * `state.focused` is its only focus channel there, and a pointer focus reads the same as a
   * keyboard one (nsh exposes no JS focus-visible signal); single mode's slot sits under the
   * root's `group/md-slider`, where `group-focus-visible/md-slider:` still gates a keyboard-only
   * ring.
   */
  thumb?: (state: SliderState) => JSX.Element
  /** The track slot: replaces the whole default track layer; the element fills the root's box. */
  track?: (state: SliderState) => JSX.Element
  /** Shows the disabled colors and takes no touches or keys. */
  disabled?: boolean
  /** Screen-reader name; defaults to "Slider" (the track draws no text — pass the adjacent label). */
  accessibilityLabel?: string
  /** On the track container (the drag/press host). */
  testID?: string
  /** Layout-only classes; visual overrides go through `style`, which merges last. */
  class?: string
  /** Style passthrough for the track container. */
  style?: any
}
