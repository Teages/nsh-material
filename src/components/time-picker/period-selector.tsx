/**
 * The shared 12h period selector: a column (or landscape row) of two `role="radio"` halves,
 * reused by the dial display row and the scroll field with their own geometry and rows. It draws
 * NO outline: androidx TimePicker.kt (`periodSelectorBorderColor`) — "the AM/PM toggle no longer
 * renders a border", and the hub's `md.comp.time-pickers` set publishes no outline row. A caller
 * with a published outline row opts in through `outlineWidth`.
 *
 * References:
 * - .agents/skills/material-design/references/components/time-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {TimePicker,TimePickerDialog,ScrollField}.kt, tokens/{TimePicker,TimeInput}Tokens.kt
 */

import type { TextStyle, ViewStyle } from 'nsh'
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

/** md.comp.time-(input|picker).period-selector: a column of two `role="radio"` halves. */
export function PeriodSelector(props: {
  value: () => AmPm
  onSelect: (next: AmPm) => void
  disabled?: boolean
  width: number
  height: number
  shape: CornerToken | 'full'
  colors: PeriodSelectorColors
  labelType: () => TextStyle
  /**
   * An opt-in outline around the selector and between its halves (a published `outline.width` row,
   * as the input picker's 1dp). Omitted or `0`: no border, no divider — the default.
   */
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
  const outlineWidth = () => props.outlineWidth ?? 0
  const innerRadius = () => Math.max(0, radius() - outlineWidth())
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
    /** The outer edge of this half rounds with the selector (minus its border). */
    const corners = (): ViewStyle => props.horizontal
      ? half === 'AM'
        ? {
            borderTopLeftRadius: innerRadius(),
            borderBottomLeftRadius: innerRadius(),
          }
        : {
            borderTopRightRadius: innerRadius(),
            borderBottomRightRadius: innerRadius(),
          }
      : half === 'AM'
        ? {
            borderTopLeftRadius: innerRadius(),
            borderTopRightRadius: innerRadius(),
          }
        : {
            borderBottomLeftRadius: innerRadius(),
            borderBottomRightRadius: innerRadius(),
          }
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
          ...corners(),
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
        {ripple.ink(inkLayer(), {
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          overflow: 'hidden',
          pointerEvents: 'none',
          ...corners(),
        })}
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
      role="radiogroup"
      accessibilityLabel={props.accessibilityLabel ?? 'AM or PM'}
      style={{
        width: props.width,
        height: props.height,
        borderRadius: radius(),
        borderWidth: outlineWidth(),
        borderColor: outline(),
        // The vertical form sits beside the fields; the horizontal form is stacked below.
        marginLeft: props.horizontal
          ? 0
          : props.startGap ?? 0,
        flexDirection: props.horizontal
          ? 'row'
          : 'column',
      }}
    >
      {renderHalf('AM')}
      {/* The divider between the halves is the outline's own; none without an outline. */}
      {outlineWidth() > 0
        ? (
            <View style={{
              width: props.horizontal
                ? outlineWidth()
                : undefined,
              height: props.horizontal
                ? undefined
                : outlineWidth(),
              alignSelf: props.horizontal
                ? 'stretch'
                : undefined,
              backgroundColor: outline(),
            }}
            />
          )
        : null}
      {renderHalf('PM')}
    </View>
  )
}
