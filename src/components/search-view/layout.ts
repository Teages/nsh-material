/**
 * SearchView's pure placement math: the action target, the header rows, the docked popup's frame and
 * stage, the scrim and the results scroll. Numbers in, boxes out.
 *
 * References:
 * - .agents/skills/material-design/references/components/search/{specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/SearchBar.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/{SearchView,Scrim}Tokens.kt
 */

import type { ViewStyle } from 'nsh'
import type { AnimatedColor } from '../../foundation/token/component-tokens'

const TARGET = 48

const DOCKED_WIDTH_MIN = 360
const DOCKED_WIDTH_MAX = 720

/**
 * The docked stage's minimum top clearance. The header pill's focus ring is
 * 3dp thick, 2dp outside the pill: 5dp of ring extends above the pill, so a
 * zero web safe-area inset would clip its top edge against the viewport.
 */
export const SEARCH_DOCKED_MIN_TOP_INSET = 8

// NOTE: The search-view set only gives a divider colour. Use Divider’s 1dp thickness because nsh has no hairline unit.
const DIVIDER_THICKNESS = 1

/** The full-bleed box every surface layer starts from. */
export function searchFillBox(): ViewStyle {
  return {
    position: 'absolute',
    left: 0,
    top: 0,
    right: 0,
    bottom: 0,
  }
}

/** A header action's 48dp target, clipped so the ripple's corner-reaching ink stays out of layout. */
export function searchActionTargetBox(): ViewStyle {
  return {
    width: TARGET,
    height: TARGET,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: TARGET / 2,
    // NOTE: The ripple’s corner-reaching ink exceeds the target, so clip it to keep it out of layout.
    overflow: 'hidden',
  }
}

/** The caller's `trailing` element's 48dp slot (no ripple, so no clip). */
export function searchTrailingSlotBox(): ViewStyle {
  return {
    width: TARGET,
    height: TARGET,
    alignItems: 'center',
    justifyContent: 'center',
  }
}

export function searchDividerBox(color: AnimatedColor): ViewStyle {
  return {
    height: DIVIDER_THICKNESS,
    backgroundColor: color,
    flexShrink: 0,
  }
}

/** The divided header's flat row: the back affordance, the field and the trailing slot. */
export function searchHeaderRowBox(input: {
  height: number
  leadingSpace: number
  trailingSpace: number
}): ViewStyle {
  return {
    height: input.height,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: input.leadingSpace,
    paddingRight: input.trailingSpace,
  }
}

/** The embedded bar's own margins: the docked popup's full width, or the full-screen insets. */
export function searchContainedHeaderBox(input: {
  docked: boolean
  leadingMargin: number
  trailingMargin: number
  leadingSpace: number
  trailingSpace: number
  height: number
  radius: number
}): ViewStyle {
  return input.docked
    ? {
        marginLeft: 0,
        marginRight: 0,
        paddingLeft: input.leadingSpace,
        paddingRight: input.trailingSpace,
        borderRadius: input.radius,
      }
    : {
        marginLeft: input.leadingMargin,
        marginRight: input.trailingMargin,
        paddingLeft: input.leadingSpace,
        paddingRight: input.trailingSpace,
        height: input.height,
      }
}

/** The docked popup's 360–720dp column. */
export function searchDockedColumnBox(): ViewStyle {
  return {
    width: '100%',
    maxWidth: DOCKED_WIDTH_MAX,
    minWidth: DOCKED_WIDTH_MIN,
    flexDirection: 'column',
  }
}

/** The popup's outer frame: the shadow-bearing box the inner clip sits in. */
export function searchDockedFrameBox(input: {
  radius: number
  color: AnimatedColor
  shadow: ViewStyle
  minHeight: number
  maxHeight: number
}): ViewStyle {
  return {
    borderRadius: input.radius,
    backgroundColor: input.color,
    ...input.shadow,
    minHeight: input.minHeight,
    maxHeight: input.maxHeight,
    flexDirection: 'column',
  }
}

/** The inner frame that clips the result rows without cutting the outer frame's shadow. */
export function searchDockedClipBox(radius: number): ViewStyle {
  return {
    flexShrink: 1,
    borderRadius: radius,
    overflow: 'hidden',
    flexDirection: 'column',
  }
}

export function searchScrimBox(color: string): ViewStyle {
  return {
    ...searchFillBox(),
    backgroundColor: color,
  }
}

/** The transparent stage the popup column is centred in; only its children take presses. */
export function searchDockedStageBox(topInset: number): ViewStyle {
  return {
    ...searchFillBox(),
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'center',
    paddingTop: topInset,
    // NOTE: The transparent stage would intercept taps meant for the backdrop. Only popup children take presses.
    pointerEvents: 'box-none',
  }
}

/** The results scroll: the full-screen surface fills, the docked popup lets its content size it. */
export function searchResultsScrollBox(fill: boolean): ViewStyle {
  // NOTE: A zero flex basis pins the docked popup at its minimum height. Let its content size the scroll area.
  return fill
    ? { flex: 1 }
    : { flexShrink: 1 }
}
