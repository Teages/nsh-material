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

import { computed, signal, Text, View } from 'nsh'
import { formatLongISO, isSelectableISO } from '../../foundation/calendar'
import { createRipple } from '../../foundation/ripple'
import { springTransition, stateLayerBackground } from '../../foundation/style'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { bezierFrom, cornerRadiusFrom, springFrom } from '../../foundation/token/read'
import { dateRangePickerColors } from './data'
import { DATE_RANGE_PICKER_TOKEN_NAME, DATE_RANGE_PICKER_TOKENS } from './tokens'

/** NOTE: no date-range-picker `focus.indicator` row exists; the ring reads the sys rows. */
function rangeDayFocusRing(md: BaseTheme): ViewStyle {
  const thickness = md.sys.state.focusIndicator.thickness()
  const offset = md.sys.state.focusIndicator.outerOffset()
  if (thickness === null || offset === null)
    return {}
  return {
    outlineWidth: thickness,
    outlineColor: md.sys.color.secondary(),
    outlineOffset: offset,
    outlineStyle: 'solid',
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

  /**
   * The 48dp box is the Tab stop; the 40dp circle inside it draws the ring. The signal mirrors the
   * box's focus because that frame is no stop and so cannot read its own `focusVisibleStyle`.
   */
  const focused = signal(false)

  const startHit = computed(() => props.iso === props.start)
  const endHit = computed(() => props.iso === props.end)
  const band = computed(() => !startHit() && !endHit() && props.start !== undefined
    && props.end !== undefined && props.iso > props.start && props.iso < props.end)
  const enabled = computed(() => isSelectableISO(props.iso, props.min, props.max, props.disabledDates))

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
      onFocus={() => {
        focused.set(true)
        props.onFocus?.()
      }}
      onBlur={() => {
        focused.set(false)
        props.onBlur?.()
      }}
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
      style={{
        width: props.boxWidth,
        height: props.boxHeight,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <View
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
          // A projected circle, not a stop: it cannot carry `focusVisibleStyle`, so the
          // box's `focused` signal stands in.
          // FIXME(nsh): that signal follows any focus, so a press that focuses the box
          // draws the ring although it is the keyboard's cue only (the layer below
          // carries the same caveat). Move both to `focusVisibleStyle` once a frame that
          // is no focus stop can read focus-visible (`group-focus-visible:` /
          // `focusVisibleWithinStyle`).
          ...(focused()
            // eslint-disable-next-line no-restricted-syntax -- the projected circle is no focus stop, so the ring cannot live in `focusVisibleStyle`
            ? rangeDayFocusRing(md)
            : {}),
        }}
        hoverStyle={{
          backgroundColor: stateLayerBackground(
            colors().container,
            colors().layer,
            tokens.date.hover.stateLayer.opacity(),
          ),
        }}
        // The circle, not the 48dp box, carries the state layer (androidx's 40dp state layer).
        // FIXME(nsh): `focus-within` follows any focus the box takes, so a press that
        // focuses it draws the focus layer although it is the keyboard's cue only. It can
        // move to a focus-visible channel once a frame that is no focus stop has one
        // (`focusVisibleWithinStyle`).
        focusWithinStyle={{
          backgroundColor: stateLayerBackground(
            colors().container,
            colors().layer,
            tokens.date.focus.stateLayer.opacity(),
          ),
        }}
      >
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
