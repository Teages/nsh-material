/**
 * The host's placement: the lane's anchoring box and a row's width rule. Flags in, style objects
 * out.
 *
 * References:
 * - .agents/skills/material-design/references/components/snackbar/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Snackbar.kt,SnackbarHost.kt}
 */

import type { ViewStyle } from 'nsh'
import { SNACKBAR_EDGE_MARGIN, SNACKBAR_MAX_WIDTH } from '../snackbar/placement'

export const SNACKBAR_STACK_GAP = 8

/** The lane's anchoring box: the fixed inset from the parent's edges, aligned by the fill rule. */
export function snackbarHostLaneStyle(fill: boolean): ViewStyle {
  return {
    position: 'absolute',
    bottom: SNACKBAR_EDGE_MARGIN,
    left: SNACKBAR_EDGE_MARGIN,
    right: SNACKBAR_EDGE_MARGIN,
    zIndex: 50,
    flexDirection: 'column',
    rowGap: SNACKBAR_STACK_GAP,
    alignItems: fill
      ? 'stretch'
      : 'flex-start',
  }
}

/**
 * The exiting rows' box: a DEPARTING row leaves the lane's flow and overlays the live pill's band,
 * so an exit can never lift the row that replaces it (androidx's FadeInFadeOutWithScale draws both
 * items in one Box). It inherits the lane's width, stack gap and fill rule and takes no press: the
 * departing pill is drawn UNDER the live one and keeps no tap (`pointerEvents: none` here, its
 * controls `focusable={false}`, and the container hidden from assistive technologies).
 */
export function snackbarHostExitOverlayStyle(fill: boolean): ViewStyle {
  return {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'column',
    rowGap: SNACKBAR_STACK_GAP,
    alignItems: fill
      ? 'stretch'
      : 'flex-start',
    pointerEvents: 'none',
  }
}

/** A row's own box: the ContainerMaxWidth cap and the fill/hug width rule. */
export function snackbarHostEntryBoxStyle(fill: boolean): ViewStyle {
  return {
    maxWidth: SNACKBAR_MAX_WIDTH,
    flexShrink: 1,
    alignSelf: fill
      ? 'stretch'
      : 'flex-start',
    width: fill
      ? '100%'
      : 'fit-content',
  }
}
