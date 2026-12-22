/**
 * A segment's leading slot: the resident check that springs in on select, sharing one slot with a
 * leading icon.
 *
 * References:
 * - .agents/skills/material-design/references/components/segmented-buttons/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/SegmentedButton.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   OutlinedSegmentedButtonTokens.kt
 */

import type { JSX } from 'nsh'

import { createAnimatedValue, effect, View } from 'nsh'
import { InternalGlyph } from '../../foundation/internal-glyph'
import { exitOverlayFrom, springPresetFrom, springTo, timingTo } from '../../foundation/motion'
import { useMaterialTheme } from '../../foundation/token/material-theme'

/**
 * A segment's leading slot: the check is resident and springs in on select,
 * fading out on deselect. With a leading `icon` the two share one slot.
 */
export function SegmentedButtonSegmentLead(props: {
  selected: boolean
  iconSize: number
  icon?: JSX.Element | null
  checkColor: string
  disabled: boolean
  disabledOpacity: number
}) {
  const md = useMaterialTheme()
  const checkScale = createAnimatedValue(props.selected ? 1 : 0)
  const checkOpacity = createAnimatedValue(props.selected ? 1 : 0)
  effect(() => {
    if (props.selected) {
      void springTo(checkScale, 1, springPresetFrom(md, 'fastEffects'))
      checkOpacity.spring(1, springPresetFrom(md, 'fastEffects'))
    }
    else {
      void timingTo(checkScale, 0, exitOverlayFrom(md))
      checkOpacity.timing(0, exitOverlayFrom(md))
    }
  })
  return props.icon
    ? (
        <View
          style={{
            position: 'relative',
            minWidth: props.iconSize,
            minHeight: props.iconSize,
            flexShrink: 0,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <If when={!props.selected}>
            {props.disabled
              ? (
                  <View style={{ opacity: props.disabledOpacity }}>{props.icon}</View>
                )
              : (
                  props.icon
                )}
          </If>
          <View
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: checkOpacity,
              transform: [
                { scale: checkScale },
              ],
            }}
          >
            <InternalGlyph name="check" size={props.iconSize} color={props.checkColor} />
          </View>
        </View>
      )
    : (
        <If when={props.selected}>
          <View style={{
            opacity: checkOpacity,
            transform: [
              { scale: checkScale },
            ],
          }}
          >
            <InternalGlyph name="check" size={props.iconSize} color={props.checkColor} />
          </View>
        </If>
      )
}
