/**
 * The shared 12h period selector: a 1dp-outlined column (or landscape row) of two `role="radio"`
 * halves, reused by the dial display row and the scroll field with their own geometry and rows.
 *
 * References:
 * - .agents/skills/material-design/references/components/time-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {TimePicker,TimePickerDialog,ScrollField}.kt, tokens/{TimePicker,TimeInput}Tokens.kt
 */

import type { TextStyle } from 'nsh'
import type { AmPm } from '../../foundation/time'
import type { StaticColor } from '../../foundation/token/component-tokens'
import type { CornerToken } from '../../foundation/token/keys'

import { Text, View } from 'nsh'
import { createRipple } from '../../foundation/ripple'
import { blend, hitSlopForTarget, withAlpha } from '../../foundation/style'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { cornerRadiusFrom, stateLayerOpacityFrom } from '../../foundation/token/read'
import { DISABLED_CONTENT_OPACITY, DISABLED_OUTLINE_OPACITY } from './constants'

export interface PeriodSelectorColors {
  selectedContainer: StaticColor
  unselectedContainer: StaticColor | null
  selectedLabel: StaticColor
  unselectedLabel: StaticColor
  outline: StaticColor
}

/** md.comp.time-(input|picker).period-selector: a 1dp-outlined column of two `role="radio"` halves. */
export function PeriodSelector(props: {
  value: () => AmPm
  onSelect: (next: AmPm) => void
  disabled?: boolean
  width: number
  height: number
  shape: CornerToken | 'full'
  colors: PeriodSelectorColors
  labelType: () => TextStyle
  outlineWidth?: number
  testID?: string
  accessibilityLabel?: string
  startGap?: number
  /** The landscape form: the two halves SIDE BY SIDE in the 216×38 row. */
  horizontal?: boolean
}) {
  const md = useMaterialTheme()
  const ripples: Record<AmPm, ReturnType<typeof createRipple>> = {
    AM: createRipple(),
    PM: createRipple(),
  }
  const radius = () => cornerRadiusFrom(md, props.shape, props.height)
  const halfWidth = () => props.width / 2
  const outline = () =>
    props.disabled
      ? withAlpha(props.colors.outline, DISABLED_OUTLINE_OPACITY)
      : props.colors.outline

  const renderHalf = (half: AmPm) => {
    const selected = () => props.value() === half
    const container = () => (selected()
      ? props.colors.selectedContainer
      : props.colors.unselectedContainer)
    const layer = () => (selected()
      ? props.colors.selectedLabel
      : props.colors.unselectedLabel)
    const layerBackground = (alpha: number) => {
      const fill = container()
      return fill === null
        ? withAlpha(layer(), alpha)
        : blend(fill, layer(), alpha)
    }
    const labelColor = () =>
      props.disabled
        ? withAlpha(props.colors.unselectedLabel, DISABLED_CONTENT_OPACITY)
        : selected()
          ? props.colors.selectedLabel
          : props.colors.unselectedLabel
    const ripple = ripples[half]
    /** The press feedback's one layer: this half's label at the pressed rate. */
    const inkLayer = () => ({
      color: layer(),
      opacity: stateLayerOpacityFrom(md, 'pressed'),
    })
    return (
      <View
        role="radio"
        disabled={props.disabled}
        accessibilityState={{
          checked: selected(),
          disabled: props.disabled,
        }}
        accessibilityLabel={half}
        hitSlop={hitSlopForTarget(
          props.horizontal
            ? halfWidth()
            : props.width,
          props.horizontal
            ? props.height
            : props.height / 2,
        )}
        onPress={
          props.disabled
            ? undefined
            : ripple.wrapOnPress(() => {
                if (!selected())
                  props.onSelect(half)
              })
        }
        testID={props.testID
          ? `${props.testID}-${half}`
          : undefined}
        onTouchStart={(e) => {
          if (!props.disabled)
            ripple.touchProps.onTouchStart(e)
        }}
        onPressDown={(e) => {
          if (!props.disabled)
            ripple.touchProps.onPressDown(e)
        }}
        onPressUp={ripple.touchProps.onPressUp}
        onLayout={ripple.touchProps.onLayout}
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: container() ?? undefined,
        }}
        hoverStyle={
          props.disabled
            ? undefined
            : {
                backgroundColor: layerBackground(stateLayerOpacityFrom(md, 'hover')),
              }
        }
        // The dial-mode selector is a pressable control, not the input's text: its
        // layer follows `focus-visible:`, so the focus a press leaves behind draws none.
        focusVisibleStyle={
          props.disabled
            ? undefined
            : {
                backgroundColor: layerBackground(stateLayerOpacityFrom(md, 'focus')),
              }
        }
      >
        {ripple.ink(inkLayer())}
        <Text style={[
          props.labelType(),
          {
            color: labelColor(),
          },
        ]}
        >{half}
        </Text>
      </View>
    )
  }

  return (
    <View
      testID={props.testID}
      role="group"
      accessibilityLabel={props.accessibilityLabel ?? 'AM or PM'}
      style={{
        width: props.width,
        height: props.height,
        borderRadius: radius(),
        borderWidth: props.outlineWidth ?? 1,
        borderColor: outline(),
        // The vertical form sits beside the fields; the horizontal form is stacked below.
        marginLeft: props.horizontal
          ? 0
          : props.startGap ?? 0,
        flexDirection: props.horizontal
          ? 'row'
          : 'column',
        overflow: 'hidden',
      }}
    >
      {renderHalf('AM')}
      <View style={{
        width: props.horizontal
          ? props.outlineWidth ?? 1
          : undefined,
        height: props.horizontal
          ? undefined
          : props.outlineWidth ?? 1,
        alignSelf: props.horizontal
          ? 'stretch'
          : undefined,
        backgroundColor: outline(),
      }}
      />
      {renderHalf('PM')}
    </View>
  )
}
