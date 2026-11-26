/**
 * A host row's pointer layer: the swipe that dismisses it — the commit test, the settle-back
 * spring and the off-screen exit it reports.
 *
 * References:
 * - .agents/skills/material-design/references/components/snackbar/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Snackbar.kt,SnackbarHost.kt}
 */

import type { PanEvent } from 'nsh'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { SnackbarHostEntryModel } from './entry-model'

import { exitOverlayFrom, springPresetFrom, springTo, timingTo } from '../../foundation/motion'
import { snackbarSwipeTarget } from './geometry'

export function createSnackbarHostEntryGesture(model: SnackbarHostEntryModel, md: BaseTheme) {
  /**
   * Release of a swipe. Thresholds are engineering approximations (./motion — no
   * spec numbers): a fling past SWIPE_DISMISS_VELOCITY or a drag past
   * SWIPE_DISMISS_DISTANCE commits; a short/cancelled drag springs back.
   */
  const panEnd = (e: PanEvent) => {
    if (model.reported())
      return
    const settle = () => springTo(model.x, 0, {
      ...springPresetFrom(md, 'defaultSpatial'),
      velocity: e.velocity.x,
    })
    if (e.cancelled)
      return settle()
    const target = snackbarSwipeTarget({
      velocity: e.velocity.x,
      at: e.value?.x ?? 0,
      width: model.rowWidth(),
    })
    if (target == null)
      return settle()
    model.claimReport()
    const entry = model.snapshot()
    void (async () => {
      await timingTo(model.x, target, exitOverlayFrom(md))
      model.report(entry, true)
    })()
  }

  return { panEnd }
}

export type SnackbarHostEntryGesture = ReturnType<typeof createSnackbarHostEntryGesture>
