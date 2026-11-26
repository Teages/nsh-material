/**
 * Slider's inset icon layer: the slot's element on the track's min end, recoloured from the track
 * it sits on and moved to the inactive segment when the active one is too short to hold it.
 *
 * References:
 * - .agents/skills/material-design/references/components/sliders/{specs,guidelines}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Slider.kt
 */

import type { JSX, ViewStyle } from 'nsh'
import type { SliderModel } from './model'
import type { SliderIcon } from './types'

import { View } from 'nsh'
import { Icon, iconData, iconName, isIconSource } from '../../foundation/icon'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { sliderInsetEdge, sliderInsetOnInactive } from './layout'

export function SliderInsetIcon(props: { model: SliderModel }) {
  const md = useMaterialTheme()
  const m = props.model
  const row = () => m.sizeRow()
  /** The slot exists on standard, non-centered sliders of a size set with icon rows. */
  const spec = () =>
    m.props.insetIcon !== undefined
    && !m.isRange()
    && !m.centered()
    && row().insetIconSize !== undefined
      ? m.props.insetIcon
      : undefined
  /** Guidelines §Inset icon: the icon moves onto the inactive track once the value is too low. */
  const onInactive = () => sliderInsetOnInactive({
    axisLength: m.axisLength(),
    iconSize: row().insetIconSize,
    padding: row().insetIconPadding,
    fraction: m.frac0(),
    gap: m.gapPx(),
  })
  const edge = () => sliderInsetEdge({
    vertical: m.vertical(),
    minAtTop: m.minAtTop(),
    onInactive: onInactive(),
    padding: row().insetIconPadding,
  })
  const box = (): ViewStyle => ({
    pointerEvents: 'none',
    position: 'absolute',
    ...(m.vertical()
      ? {
          left: 0,
          right: 0,
          alignItems: 'center',
          ...edge(),
        }
      : {
          top: m.trackTop(),
          height: row().track,
          justifyContent: 'center',
          ...edge(),
        }),
  })
  // NOTE: the inset icon has no hub color row — it sits on the active track, so it reads
  // on-primary from sys, and on-secondary-container once it moves onto the inactive segment.
  const render = (icon: SliderIcon | undefined): JSX.Element | null => {
    if (icon === undefined)
      return null
    const size = row().insetIconSize ?? 24
    const color = onInactive()
      ? md.sys.color.onSecondaryContainer()
      : md.sys.color.onPrimary()
    return isIconSource(icon)
      ? <Icon name={iconName(icon)} icon={iconData(icon)} size={size} color={color} />
      : icon
  }
  return (
    <If when={!m.trackSlotted() && spec() !== undefined}>
      <View style={box()}>
        {render(spec())}
      </View>
    </If>
  )
}
