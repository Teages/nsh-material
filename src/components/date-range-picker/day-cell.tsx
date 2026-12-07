/**
 * The range grid's day cell: one day's press host with its endpoint circle, in-range band and today
 * ring, named for screen readers by its full date and its part in the range.
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/accessibility.md
 *   (§Screen reader verbalizations)
 * - .agents/skills/material-implementation/source/androidx-material3/{DateRangePicker,DatePicker}.kt
 */

import type { ViewRef, ViewStyle } from 'nsh'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { DateRangePickerTokenContract } from './tokens'

import { computed, Text, View } from 'nsh'
import { formatLongISO, isSelectableISO } from '../../foundation/calendar'
import { createRipple } from '../../foundation/ripple'
import { springTransition, stateLayerBackground } from '../../foundation/style'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { bezierFrom, cornerRadiusFrom, springFrom } from '../../foundation/token/read'
import { dateRangePickerColors } from './data'
import { DATE_RANGE_PICKER_TOKEN_NAME, DATE_RANGE_PICKER_TOKENS } from './tokens'

/**
 * The cell's focus ring: the sys `focusIndicator` thickness and outer offset, in `secondary`.
 *
 * NOTE: no date-range-picker `focus.indicator` row exists; the ring reads the sys rows. No
 * `outlineStyle` either: the projected circle is no focus stop, so the ring follows the 48dp
 * box's `focus-visible` through the `group-focus-visible/md-range-day:` class, and its resting
 * `outline-none` is the one switch: the inline width, colour and offset paint only while a class
 * says the outline is solid.
 */
function rangeDayFocusRing(md: BaseTheme): ViewStyle | null {
  const thickness = md.sys.state.focusIndicator.thickness()
  const offset = md.sys.state.focusIndicator.outerOffset()
  if (thickness === null || offset === null)
    return null
  return {
    outlineWidth: thickness,
    outlineColor: md.sys.color.secondary(),
    outlineOffset: offset,
  }
}

/**
 * One day cell: the 48dp press host (the grid's box) around its 40dp container circle, with the
 * selection visuals, ripple and state layers.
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
  /** The grid's cell box (the 48dp accessibility size the container circle is centred in). */
  boxWidth: number
  boxHeight: number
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

  const startHit = computed(() => props.iso === props.start)
  const endHit = computed(() => props.iso === props.end)
  const band = computed(() => !startHit() && !endHit() && props.start !== undefined
    && props.end !== undefined && props.iso > props.start && props.iso < props.end)
  const enabled = computed(() => isSelectableISO(props.iso, props.min, props.max, props.disabledDates))

  /** The ring's inline rows; null when the sys rows are unset or the day is disabled. */
  const ring = () => (enabled()
    ? rangeDayFocusRing(md)
    : null)

  const colors = computed(() =>
    dateRangePickerColors(
      {
        selected: startHit() || endHit(),
        inRange: band(),
        today: props.iso === props.today,
        disabled: !enabled(),
      },
      tokens,
    ))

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
      onFocus={() => props.onFocus?.()}
      onBlur={() => props.onBlur?.()}
      disabled={!enabled()}
      onPress={enabled()
        ? ripple.wrapOnPress(() => props.onSelect(props.iso))
        : undefined}
      accessibilityLabel={label()}
      accessibilityState={{ selected: startHit() || endHit(), disabled: !enabled() }}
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
      // The 48dp box is the Tab stop; the 40dp circle inside it draws the ring and the focus
      // layer, so the box names the group they follow.
      class="group/md-range-day"
      style={{
        width: props.boxWidth,
        height: props.boxHeight,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <View
        class={ring() === null
          ? 'outline-none'
          : 'outline-none group-focus-visible/md-range-day:outline-solid'}
        style={{
          width: cellSize(),
          height: cellHeight(),
          borderRadius: cornerRadiusFrom(md, tokens.date.container.shape(), cellSize()),
          backgroundColor: colors().container ?? undefined,
          borderWidth:
            outlineColor() !== null
              ? tokens.date.today.container.outline.width()
              : 0,
          borderColor: outlineColor() ?? undefined,
          alignItems: 'center',
          justifyContent: 'center',
          transitionProperty: 'backgroundColor, borderColor',
          ...springTransition(springFrom(md, 'defaultEffects'), bezierFrom(md, 'standard')),
          overflow: 'hidden',
          // The 40dp circle is no focus stop: the 48dp box's group/md-range-day gates the ring
          // on focus-visible.
          ...(ring() ?? {}),
        }}
      >
        {/* The circle, not the 48dp box, carries the state layers (androidx's 40dp state
            layer): focus wins over hover, so the hover layer steps aside while the
            cell's focus shows. A disabled day paints neither. */}
        <If when={enabled()}>
          <View
            class="opacity-0 group-hover/md-range-day:opacity-100 group-focus-visible/md-range-day:opacity-0"
            style={{
              pointerEvents: 'none',
              position: 'absolute',
              top: 0,
              right: 0,
              bottom: 0,
              left: 0,
              backgroundColor: stateLayerBackground(
                colors().container,
                colors().layer,
                tokens.date.hover.stateLayer.opacity(),
              ),
            }}
          />
          {/* The keyboard-only focus layer sits above the hover one and reads
              group-focus-visible/md-range-day. */}
          <View
            class="opacity-0 group-focus-visible/md-range-day:opacity-100"
            style={{
              pointerEvents: 'none',
              position: 'absolute',
              top: 0,
              right: 0,
              bottom: 0,
              left: 0,
              backgroundColor: stateLayerBackground(
                colors().container,
                colors().layer,
                tokens.date.focus.stateLayer.opacity(),
              ),
            }}
          />
        </If>
        {ripple.ink(inkLayer())}
        <Text style={[
          tokens.date.labelText.type(),
          { color: colors().label },
        ]}
        >
          {props.day}
        </Text>
      </View>
    </View>
  )
}
