/**
 * The group's projected keyboard-focus ring, drawn outside the row's clip on the focused segment's
 * measured shell.
 *
 * References:
 * - .agents/skills/material-design/references/components/segmented-buttons/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/SegmentedButton.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   OutlinedSegmentedButtonTokens.kt
 */

import type { JSX } from 'nsh'

import type { SegmentedButtonModel } from './model'

import { View } from 'nsh'
import { segmentRingStyle } from './layout'

/**
 * The ring on the focused segment's measured shell, outside the row's clip. A
 * projected frame cannot carry `focusVisibleStyle`, so the row's `onFocus`
 * signal stands in for the keyboard gate.
 *
 * NOTE: the segment cannot draw this ring itself. The group sets `overflow: hidden`
 * (it rounds the ends), and the engine draws an outward ring that a clipping ancestor
 * would cut INSIDE the view (nsh-core `focus_ring.rs`), while the spec rings the
 * focused segment from outside (2dp out).
 *
 * KNOWN_ISSUES: nsh exposes no JS focus-visible event/flag, so a pointer focus on a
 * segment paints the projected ring too. The projected ring is a sibling outside the
 * group's overflow clip, so focusVisibleStyle and group-focus-visible/ cannot reach it;
 * it is driven by the segment's onFocus signal.
 */
export function segmentedButtonFocusRing(model: SegmentedButtonModel): JSX.Element | null {
  const index = model.keyFocus()
  if (index < 0 || index !== model.active())
    return null
  const frame = model.frames()[index]
  if (frame === undefined)
    return null
  const indicator = model.focusIndicator()
  if (indicator.outlineWidth == null)
    return null
  return (
    <View
      testID={model.props.testID
        ? `${model.props.testID}-focus-ring`
        : 'segmented-focus-ring'}
      // eslint-disable-next-line no-restricted-syntax -- the measured ring shell is no focus stop, so it paints from the row's `onFocus` signal
      style={segmentRingStyle({
        frame,
        stroke: model.metrics().outlineWidth,
        height: model.metrics().height,
        radius: model.metrics().radius,
        at: index,
        count: model.count(),
        indicator,
      })}
    />
  )
}
