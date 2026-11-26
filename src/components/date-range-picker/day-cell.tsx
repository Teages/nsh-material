/**
 * The range grid's day cell: one day's press host with its endpoint circle, in-range band and today
 * ring, named for screen readers by its full date and its part in the range.
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/accessibility.md
 *   (§Screen reader verbalizations)
 * - .agents/skills/material-implementation/source/androidx-material3/{DateRangePicker,DatePicker}.kt
 */

import type { ViewRef } from 'nsh'
import type { DateRangePickerTokenContract } from './tokens'

import { Text, View } from 'nsh'
import { formatLongISO, isSelectableISO } from '../../foundation/calendar'
import { createRipple } from '../../foundation/ripple'
import { hitSlopForTarget, springTransition, stateLayerBackground } from '../../foundation/style'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { bezierFrom, cornerRadiusFrom, springFrom } from '../../foundation/token/read'
import { dateRangePickerColors, IS_ANDROID } from './data'
import { DATE_RANGE_PICKER_TOKEN_NAME, DATE_RANGE_PICKER_TOKENS } from './tokens'

/**
 * One day cell: the press host (ripple, state layers, disabled gating) and its selection visuals.
 *
 * NOTE: a component, not an inline render, so its ripple instance survives a parent re-evaluation — a
 * fresh ripple per selection change would cut a running ink mid-press.
 */
export function DayCell(props: {
  /** The cell's local ISO date (normalized upstream, static per cell). */
  iso: string
  /** The day number shown. */
  day: number
  /** Today as a local ISO string (the picker's mount-time today). */
  today: string
  start?: string
  end?: string
  min?: string
  max?: string
  disabledDates?: string[]
  /** One Tab stop per grid: only the grid's active day is keyboard-focusable. */
  tabStop?: boolean
  ref?: (node: ViewRef) => void
  onFocus?: () => void
  onBlur?: () => void
  /** The range state machine's accept path (DateRangePicker.pressDay). */
  onSelect: (iso: string) => void
  testID?: string
}) {
  const ripple = createRipple()
  const md = useMaterialTheme()
  const tokens = useCompTokens<DateRangePickerTokenContract>(
    DATE_RANGE_PICKER_TOKEN_NAME,
    DATE_RANGE_PICKER_TOKENS,
  )

  const cellSize = () => tokens.date.container.width()
  const cellHeight = () => tokens.date.container.height()

  // 48dp target, vertical only: a symmetric slop would push into the flush neighbors.
  const verticalSlop = (): { top: number, bottom: number } | undefined => {
    const v = hitSlopForTarget(cellSize(), cellHeight())
    return v === undefined
      ? undefined
      : { top: v, bottom: v }
  }

  const startHit = () => props.iso === props.start
  const endHit = () => props.iso === props.end
  const band = () => !startHit() && !endHit() && props.start !== undefined && props.end !== undefined && props.iso > props.start! && props.iso < props.end!
  const enabled = () => isSelectableISO(props.iso, props.min, props.max, props.disabledDates)

  const colors = () =>
    dateRangePickerColors(
      {
        selected: startHit() || endHit(),
        inRange: band(),
        today: props.iso === props.today,
        disabled: !enabled(),
      },
      tokens,
    )

  /** The press feedback's one layer: the cell's pressed row. */
  const inkLayer = () => ({
    color: colors().layer,
    opacity: tokens.date.pressed.stateLayer.opacity(),
  })

  /** The spoken name: the long date, the range role and ", today" (androidx's dayContentDescription). */
  const label = () => {
    const s = startHit()
    const e = endHit()
    const hint = s
      ? e
        ? 'selected range start and end'
        : 'start of selected range'
      : e
        ? 'end of selected range'
        : band()
          ? 'in selected range'
          : undefined
    const todaySuffix = props.iso === props.today
      ? ', today'
      : ''
    return hint === undefined
      ? `${formatLongISO(props.iso)}${todaySuffix}`
      : `${formatLongISO(props.iso)}, ${hint}${todaySuffix}`
  }

  // The today ring draws on band and disabled cells too (androidx: today && !selected).
  const outlineColor = () => colors().outline

  return (
    <View
      // TODO(nsh): a ref that is not a function is written back into read-only `props` — remove when fixed.
      ref={node => props.ref?.(node)}
      role="button"
      focusable={props.tabStop}
      onFocus={props.onFocus}
      onBlur={props.onBlur}
      disabled={!enabled()}
      onPress={enabled()
        ? () => props.onSelect(props.iso)
        : undefined}
      accessibilityLabel={label()}
      accessibilityState={{ selected: startHit() || endHit(), disabled: !enabled() }}
      hitSlop={verticalSlop()}
      testID={props.testID}
      onTouchStart={(e) => {
        if (enabled())
          ripple.touchProps.onTouchStart(e)
      }}
      onPressDown={(e) => {
        if (enabled())
          ripple.touchProps.onPressDown(e)
      }}
      onPressUp={ripple.touchProps.onPressUp}
      onLayout={ripple.touchProps.onLayout}
      android={ripple.android(inkLayer())}
      style={[
        {
          width: cellSize(),
          height: cellHeight(),
          alignItems: 'center',
          justifyContent: 'center',
          // Band cells clip square so the per-cell band tiles seamlessly; every other cell is the circle.
          borderRadius: band()
            ? 0
            : cornerRadiusFrom(md, tokens.date.container.shape(), cellSize()),
          backgroundColor: colors().container ?? undefined,
          borderWidth:
            outlineColor() !== null
              ? tokens.date.today.container.outline.width()
              : 0,
          borderColor: outlineColor() ?? undefined,
          transitionProperty: 'backgroundColor, borderColor',
          ...springTransition(springFrom(md, 'defaultEffects'), bezierFrom(md, 'standard')),
          overflow: 'hidden',
        },
      ]}
      hoverStyle={{
        backgroundColor: stateLayerBackground(
          colors().container,
          colors().layer,
          tokens.date.hover.stateLayer.opacity(),
        ),
      }}
      focusStyle={{
        backgroundColor: stateLayerBackground(
          colors().container,
          colors().layer,
          tokens.date.focus.stateLayer.opacity(),
        ),
      }}
    >
      {IS_ANDROID
        ? null
        : ripple.ink(inkLayer())}
      <Text style={[
        tokens.date.labelText.type(),
        { color: colors().label },
      ]}
      >
        {props.day}
      </Text>
    </View>
  )
}
