/**
 * MD3 time pickers: `TimePicker` (the dial), `TimeInput` (the text-entry mode),
 * `SwitchableTimePicker`, `TimeScroll` and `TimePickerDialog` (a modal draft + confirm).
 *
 * References:
 * - .agents/skills/material-design/references/components/time-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/
 *   {TimePicker,TimePickerDialog,ScrollField}.kt, tokens/{TimePicker,TimeInput}Tokens.kt
 *
 * UNIMPLEMENTED(variant): second granularity — accessibility.md §Use cases names it, but
 * no pinned source defines the scope. Do not add a `seconds` prop, phase or rows on a guess.
 *
 * NOTE: the hub's guidelines prose describes a NEWER 24h dial (even numbers inner, odd
 * outer); androidx v0_210 does not, and the ring-split interaction only works with
 * androidx's arrangement (outer 0–11, inner 12–23), so this port follows androidx.
 */

import type { CanvasRenderingContext2D, InputRef, TextStyle } from 'nsh'
import type { TimingPairing } from '../../foundation/motion'
import type { AmPm } from '../../foundation/time'
import type { StaticColor } from '../../foundation/token/component-tokens'

import type { CornerToken } from '../../foundation/token/keys'
import type { DialogTokenContract } from '../dialog/tokens'
import type { DialLabel, TimePickerPhase, TimePickerVariant } from './geometry'
import type { TimeInputTokenContract, TimePickerTokenContract } from './tokens'
import { Canvas, cleanup, createMotion, effect, Keyboard, keymap, platform, setAccessibilityFocus, signal, Text, View, windowSize } from 'nsh'
import { Input } from 'nsh/base'
import { Icon } from '../../foundation/icon'
import { ModalSurface } from '../../foundation/modal-surface'
import { createSpringFade, enterOverlayFrom, exitOverlayFrom, specFromCurrent } from '../../foundation/motion'
import { createRipple } from '../../foundation/ripple'
import { blend, hitSlopForTarget, withAlpha } from '../../foundation/style'
import { clampStepMinutes, format12h, formatTime, from12h, normalizeTime, nowTime, parseTime, stepTime, to12h } from '../../foundation/time'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { cornerRadiusFrom, stateLayerOpacityFrom } from '../../foundation/token/read'
import { Button, IconButton } from '../button'
import { Chip } from '../chip'
import { DIALOG_TOKEN_NAME, DIALOG_TOKENS } from '../dialog/tokens'

import { ScrollField } from '../scroll-field'
// Geometry, metrics and colors live in ./geometry (pure); re-exported so the
// family keeps one public surface.
import {
  CARD_PADDING,
  CONTROL_TARGET,
  DEG,
  DIAL_METRICS,
  dialFaceHour,
  dialHourFromSector,
  dialLabels,
  dialLabelSelected,
  DIALOG_ACTIONS_GAP,
  dialPoint,
  dialRingFromPoint,
  dialValueFromPoint,
  DISABLED_CONTENT_OPACITY,
  DISABLED_OUTLINE_OPACITY,
  HORIZONTAL_PERIOD_GAP,
  PERIOD_GAP,
  SCROLL_LABEL_TYPE_ROLE,
  SUPPORTING_TEXT_TOP_GAP,
  timePickerColors,
  timePickerMetrics,
} from './geometry'
import {
  TIME_INPUT_TOKEN_NAME,
  TIME_INPUT_TOKENS,
  TIME_PICKER_TOKEN_NAME,
  TIME_PICKER_TOKENS,
  timeInputFocusIndicator,

} from './tokens'

// Public time-math surface, re-exported so the barrel keeps exposing these
// through ./time-picker. Implementations live in ./time.
export { format12h, formatTime, isValidTime, normalizeTime, parseTime } from '../../foundation/time'

export type { AmPm } from '../../foundation/time'
// Public surface of the split-out module.
export { DIAL_METRICS, dialBearing, dialFaceHour, dialHourFromSector, dialHourLabel, dialLabels, dialLabelSelected, dialPoint, dialRadiusForValue, dialRingForHour, dialRingFromPoint, dialValueFromPoint, timePickerColors, timePickerMetrics } from './geometry'

export type { DialLabel, DialRing, PickerMetrics, TimePickerColorSet, TimePickerPhase, TimePickerVariant } from './geometry'
export * from './tokens'

const IS_ANDROID = platform.os === 'android'

// ---------------------------------------------------------------------------
// TimeInput (text-input mode)
// ---------------------------------------------------------------------------

export interface TimeInputProps {
  /** Selected time as a local 24-hour "HH:MM" string; `undefined` = none. */
  value?: string
  /**
   * Called with the next normalized "HH:MM" whenever both fields are valid, or with
   * `undefined` when either is cleared. Never called with garbage.
   */
  onChange?: (next: string | undefined) => void
  /**
   * Called whenever the visible buffers' validity flips (never for the initial state).
   * Valid = both fields parse, or both are empty (valid-empty, the legitimate clear).
   */
  onValidityChange?: (valid: boolean) => void
  /** Clock: 24 (default, hh 00–23) or 12 (hh 1–12 + an AM/PM segment). */
  variant?: TimePickerVariant
  /** The Expressive (vibrant) style: androidx's vibrant colors + metrics. */
  vibrant?: boolean
  /**
   * Minutes each +/- stepper press moves by (default 1). Steppers only — typed times need
   * not align. Clamped through `clampStepMinutes`: NaN/±Infinity → 1, else 1..60.
   */
  minuteStep?: number
  /** Shows the +/- minute steppers (default true). */
  steppers?: boolean
  /** Blocks edits, the segment and the steppers; dims everything. */
  disabled?: boolean
  /** Optional small caption above the fields; it does NOT name the inputs. */
  label?: string
  /** Optional a11y prefix for both inputs and the steppers (e.g. "Appointment — hour"). */
  accessibilityLabel?: string
  /** The hour field's native ref — a host's initial-focus channel. */
  initialFocusRef?: (node: InputRef) => void
  /** Caller-driven error state: error outlines on the fields + error supporting text. */
  error?: boolean
  /** Helper text below the fields (error-colored while invalid or in `error`). */
  supportingText?: string
  testID?: string
  /** Extra classes for the root, merged after the component's own. */
  class?: string
  /** Style passthrough for the root. */
  style?: any
}

/** Select the whole field on focus; the timeout runs after the click's caret placement. */
function selectFieldContents(node: InputRef | null, length: number) {
  if (node == null || length <= 0)
    return
  node.setSelection(0, length)
  setTimeout(() => node.setSelection(0, length), 0)
}

/** The MD3 time input: the filled hh/mm field pair, the 12h AM/PM selector and the steppers. */
export function TimeInput(props: TimeInputProps) {
  const md = useMaterialTheme()
  const tokens = useCompTokens<TimeInputTokenContract>(TIME_INPUT_TOKEN_NAME, TIME_INPUT_TOKENS)
  const pickerTokens = useCompTokens<TimePickerTokenContract>(
    TIME_PICKER_TOKEN_NAME,
    TIME_PICKER_TOKENS,
  )
  const is12 = () => (props.variant ?? 24) === 12
  // The stepper step is a UI knob, not a trusted number: `Math.max(1, NaN)` is NaN and
  // `stepTime("00:00", Infinity)` formats "NaN:NaN".
  const step = () => clampStepMinutes(props.minuteStep)
  const groupLabel = () => props.accessibilityLabel ?? props.label ?? 'Time'

  // Per-field text buffers (free while typing, normalized on blur) plus the 12h half-day.
  // `lastEmitted` lets the seed effect tell "parent echoed our commit" from "external change".
  const hhText = signal('')
  const mmText = signal('')
  const ampm = signal<AmPm>('AM')
  const hourFocused = signal(false)
  const mmFocused = signal(false)
  let lastEmitted: string | undefined = normalizeTime(props.value)
  let lastVariant: TimePickerVariant | undefined = props.variant
  let mmNode: InputRef | null = null // return-key focus chain: hh → mm

  /** Fill the buffers from a normalized (or `undefined`) value, converting the hour to the current clock face. */
  const seedFrom = (t: string | undefined) => {
    if (t === undefined) {
      hhText.set('')
      mmText.set('')
      return
    }
    const p = parseTime(t)
    if (p === null)
      return // unreachable: t is normalized
    if (is12()) {
      const v = to12h(p.hour)
      // Same two-digit hour the dial display prints ("09", not "9").
      hhText.set(String(v.hour12).padStart(2, '0'))
      ampm.set(v.ampm)
    }
    else {
      hhText.set(String(p.hour).padStart(2, '0'))
    }
    mmText.set(String(p.minute).padStart(2, '0'))
  }

  // Seed at setup and re-seed on external changes: a parent echoing our own commit leaves
  // the buffers alone mid-typing; an outside `value` change or a 24↔12 flip re-seeds them.
  effect(() => {
    const norm = normalizeTime(props.value)
    const variant = props.variant
    if (norm === lastEmitted && variant === lastVariant)
      return
    lastVariant = variant
    lastEmitted = norm
    seedFrom(norm)
  })
  seedFrom(lastEmitted)

  // Field parsers: digits-only buffers → the field's clock number, or null when out of range.
  const hourField = (text: string): number | null => {
    if (text === '')
      return null
    const n = Number(text)
    if (!Number.isInteger(n))
      return null
    if (is12()) {
      return n >= 1 && n <= 12
        ? n
        : null
    }
    return n >= 0 && n <= 23
      ? n
      : null
  }
  const minuteField = (text: string): number | null => {
    if (text === '')
      return null
    const n = Number(text)
    return Number.isInteger(n) && n >= 0 && n <= 59
      ? n
      : null
  }

  // Visible-buffer validity: complete, or valid-empty (both cleared); anything else is invalid.
  const buffersValid = () =>
    (hourField(hhText()) !== null && minuteField(mmText()) !== null)
    || (hhText() === '' && mmText() === '')

  // Report validity FLIPS only: `lastValidity` starts true, so no initial call.
  let lastValidity = true
  effect(() => {
    const valid = buffersValid()
    if (valid !== lastValidity) {
      lastValidity = valid
      props.onValidityChange?.(valid)
    }
  })

  // The supporting-text slot's invalid state: garbage OR a half-filled pair.
  const invalid = () => !buffersValid()

  /**
   * Re-derive the value from the buffers and report it: both valid → "HH:MM"; either
   * empty → `undefined` (a clear); garbage → no report (the error state shows).
   */
  const commit = () => {
    const h = hourField(hhText())
    const m = minuteField(mmText())
    if (h === null || m === null) {
      if ((hhText() === '' || mmText() === '') && lastEmitted !== undefined) {
        lastEmitted = undefined
        props.onChange?.(undefined)
      }
      return
    }
    const h24 = is12()
      ? from12h(h, ampm())
      : h
    if (h24 === null)
      return // unreachable: h is 1..12 on the 12h face
    const next = formatTime(h24, m)
    if (next === lastEmitted)
      return
    lastEmitted = next
    props.onChange?.(next)
  }

  /** Digits only, two at most (pastes included). */
  const digits = (raw: string) => raw.replace(/\D+/g, '').slice(0, 2)

  // Blur = normalize: clamp a non-empty buffer into the field's range, zero-pad, commit.
  const blurHour = () => {
    hourFocused.set(false)
    const raw = hhText()
    if (raw === '')
      return
    let n = Number(raw)
    if (is12()) {
      n = n < 1 || n > 12
        ? 12
        : n // a typed "0" on the 12h face means 12
    }
    else {
      n = Math.min(23, Math.max(0, n))
    }
    hhText.set(String(n).padStart(2, '0'))
    commit()
  }
  const blurMinute = () => {
    mmFocused.set(false)
    const raw = mmText()
    if (raw === '')
      return
    const n = Math.min(59, Math.max(0, Number(raw)))
    mmText.set(String(n).padStart(2, '0'))
    commit()
  }

  /** +/- one step, wrapping across midnight; seeds from midnight when the field has no value yet. */
  const stepBy = (deltaSteps: number) => {
    const next = stepTime(lastEmitted ?? '00:00', deltaSteps * step())
    if (next === undefined)
      return // unreachable: base is normalized
    lastEmitted = next
    seedFrom(next)
    props.onChange?.(next)
  }

  // The inputs read "Hour"/"Minute"; an explicit accessibilityLabel may prefix them.
  const hourA11y = () => props.accessibilityLabel
    ? `${props.accessibilityLabel} — hour`
    : 'Hour'
  const mmA11y = () => props.accessibilityLabel
    ? `${props.accessibilityLabel} — minute`
    : 'Minute'

  // ── Renderer (L4): the official filled field, separator, selector ──────

  // Every geometry/color read below is an ACCESSOR: the body runs once at mount.
  const pm = () =>
    timePickerMetrics(
      { picker: pickerTokens, input: tokens },
      {
        kind: 'input',
        vibrant: props.vibrant,
        is24: !is12(),
      },
    )
  const pcs = () =>
    timePickerColors({ picker: pickerTokens, input: tokens }, { vibrant: props.vibrant })
  const fieldRadius = () => cornerRadiusFrom(md, pm().shape, pm().fieldH)
  const periodRadius = () => cornerRadiusFrom(md, pm().periodShape, pm().periodH)
  const periodHalfHeight = () => pm().periodH / 2

  /** A field box's state colors; disabled keeps the fills and dims the content. */
  const fieldFill = (focused: boolean) =>
    focused && !props.disabled
      ? pcs().inputFieldFocusContainer
      : props.error
        ? pcs().inputFieldErrorContainer
        : pcs().inputFieldContainer
  const fieldLabelColor = (focused: boolean) =>
    props.disabled
      ? withAlpha(pcs().inputFieldLabel, DISABLED_CONTENT_OPACITY)
      : focused
        ? pcs().inputFieldFocusLabel
        : pcs().inputFieldLabel
  const fieldOutlineColor = (focused: boolean) =>
    props.error
      ? pcs().inputFieldErrorOutline
      : focused && !props.disabled
        ? pcs().inputFieldFocusOutline
        : 'transparent'

  /** One filled field box (hour or minute): the container with the real <Input> inside. */
  const renderField = (opts: {
    text: () => string
    onDigit: (raw: string) => void
    focused: () => boolean
    onFocusChange: (next: boolean) => void
    blur: () => void
    submit?: () => void
    ref?: (node: InputRef) => void
    placeholder: string
    a11y: () => string
    testID: string | undefined
  }) => {
    const focused = () => opts.focused() && !props.disabled
    let fieldNode: InputRef | null = null
    return (
      <View
        style={{
          width: pm().fieldW,
          height: pm().fieldH,
          borderRadius: fieldRadius(),
          borderWidth: tokens.timeInputField.focus.outline.width(),
          borderColor: fieldOutlineColor(focused()),
          backgroundColor: fieldFill(focused()),
          alignItems: 'center',
          justifyContent: 'center',
          // A theme that assigns the set's focus.indicator rows gets the native ring.
          ...(focused()
            ? timeInputFocusIndicator(tokens)
            : {}),
        }}
        hoverStyle={
          props.disabled || focused()
            ? undefined
            : {
                backgroundColor: blend(
                  pcs().inputFieldContainer,
                  tokens.timeInputField.hover.stateLayer.color(),
                  stateLayerOpacityFrom(md, 'hover'),
                ),
              }
        }
      >
        <Input
          // Always a function: the compiler writes a non-function ref back into `opts`,
          // and a props object refuses that write.
          ref={(node) => {
            fieldNode = node
            opts.ref?.(node)
          }}
          value={opts.text()}
          onChange={({ value }) => opts.onDigit(value)}
          onFocus={() => {
            opts.onFocusChange(true)
            selectFieldContents(fieldNode, opts.text().length)
          }}
          onBlur={opts.blur}
          onSubmit={opts.submit}
          placeholder={opts.placeholder}
          keyboardType="number-pad"
          maxLength={2}
          disabled={props.disabled}
          readonly={props.disabled}
          accessibilityLabel={opts.a11y()}
          testID={opts.testID}
          style={{
            width: '100%',
            backgroundColor: 'transparent',
            textAlign: 'center',
            ...tokens.timeInputField.labelText.type(),
            color: fieldLabelColor(focused()),
          }}
        />
      </View>
    )
  }

  // The period selector halves are the ripple hosts — one stable ink per half.
  const ripples: Record<AmPm, ReturnType<typeof createRipple>> = {
    AM: createRipple(),
    PM: createRipple(),
  }

  /** One AM/PM half: `role="radio"`, ink ripple, per-selection state layers. */
  const renderPeriodHalf = (half: AmPm) => {
    const selected = () => ampm() === half
    // The state layers carry the LABEL color of their own selection.
    const layer = () =>
      selected()
        ? pcs().inputPeriodSelectedLabel
        : pcs().inputPeriodUnselectedLabel
    const container = () =>
      selected()
        ? pcs().inputPeriodSelectedContainer
        : pcs().inputPeriodUnselectedContainer
    const layerBackground = (alpha: number) =>
      container() === null
        ? withAlpha(layer(), alpha)
        : blend(container() as string, layer(), alpha)
    const labelColor = () =>
      props.disabled
        ? withAlpha(pcs().inputPeriodUnselectedLabel, DISABLED_CONTENT_OPACITY)
        : selected()
          ? pcs().inputPeriodSelectedLabel
          : pcs().inputPeriodUnselectedLabel
    const ripple = ripples[half]
    return (
      <View
        role="radio"
        disabled={props.disabled}
        accessibilityState={{
          checked: selected(),
          disabled: props.disabled,
        }}
        accessibilityLabel={half}
        hitSlop={hitSlopForTarget(pm().periodW, periodHalfHeight())}
        onPress={
          props.disabled
            ? undefined
            : () => {
                ampm.set(half)
                commit()
              }
        }
        testID={props.testID
          ? `${props.testID}-ampm-${half}`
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
        android={{
          ripple: {
            color: withAlpha(layer(), stateLayerOpacityFrom(md, 'pressed')),
            foreground: true,
          },
        }}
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
        focusStyle={
          props.disabled
            ? undefined
            : {
                backgroundColor: layerBackground(stateLayerOpacityFrom(md, 'focus')),
              }
        }
      >
        {/* The pressed ink (non-Android), clipped by the selector's rounded
         * frame (overflow:hidden below); color = the state layer's color. */}
        {IS_ANDROID
          ? null
          : ripple.ink(layer())}
        <Text style={[
          tokens.periodSelector.labelText.type(),
          {
            color: labelColor(),
          },
        ]}
        >
          {half}
        </Text>
      </View>
    )
  }

  const renderPeriodSelector = () => (
    <View
      testID={props.testID
        ? `${props.testID}-ampm`
        : undefined}
      role="group"
      accessibilityLabel="AM or PM"
      style={{
        width: pm().periodW,
        height: pm().periodH,
        borderRadius: periodRadius(),
        borderWidth: tokens.periodSelector.outline.width(),
        borderColor: props.disabled
          ? withAlpha(pcs().inputPeriodOutline, DISABLED_OUTLINE_OPACITY)
          : pcs().inputPeriodOutline,
        marginLeft: PERIOD_GAP,
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      {renderPeriodHalf('AM')}
      <View
        style={{
          height: tokens.periodSelector.outline.width(),
          backgroundColor: props.disabled
            ? withAlpha(pcs().inputPeriodOutline, DISABLED_OUTLINE_OPACITY)
            : pcs().inputPeriodOutline,
        }}
      />
      {renderPeriodHalf('PM')}
    </View>
  )

  const contentOpacity = () =>
    props.disabled
      ? withAlpha(pcs().inputSeparator, DISABLED_CONTENT_OPACITY)
      : pcs().inputSeparator

  return (
    <View
      testID={props.testID}
      class={props.class}
      style={[
        { flexDirection: 'column' },
        props.style,
      ]}
    >
      {props.label != null
        ? (
            <Text
              style={[
                tokens.headline.type(),
                { color: pcs().inputHeadline, marginBottom: 8 },
              ]}
            >
              {props.label}
            </Text>
          )
        : null}
      <View style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        rowGap: 8,
      }}
      >
        {renderField({
          text: () => hhText(),
          onDigit: (raw) => {
            hhText.set(digits(raw))
            commit()
          },
          focused: () => hourFocused(),
          onFocusChange: next => hourFocused.set(next),
          blur: blurHour,
          // Return key walks hh → mm; mm's return blurs.
          submit: () => mmNode?.focus(),
          ref: (node: InputRef) => {
            props.initialFocusRef?.(node)
          },
          placeholder: 'hh',
          a11y: hourA11y,
          testID: props.testID
            ? `${props.testID}-hour`
            : undefined,
        })}
        <View
          testID={props.testID
            ? `${props.testID}-separator`
            : undefined}
          style={{
            width: pm().sepW,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text
            style={{
              textAlign: 'center',
              ...tokens.timeInputField.separator.type(),
              color: contentOpacity(),
            }}
          >
            :
          </Text>
        </View>
        {renderField({
          text: () => mmText(),
          onDigit: (raw) => {
            mmText.set(digits(raw))
            commit()
          },
          focused: () => mmFocused(),
          onFocusChange: next => mmFocused.set(next),
          blur: blurMinute,
          ref: (node: InputRef) => {
            mmNode = node
          },
          placeholder: 'mm',
          a11y: mmA11y,
          testID: props.testID
            ? `${props.testID}-minute`
            : undefined,
        })}
        {is12()
          ? renderPeriodSelector()
          : null}
        {props.steppers !== false
          ? (
              <View style={{
                flexDirection: 'row',
                alignItems: 'center',
                columnGap: 4,
                marginLeft: 8,
              }}
              >
                <IconButton
                  variant="standard"
                  icon={<Icon name="remove" size={18} />}
                  accessibilityLabel={`Decrease ${groupLabel()} by ${step()} ${step() === 1
                    ? 'minute'
                    : 'minutes'}`}
                  disabled={props.disabled}
                  onPress={() => stepBy(-1)}
                  style={{ width: CONTROL_TARGET, height: CONTROL_TARGET }}
                  testID={props.testID
                    ? `${props.testID}-step-down`
                    : undefined}
                />
                <IconButton
                  variant="standard"
                  style={{ width: CONTROL_TARGET, height: CONTROL_TARGET }}
                  icon={<Icon name="add" size={18} />}
                  accessibilityLabel={`Increase ${groupLabel()} by ${step()} ${step() === 1
                    ? 'minute'
                    : 'minutes'}`}
                  disabled={props.disabled}
                  onPress={() => stepBy(1)}
                  testID={props.testID
                    ? `${props.testID}-step-up`
                    : undefined}
                />
              </View>
            )
          : null}
      </View>
      {invalid()
        ? (
            <View
              testID={props.testID
                ? `${props.testID}-error`
                : undefined}
              style={{ marginTop: SUPPORTING_TEXT_TOP_GAP }}
            >
              <Text
                style={[
                  tokens.timeInputField.supportingText.type(),
                  { color: pcs().inputSupportingError },
                ]}
              >
                {`Enter a valid time: ${is12()
                  ? 'hour 1–12'
                  : 'hour 0–23'}, minute 0–59.`}
              </Text>
            </View>
          )
        : props.supportingText != null
          ? (
              <Text
                style={[
                  tokens.timeInputField.supportingText.type(),
                  {
                    color: props.error
                      ? pcs().inputSupportingError
                      : pcs().inputSupporting,
                    marginTop: SUPPORTING_TEXT_TOP_GAP,
                  },
                ]}
              >
                {props.supportingText}
              </Text>
            )
          : null}
    </View>
  )
}

// ---------------------------------------------------------------------------
// The 12h period selector (shared: the input, the dial display row, the
// scroll field all carry the same two-half radio column, only the geometry
// and the color rows differ)
// ---------------------------------------------------------------------------

interface PeriodSelectorColors {
  selectedContainer: StaticColor
  unselectedContainer: StaticColor | null
  selectedLabel: StaticColor
  unselectedLabel: StaticColor
  outline: StaticColor
}

/** md.comp.time-(input|picker).period-selector: a 1dp-outlined column of two `role="radio"` halves. */
function PeriodSelector(props: {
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
            : () => {
                if (!selected())
                  props.onSelect(half)
              }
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
        android={{
          ripple: {
            color: withAlpha(layer(), stateLayerOpacityFrom(md, 'pressed')),
            foreground: true,
          },
        }}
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
        focusStyle={
          props.disabled
            ? undefined
            : {
                backgroundColor: layerBackground(stateLayerOpacityFrom(md, 'focus')),
              }
        }
      >
        {IS_ANDROID
          ? null
          : ripple.ink(layer())}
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

// ---------------------------------------------------------------------------
// TimePicker (the dial)
// ---------------------------------------------------------------------------

export interface TimePickerProps {
  /**
   * Selected time as a local 24-hour "HH:MM" string; `undefined` renders 00:00 and commits
   * nothing until the first interaction.
   */
  value?: string
  /** Called with the next "HH:MM" on every dial selection. */
  onChange?: (next: string) => void
  /**
   * Clock: 24 (default, two hour rings) or 12 (one ring + the AM/PM
   * column).
   */
  variant?: TimePickerVariant
  /** The active phase, controlled. Omit to let the dial own it. */
  phase?: TimePickerPhase
  /**
   * Called when the user switches phase (pressing a display field, or the
   * automatic hour→minute advance).
   */
  onPhaseChange?: (next: TimePickerPhase) => void
  /**
   * Advances to the minute phase after an hour selection (default true —
   * androidx's autoSwitchToMinute).
   */
  autoSwitchToMinute?: boolean
  /**
   * Blocks the face, the numbers, the display fields and the period
   * column; dims the content.
   */
  disabled?: boolean
  /**
   * The Expressive (vibrant) style: androidx's vibrant colors + metrics.
   */
  vibrant?: boolean
  /**
   * Renders the picker's own container card (default true). `false` is
   * the uncontained form: no fill, elevation, shape or padding.
   */
  contained?: boolean
  /**
   * Optional caption above the display row (the headline row,
   * label-medium on-surface-variant).
   */
  label?: string
  /** Helper text below the face (body-small on-surface-variant). */
  supportingText?: string
  /** Overrides the dial's accessibility labels' prefix (default "Time"). */
  accessibilityLabel?: string
  /**
   * The dial layout: "auto" (default, landscape when width > height), "horizontal" (the
   * display column SIDE-BY-SIDE with the 256dp face) or "vertical" (stacked).
   */
  layout?: 'auto' | 'vertical' | 'horizontal'
  /**
   * The active display field's native ref, reported on mount and on every phase
   * change — the TimePickerDialog's initial-focus channel.
   */
  activeFieldRef?: (node: InputRef) => void
  testID?: string
  /** Extra classes for the root, merged after the component's own. */
  class?: string
  /** Style passthrough for the root. */
  style?: any
}

/**
 * The MD3 dial time picker: the display row, the 256dp clock face with its hour and minute
 * phases, the selector handle/track and 12 pressable numbers per ring.
 */
export function TimePicker(props: TimePickerProps) {
  const tokens = useCompTokens<TimePickerTokenContract>(TIME_PICKER_TOKEN_NAME, TIME_PICKER_TOKENS)
  const inputTokens = useCompTokens<TimeInputTokenContract>(TIME_INPUT_TOKEN_NAME, TIME_INPUT_TOKENS)
  const md = useMaterialTheme()
  const variant = (): TimePickerVariant => props.variant ?? 24
  const is24 = () => variant() === 24
  const autoAdvance = () => props.autoSwitchToMinute !== false
  const groupLabel = () => props.accessibilityLabel ?? props.label ?? 'Time'

  const phase = signal<TimePickerPhase>('hour')
  const hour = signal(0)
  const minute = signal(0)
  const period = signal<AmPm>('AM')
  // The last value we reported (or seeded from), so a parent echoing our own
  // commit back never clobbers the draft.
  let lastEmitted: string | undefined = normalizeTime(props.value)
  // Drag bookkeeping (plain closure state, not reactive: it only decides
  // tap-vs-drag on release).
  let pressOrigin: { x: number, y: number } | null = null
  let pressMoved = false
  let pressPhase: TimePickerPhase = 'hour'

  const seed = (t: string | undefined) => {
    const p = parseTime(t ?? '00:00') ?? { hour: 0, minute: 0 }
    hour.set(p.hour)
    minute.set(p.minute)
    period.set(p.hour < 12
      ? 'AM'
      : 'PM')
  }
  effect(() => {
    const norm = normalizeTime(props.value)
    if (norm === lastEmitted)
      return
    lastEmitted = norm
    seed(norm)
  })
  seed(lastEmitted)
  // A controlled phase follows the prop; the dial owns it otherwise.
  effect(() => {
    const next = props.phase
    if (next !== undefined && next !== phase())
      phase.set(next)
  })

  const commit = (h: number, m: number) => {
    const next = formatTime(h, m)
    if (next === lastEmitted)
      return
    lastEmitted = next
    props.onChange?.(next)
  }
  const setPhase = (next: TimePickerPhase) => {
    if (phase() === next)
      return
    phase.set(next)
    props.onPhaseChange?.(next)
  }
  const setHour = (h24: number) => {
    const h = ((h24 % 24) + 24) % 24
    hour.set(h)
    period.set(h < 12
      ? 'AM'
      : 'PM')
    commit(h, minute())
  }
  const setMinute = (m: number) => {
    const next = ((Math.round(m) % 60) + 60) % 60
    minute.set(next)
    commit(hour(), next)
  }
  const afterHourPick = () => {
    if (autoAdvance())
      setPhase('minute')
  }

  /** The hour a dial sector selects (androidx onTap's ring rule included). */
  const hourFromPoint = (dx: number, dy: number, granularity: 'tick' | 'precise') =>
    dialHourFromSector(
      dialValueFromPoint(dx, dy, 'hour', granularity),
      dialRingFromPoint(dx, dy),
      variant(),
      period(),
    )

  const tapPoint = (dx: number, dy: number) => {
    if (props.disabled)
      return
    if (phase() === 'hour') {
      setHour(hourFromPoint(dx, dy, 'tick'))
      afterHourPick()
      syncFieldText()
      return
    }
    setMinute(dialValueFromPoint(dx, dy, 'minute', 'tick'))
    syncFieldText()
  }

  const dragPoint = (dx: number, dy: number) => {
    if (props.disabled)
      return
    if (phase() === 'hour') {
      setHour(hourFromPoint(dx, dy, 'precise'))
      syncFieldText()
      return
    }
    setMinute(dialValueFromPoint(dx, dy, 'minute', 'precise'))
    syncFieldText()
  }

  const pressLabel = (label: DialLabel) => {
    if (props.disabled)
      return
    if (label.phase === 'hour') {
      const sector = label.value % 12 === 0
        ? 12
        : label.value % 12
      setHour(dialHourFromSector(sector, label.ring, variant(), period()))
      afterHourPick()
      syncFieldText()
      return
    }
    setMinute(label.value)
    syncFieldText()
  }

  // ── Renderer (L4) ──────────────────────────────────────────────────────

  /** The resolved layout: "auto" is the guidelines' §Landscape rule; an explicit `layout` wins. */
  const horizontal = () => {
    const wanted = props.layout ?? 'auto'
    if (wanted !== 'auto')
      return wanted === 'horizontal'
    const win = windowSize()
    return win.width > win.height
  }
  const m = () =>
    timePickerMetrics(
      { picker: tokens, input: inputTokens },
      {
        kind: 'dial',
        vibrant: props.vibrant,
        contained: props.contained,
        is24: is24(),
        layout: horizontal()
          ? 'horizontal'
          : 'vertical',
      },
    )
  const c = () =>
    timePickerColors({ picker: tokens, input: inputTokens }, { vibrant: props.vibrant })
  const dialSize = () => tokens.clockDial.container.size()
  const dim = (color: string) =>
    props.disabled
      ? withAlpha(color, DISABLED_CONTENT_OPACITY)
      : color
  const idOf = (suffix: string) => (props.testID
    ? `${props.testID}-${suffix}`
    : suffix)
  const periodColors = (): PeriodSelectorColors => {
    const set = c()
    return {
      selectedContainer: set.periodSelectedContainer,
      unselectedContainer: set.periodUnselectedContainer,
      selectedLabel: set.periodSelectedLabel,
      unselectedLabel: set.periodUnselectedLabel,
      outline: set.periodOutline,
    }
  }

  /** The number printed on the active phase's display field ("09", "05"). */
  const displayText = (field: TimePickerPhase) => {
    if (field === 'hour') {
      const h = is24()
        ? hour()
        : to12h(hour()).hour12
      return String(h).padStart(2, '0')
    }
    return String(minute()).padStart(2, '0')
  }

  // ── The dial display fields' inline text entry ─────────────────────────
  // The fields are REAL text inputs: focusing one selects its phase, typing updates the
  // value (and the dial) live for a valid buffer, and return/blur commits. An out-of-range
  // or partial buffer reverts on blur (androidx's TimeInputTransformation rule).
  const hourText = signal('')
  const minuteText = signal('')
  const editing = signal<TimePickerPhase | null>(null)
  let hourNode: InputRef | null = null
  let minuteNode: InputRef | null = null
  const fieldText = (field: TimePickerPhase) => field === 'hour'
    ? hourText
    : minuteText

  // The buffers follow the committed value whenever their field is not being
  // edited; the field under the user's caret keeps its text.
  effect(() => {
    const h = displayText('hour')
    const m = displayText('minute')
    if (editing() !== 'hour')
      hourText.set(h)
    if (editing() !== 'minute')
      minuteText.set(m)
  })

  /** Digits only, two at most. */
  const fieldDigits = (raw: string) => raw.replace(/\D+/g, '').slice(0, 2)

  /**
   * The buffer's legal value on the current clock, or null (empty/partial/out of
   * range). 24h hours 0–23; 12h hours 1–12; minutes 0–59.
   */
  const fieldValue = (field: TimePickerPhase, text: string): number | null => {
    if (text === '')
      return null
    const n = Number(text)
    if (!Number.isInteger(n))
      return null
    if (field === 'hour') {
      return is24()
        ? (n >= 0 && n <= 23
            ? n
            : null)
        : (n >= 1 && n <= 12
            ? n
            : null)
    }
    return n >= 0 && n <= 59
      ? n
      : null
  }

  /** Move the value (and the dial) for a legal hour buffer. */
  const applyHourText = (n: number) => {
    if (is24()) {
      setHour(n)
      return
    }
    const h24 = from12h(n, period())
    if (h24 !== null)
      setHour(h24)
  }

  /** One keystroke: keep the raw digits, and move the dial only when legal. */
  const onFieldText = (field: TimePickerPhase, raw: string) => {
    const text = fieldDigits(raw)
    fieldText(field).set(text)
    // Editing a field selects its phase (a field may already hold the focus
    // after the automatic hour→minute advance, so focus alone is not enough).
    setPhase(field)
    const n = fieldValue(field, text)
    if (n === null)
      return
    if (field === 'hour')
      applyHourText(n)
    else
      setMinute(n)
  }

  /** Return/blur: commit a legal buffer and normalize, else revert to the value. */
  const commitField = (field: TimePickerPhase) => {
    const n = fieldValue(field, fieldText(field)())
    if (n !== null) {
      if (field === 'hour')
        applyHourText(n)
      else
        setMinute(n)
    }
    fieldText(field).set(displayText(field))
  }

  /**
   * A dial/tap/period interaction moved the value: the fields show it. A
   * function declaration so the interaction handlers above can call it.
   */
  function syncFieldText() {
    hourText.set(displayText('hour'))
    minuteText.set(displayText('minute'))
  }

  // The active field's native ref, for a host's initial-focus pass; re-reported
  // when the phase changes.
  effect(() => {
    const active = phase()
    const node = active === 'hour'
      ? hourNode
      : minuteNode
    if (node)
      props.activeFieldRef?.(node)
  })

  /**
   * specs.md time-selector hover: an 8% state layer of the side's label color
   * over the container. Both the active and resting fields take it.
   */
  const displayHoverFill = (selected: boolean) => {
    const set = c()
    const container = selected
      ? set.timeSelectorSelectedContainer
      : set.timeSelectorUnselectedContainer
    const layer = selected
      ? set.timeSelectorSelectedLabel
      : set.timeSelectorUnselectedLabel
    if (typeof container !== 'string' || typeof layer !== 'string')
      return undefined
    return blend(container, layer, stateLayerOpacityFrom(md, 'hover'))
  }

  /**
   * One display field: the token-row field box around a REAL text input.
   * Tab/pointer focus selects the phase; typing edits the value inline.
   */
  const renderDisplayField = (field: TimePickerPhase) => {
    const active = () => phase() === field && !props.disabled
    const fieldNode = () => field === 'hour'
      ? hourNode
      : minuteNode
    return (
      <View
        style={{
          width: m().fieldW,
          height: m().fieldH,
          borderRadius: cornerRadiusFrom(md, m().shape, m().fieldH),
          backgroundColor: active()
            ? c().timeSelectorSelectedContainer
            : c().timeSelectorUnselectedContainer,
          alignItems: 'center',
          justifyContent: 'center',
        }}
        hoverStyle={
          props.disabled
            ? undefined
            : {
                backgroundColor: displayHoverFill(active()),
              }
        }
      >
        <Input
          ref={(node: InputRef) => {
            if (field === 'hour')
              hourNode = node
            else
              minuteNode = node
            if (phase() === field && node)
              props.activeFieldRef?.(node)
          }}
          value={fieldText(field)()}
          onChange={({ value }) => onFieldText(field, value)}
          onFocus={() => {
            editing.set(field)
            setPhase(field)
            const node = fieldNode()
            if (node)
              props.activeFieldRef?.(node)
            selectFieldContents(node, fieldText(field)().length)
          }}
          onBlur={() => {
            editing.set(null)
            commitField(field)
          }}
          onSubmit={() => {
            commitField(field)
            // Return walks hour → minute like the input mode; the minute's
            // return commits and dismisses the keyboard.
            if (field === 'hour')
              minuteNode?.focus()
            else
              Keyboard.dismiss()
          }}
          submitBehavior="submit"
          keyboardType="number-pad"
          maxLength={2}
          disabled={props.disabled}
          readonly={props.disabled}
          accessibilityLabel={`${groupLabel()} — ${field === 'hour'
            ? 'hour'
            : 'minute'} ${displayText(field)}`}
          accessibilityState={{ selected: phase() === field, disabled: props.disabled }}
          testID={idOf(`${field}-field`)}
          style={{
            width: '100%',
            height: '100%',
            backgroundColor: 'transparent',
            textAlign: 'center',
            ...tokens.timeSelector.labelText.type(),
            color: dim(active()
              ? c().timeSelectorSelectedLabel
              : c().timeSelectorUnselectedLabel),
          }}
        />
      </View>
    )
  }

  /**
   * One dial number: a 48×48 target centered on its ring position, the number
   * under the handle in the selected color.
   */
  const renderLabel = (label: DialLabel) => {
    const selected = () => dialLabelSelected(label, hour(), minute(), variant())
    const box = DIAL_METRICS.labelBox
    const total = label.phase === 'hour'
      ? (is24()
          ? 24
          : 12)
      : 60
    return (
      <View
        role="button"
        disabled={props.disabled}
        accessibilityLabel={`${label.phase === 'hour'
          ? 'Hour'
          : 'Minute'} ${label.value} of ${total}`}
        accessibilityState={{
          selected: selected(),
          disabled: props.disabled,
        }}
        onPress={() => pressLabel(label)}
        testID={idOf(
          `dial-${label.phase}-${label.value}${label.ring === 'inner'
            ? '-inner'
            : ''}`,
        )}
        style={{
          position: 'absolute',
          left: dialSize() / 2 + label.x - box / 2,
          top: dialSize() / 2 + label.y - box / 2,
          width: box,
          height: box,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Text
          style={[
            tokens.clockDial.labelText.type(),
            {
              color: dim(selected()
                ? c().dialSelected
                : c().dialUnselected),
            },
          ]}
        >
          {label.text}
        </Text>
      </View>
    )
  }

  /**
   * The face's own drawing: the circle, the 60-mark minute rim, the selector
   * track and centre dot (androidx drawSelector).
   */
  const drawFace = (cx: CanvasRenderingContext2D, size: { width: number, height: number }) => {
    const set = c()
    const cx0 = size.width / 2
    const cy0 = size.height / 2
    cx.fillStyle = dim(set.dial)
    cx.beginPath()
    cx.arc(cx0, cy0, dialSize() / 2, 0, Math.PI * 2)
    cx.fill()
    // The minute rim: 60 marks, every 5th emphasized (renderer decision).
    cx.fillStyle = withAlpha(set.dialUnselected, DISABLED_CONTENT_OPACITY)
    for (let i = 0; i < DIAL_METRICS.tickCount; i++) {
      const a = i * DIAL_METRICS.degreesPerMinute * DEG
      const major = i % DIAL_METRICS.tickEvery === 0
      cx.beginPath()
      cx.arc(
        cx0 + DIAL_METRICS.tickSize * Math.sin(a),
        cy0 - DIAL_METRICS.tickSize * Math.cos(a),
        major ? DIAL_METRICS.tickMajor : DIAL_METRICS.tickMinor,
        0,
        Math.PI * 2,
      )
      cx.fill()
    }
    // The selector track stops at the handle's edge. The handle itself is a view
    // above the numbers: drawing it here would leave the other ring's glyphs on
    // top of the circle.
    const value = phase() === 'hour'
      ? hour()
      : minute()
    const at = dialPoint(phase(), value, variant())
    const handle = tokens.clockDial.selector.handle.container.size() / 2
    const len = Math.hypot(at.x, at.y) || 1
    const trackColor = dim(set.track)
    cx.strokeStyle = trackColor
    cx.lineWidth = tokens.clockDial.selector.track.container.width()
    cx.lineCap = 'round'
    cx.beginPath()
    cx.moveTo(cx0, cy0)
    cx.lineTo(cx0 + at.x * (1 - handle / len), cy0 + at.y * (1 - handle / len))
    cx.stroke()
    cx.fillStyle = dim(set.center)
    cx.beginPath()
    cx.arc(cx0, cy0, tokens.clockDial.selector.center.container.size() / 2, 0, Math.PI * 2)
    cx.fill()
  }

  /** The live selection label the hub's a11y table asks the dial to read. */
  const faceA11y = () => {
    if (phase() === 'hour') {
      return `${groupLabel()} — hour ${is24()
        ? hour()
        : dialFaceHour(hour())} of ${is24()
        ? 24
        : 12}`
    }
    return `${groupLabel()} — minute ${minute()} of 60`
  }

  /**
   * The clock face: the canvas with the phase's numbers as 48×48 pressable views on top.
   * The face OWNS the responder, so a press on a number reaches the number and everything
   * else reaches the canvas, whose origin makes `locationX/Y` dial coordinates.
   */
  const dialFace = () => (
    <View
      role="group"
      accessibilityLabel={faceA11y()}
      style={{
        width: dialSize(),
        height: dialSize(),
      }}
    >
      {/* panActivation lets the PLATFORM claim the drag on the main thread
          once the finger travels (10 points, any direction), so a scroll
          view around the picker cannot take the gesture first
          (touch-and-gestures.md §Pans inside scroll views). A tap never
          activates the pan and reaches `onPress`. */}
      <Canvas
        testID={idOf('dial')}
        style={{
          width: dialSize(),
          height: dialSize(),
        }}
        draw={drawFace}
        panActivation={{}}
        onStartShouldSetResponder={() => !props.disabled}
        onResponderGrant={(e) => {
          pressOrigin = { x: e.locationX, y: e.locationY }
          pressPhase = phase()
          pressMoved = false
        }}
        onResponderMove={(e) => {
          if (pressOrigin === null)
            return
          const dx = e.locationX - dialSize() / 2
          const dy = e.locationY - dialSize() / 2
          if (!pressMoved) {
            // A little travel is still a tap (the platform's own slop is
            // wider); past it the gesture is a drag from the first pixel.
            pressMoved = Math.hypot(e.locationX - pressOrigin.x, e.locationY - pressOrigin.y) > 4
          }
          if (pressMoved)
            dragPoint(dx, dy)
        }}
        onResponderRelease={(e) => {
          const origin = pressOrigin
          pressOrigin = null
          if (origin !== null && !pressMoved) {
            tapPoint(e.locationX - dialSize() / 2, e.locationY - dialSize() / 2)
            return
          }
          if (pressMoved && pressPhase === 'hour')
            afterHourPick()
          pressMoved = false
        }}
        onResponderTerminate={() => {
          pressOrigin = null
          pressMoved = false
        }}
      />
      <If when={phase() === 'hour'}>
        {dialLabels('hour', variant()).map(label => renderLabel(label))}
      </If>
      <If when={phase() === 'minute'}>
        {dialLabels('minute', variant()).map(label => renderLabel(label))}
      </If>
      {/* The handle sits above every number (pointerEvents none, so a
          press still reaches the label or the face). The selected glyph is
          drawn again on top of the circle — androidx drawSelector's
          "redraw the selected number" step, without a blend mode. */}
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{
          position: 'absolute',
          zIndex: 2,
          pointerEvents: 'none',
          width: tokens.clockDial.selector.handle.container.size(),
          height: tokens.clockDial.selector.handle.container.size(),
          borderRadius: tokens.clockDial.selector.handle.container.size() / 2,
          backgroundColor: dim(c().handle),
          left: dialSize() / 2
            + dialPoint(
              phase(),
              phase() === 'hour'
                ? hour()
                : minute(),
              variant(),
            ).x
            - tokens.clockDial.selector.handle.container.size() / 2,
          top: dialSize() / 2
            + dialPoint(
              phase(),
              phase() === 'hour'
                ? hour()
                : minute(),
              variant(),
            ).y
            - tokens.clockDial.selector.handle.container.size() / 2,
        }}
      />
      {dialLabels(phase(), variant()).map(label => (
        <If when={dialLabelSelected(label, hour(), minute(), variant())}>
          <View
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={{
              position: 'absolute',
              zIndex: 3,
              pointerEvents: 'none',
              left: dialSize() / 2 + label.x - DIAL_METRICS.labelBox / 2,
              top: dialSize() / 2 + label.y - DIAL_METRICS.labelBox / 2,
              width: DIAL_METRICS.labelBox,
              height: DIAL_METRICS.labelBox,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text
              style={[
                tokens.clockDial.labelText.type(),
                {
                  color: dim(c().dialSelected),
                },
              ]}
            >
              {label.text}
            </Text>
          </View>
        </If>
      ))}
    </View>
  )

  return (
    <View
      testID={props.testID}
      class={props.class}
      style={[
        {
          flexDirection: 'column',
          alignItems: 'center',
          padding: m().padding,
          backgroundColor: m().contained
            ? c().container
            : undefined,
          borderRadius: m().contained
            ? cornerRadiusFrom(md, m().containerShape, 0)
            : undefined,
          ...(m().contained && m().containerElevation.boxShadow
            ? { boxShadow: m().containerElevation.boxShadow }
            : {}),
        },
        props.style,
      ]}
    >
      {props.label != null
        ? (
            <View style={{ alignSelf: 'stretch', marginBottom: 8 }}>
              <Text style={[
                tokens.headline.type(),
                {
                  color: dim(c().headline),
                },
              ]}
              >
                {props.label}
              </Text>
            </View>
          )
        : null}
      {/* The display row: hour + minute fields; in the VERTICAL form the
          12h period toggle rides beside them (52×80), in the HORIZONTAL
      form it is the 216×38 row UNDER them (the landscape display column). */}
      {horizontal()
        ? (
            <View
              testID={idOf('layout-horizontal')}
              style={{ flexDirection: 'row', alignItems: 'center' }}
            >
              <View style={{ flexDirection: 'column', alignItems: 'flex-start' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  {renderDisplayField('hour')}
                  <View
                    testID={idOf('separator')}
                    style={{ width: m().sepW, alignItems: 'center', justifyContent: 'center' }}
                  >
                    <Text
                      style={[
                        tokens.timeSelector.separator.type(),
                        {
                          textAlign: 'center',
                          color: dim(c().inputSeparator),
                        },
                      ]}
                    >
                      :
                    </Text>
                  </View>
                  {renderDisplayField('minute')}
                </View>
                <If when={!is24()}>
                  <View
                    testID={idOf('ampm-horizontal')}
                    style={{ paddingTop: HORIZONTAL_PERIOD_GAP }}
                  >
                    <PeriodSelector
                      value={period}
                      onSelect={(next) => {
                        period.set(next)
                        setHour(from12h(dialFaceHour(hour()), next) ?? hour())
                        syncFieldText()
                      }}
                      disabled={props.disabled}
                      width={m().periodW}
                      height={m().periodH}
                      shape={m().periodShape}
                      colors={periodColors()}
                      labelType={() => tokens.periodSelector.labelText.type()}
                      outlineWidth={tokens.periodSelector.outline.width()}
                      horizontal
                      testID={idOf('ampm')}
                    />
                  </View>
                </If>
              </View>
              <View style={{ width: m().horizontalGap }} />
              {dialFace()}
            </View>
          )
        : (
            <View
              testID={idOf('layout-vertical')}
              style={{ alignItems: 'center' }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                {renderDisplayField('hour')}
                <View
                  testID={idOf('separator')}
                  style={{ width: m().sepW, alignItems: 'center', justifyContent: 'center' }}
                >
                  <Text
                    style={[
                      tokens.timeSelector.separator.type(),
                      {
                        textAlign: 'center',
                        color: dim(c().inputSeparator),
                      },
                    ]}
                  >
                    :
                  </Text>
                </View>
                {renderDisplayField('minute')}
                <If when={!is24()}>
                  <PeriodSelector
                    value={period}
                    onSelect={(next) => {
                      period.set(next)
                      setHour(from12h(dialFaceHour(hour()), next) ?? hour())
                      syncFieldText()
                    }}
                    disabled={props.disabled}
                    width={m().periodW}
                    height={m().periodH}
                    shape={m().periodShape}
                    colors={periodColors()}
                    labelType={() => tokens.periodSelector.labelText.type()}
                    outlineWidth={tokens.periodSelector.outline.width()}
                    startGap={props.vibrant
                      ? tokens.vibrant.periodToggleLargePadding()
                      : PERIOD_GAP}
                    testID={idOf('ampm')}
                  />
                </If>
              </View>
              <View style={{ height: m().displayToDial }} />
              {dialFace()}
              <View style={{ height: m().bottomMargin }} />
            </View>
          )}
      {props.supportingText != null
        ? (
            <View style={{ alignSelf: 'stretch', marginTop: SUPPORTING_TEXT_TOP_GAP }}>
              <Text style={[
                tokens.supportingText.type(),
                {
                  color: dim(c().supporting),
                },
              ]}
              >
                {props.supportingText}
              </Text>
            </View>
          )
        : null}
    </View>
  )
}

// ---------------------------------------------------------------------------
// The official mode-toggle glyphs (keyboard ⇄ clock)
// ---------------------------------------------------------------------------

/**
 * The two official toggle icons (keyboard ⇄ clock). Drawn here on the 24×24 grid
 * because ../../foundation/icon.tsx's name union is another component's file.
 */
function ToggleGlyph(props: { name: 'keyboard' | 'clock', size?: number, color?: string }) {
  const tokens = useCompTokens<TimePickerTokenContract>(TIME_PICKER_TOKEN_NAME, TIME_PICKER_TOKENS)
  const size = () => props.size ?? 24
  return (
    <Canvas
      style={{
        width: size(),
        height: size(),
      }}
      draw={(cx) => {
        const scale = size() / 24
        cx.scale(scale, scale)
        const color = props.color ?? tokens.clockDial.unselected.labelText.color()
        cx.strokeStyle = color
        cx.fillStyle = color
        cx.lineWidth = 2
        cx.lineCap = 'round'
        cx.lineJoin = 'round'
        if (props.name === 'keyboard') {
          cx.beginPath()
          cx.roundRect(2.5, 6, 19, 12, 2.5)
          cx.stroke()
          for (let row = 0; row < 2; row++) {
            for (let col = 0; col < 4; col++) {
              const x = 6 + col * 4
              const y = 10 + row * 3.5
              cx.beginPath()
              cx.moveTo(x, y)
              cx.lineTo(x + 1.4, y)
              cx.stroke()
            }
          }
          cx.beginPath()
          cx.moveTo(8.5, 15.4)
          cx.lineTo(15.5, 15.4)
          cx.stroke()
          return
        }
        cx.beginPath()
        cx.arc(12, 12, 8.5, 0, Math.PI * 2)
        cx.stroke()
        cx.beginPath()
        cx.moveTo(12, 7.5)
        cx.lineTo(12, 12)
        cx.lineTo(15.5, 14)
        cx.stroke()
      }}
    />
  )
}

// ---------------------------------------------------------------------------
// SwitchableTimePicker (dial ⇄ input)
// ---------------------------------------------------------------------------

export interface SwitchableTimePickerProps
  extends Omit<TimePickerProps, 'onChange' | 'phase' | 'onPhaseChange' | 'supportingText'> {
  /** The committed time ("HH:MM"); `undefined` = none. */
  value?: string | undefined
  /**
   * Called with the next "HH:MM", or `undefined` when the input mode
   * clears both fields.
   */
  onChange?: (next: string | undefined) => void
  /** The active mode, controlled. */
  mode?: 'dial' | 'input'
  /**
   * Called when the toggle (or a controlled `mode` change) moves between
   * the dial and the input.
   */
  onModeChange?: (next: 'dial' | 'input') => void
  /** Helper text under whichever mode renders. */
  supportingText?: string
}

/**
 * One picker, both official modes: the dial, the text input, and the keyboard/clock
 * IconButton that swaps them. The committed VALUE and the dial PHASE survive the swap.
 */
export function SwitchableTimePicker(props: SwitchableTimePickerProps) {
  const tokens = useCompTokens<TimePickerTokenContract>(TIME_PICKER_TOKEN_NAME, TIME_PICKER_TOKENS)
  const inputTokens = useCompTokens<TimeInputTokenContract>(TIME_INPUT_TOKEN_NAME, TIME_INPUT_TOKENS)
  const md = useMaterialTheme()
  const mode = signal<'dial' | 'input'>('dial')
  const committed = signal<string | undefined>(normalizeTime(props.value))
  const phase = signal<TimePickerPhase>('hour')
  let lastEmitted = normalizeTime(props.value)

  effect(() => {
    const next = props.mode
    if (next !== undefined && next !== mode())
      mode.set(next)
  })
  effect(() => {
    const norm = normalizeTime(props.value)
    if (norm === lastEmitted)
      return
    lastEmitted = norm
    committed.set(norm)
  })

  const commit = (next: string | undefined) => {
    lastEmitted = next
    committed.set(next)
    props.onChange?.(next)
  }
  const setMode = (next: 'dial' | 'input') => {
    if (mode() === next)
      return
    mode.set(next)
    props.onModeChange?.(next)
  }

  const m = () =>
    timePickerMetrics(
      { picker: tokens, input: inputTokens },
      {
        kind: 'dial',
        vibrant: props.vibrant,
        contained: props.contained,
        is24: (props.variant ?? 24) === 24,
      },
    )
  const c = () =>
    timePickerColors({ picker: tokens, input: inputTokens }, { vibrant: props.vibrant })

  return (
    <View
      testID={props.testID}
      class={props.class}
      style={[
        {
          flexDirection: 'column',
          alignItems: 'stretch',
          padding: m().padding,
          backgroundColor: m().contained
            ? c().container
            : undefined,
          borderRadius: m().contained
            ? cornerRadiusFrom(md, m().containerShape, 0)
            : undefined,
          ...(m().contained && m().containerElevation.boxShadow
            ? { boxShadow: m().containerElevation.boxShadow }
            : {}),
        },
        props.style,
      ]}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          marginBottom: props.label != null
            ? 8
            : 0,
        }}
      >
        {props.label != null
          ? (
              <Text style={[
                tokens.headline.type(),
                { color: c().headline },
              ]}
              >{props.label}
              </Text>
            )
          : null}
      </View>
      <If when={mode() === 'dial'}>
        <TimePicker
          value={committed()}
          onChange={next => commit(next)}
          variant={props.variant}
          phase={phase()}
          onPhaseChange={next => phase.set(next)}
          autoSwitchToMinute={props.autoSwitchToMinute}
          disabled={props.disabled}
          vibrant={props.vibrant}
          contained={false}
          accessibilityLabel={props.accessibilityLabel}
          supportingText={props.supportingText}
          testID={props.testID
            ? `${props.testID}-clock`
            : undefined}
        />
      </If>
      <If when={mode() === 'input'}>
        <TimeInput
          value={committed()}
          onChange={next => commit(next)}
          variant={props.variant}
          disabled={props.disabled}
          vibrant={props.vibrant}
          accessibilityLabel={props.accessibilityLabel}
          supportingText={props.supportingText}
          steppers={false}
          testID={props.testID
            ? `${props.testID}-input`
            : undefined}
        />
      </If>
      {/* guidelines.md "Toggle between dial & input": the keyboard icon
          sits in the lower left. The 48dp frame is the hub target. */}
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'flex-start',
          marginTop: 8,
        }}
      >
        <IconButton
          variant="standard"
          disabled={props.disabled}
          style={{ width: CONTROL_TARGET, height: CONTROL_TARGET }}
          icon={(
            <ToggleGlyph
              name={mode() === 'dial'
                ? 'keyboard'
                : 'clock'}
              size={24}
            />
          )}
          accessibilityLabel={mode() === 'dial'
            ? 'Toggle input picker'
            : 'Toggle dial picker'}
          onPress={() => setMode(mode() === 'dial'
            ? 'input'
            : 'dial')}
          testID={props.testID
            ? `${props.testID}-toggle`
            : 'timepicker-toggle'}
        />
      </View>
    </View>
  )
}

// ---------------------------------------------------------------------------
// TimeScroll (the Expressive scrolling hour/minute fields)
// ---------------------------------------------------------------------------

export interface TimeScrollProps {
  /** Selected time ("HH:MM"); `undefined` renders 00:00. */
  value?: string
  onChange?: (next: string) => void
  variant?: TimePickerVariant
  disabled?: boolean
  /** Default false: the uncontained form is androidx's toggle overload. */
  contained?: boolean
  /** Optional caption above the fields. */
  label?: string
  supportingText?: string
  accessibilityLabel?: string
  testID?: string
  class?: string
  style?: any
}

/**
 * The MD3 Expressive scroll time picker: two wheel fields, hours and minutes, in
 * the vibrant style.
 */
export function TimeScroll(props: TimeScrollProps) {
  const tokens = useCompTokens<TimePickerTokenContract>(TIME_PICKER_TOKEN_NAME, TIME_PICKER_TOKENS)
  const inputTokens = useCompTokens<TimeInputTokenContract>(TIME_INPUT_TOKEN_NAME, TIME_INPUT_TOKENS)
  const md = useMaterialTheme()
  const variant = (): TimePickerVariant => props.variant ?? 24
  const is24 = () => variant() === 24
  const groupLabel = () => props.accessibilityLabel ?? props.label ?? 'Time'
  const hourValue = signal(0)
  const minuteValue = signal(0)
  const period = signal<AmPm>('AM')
  let lastEmitted: string | undefined = normalizeTime(props.value)

  const seed = (t: string | undefined) => {
    const p = parseTime(t ?? '00:00') ?? { hour: 0, minute: 0 }
    hourValue.set(p.hour)
    minuteValue.set(p.minute)
    period.set(p.hour < 12
      ? 'AM'
      : 'PM')
  }
  effect(() => {
    const norm = normalizeTime(props.value)
    if (norm === lastEmitted)
      return
    lastEmitted = norm
    seed(norm)
  })
  seed(lastEmitted)

  const commit = (h: number, m: number) => {
    const next = formatTime(h, m)
    if (next === lastEmitted)
      return
    lastEmitted = next
    props.onChange?.(next)
  }
  const setHour = (h: number) => {
    const next = ((h % 24) + 24) % 24
    hourValue.set(next)
    period.set(next < 12
      ? 'AM'
      : 'PM')
    commit(next, minuteValue())
  }
  const setMinute = (m: number) => {
    const next = ((m % 60) + 60) % 60
    minuteValue.set(next)
    commit(hourValue(), next)
  }

  const m = () =>
    timePickerMetrics(
      { picker: tokens, input: inputTokens },
      {
        kind: 'scroll',
        vibrant: true,
        contained: props.contained,
        is24: is24(),
      },
    )
  const c = () => timePickerColors({ picker: tokens, input: inputTokens }, { vibrant: true })
  const itemH = () => m().itemH

  /**
   * The item's text: 12h hours read 1..12 (androidx scrolls 12 items), the 24h
   * clock reads 0..23, minutes are zero-padded.
   */
  const hourItems = () => (is24()
    ? 24
    : 12)
  const hourIndex = () => {
    const h = hourValue()
    return is24()
      ? h
      : h % 12 === 0
        ? 11
        : (h % 12) - 1
  }
  const hourAt = (index: number) => (is24()
    ? index
    : index + 1)
  const hourFromIndex = (index: number) => {
    if (is24())
      return index
    return from12h(index + 1, period()) ?? hourValue()
  }

  return (
    <View
      testID={props.testID}
      class={props.class}
      style={[
        {
          flexDirection: 'column',
          alignItems: 'center',
          padding: props.contained === true
            ? m().padding
            : 0,
          backgroundColor: props.contained === true
            ? c().container
            : undefined,
          borderRadius: props.contained === true
            ? cornerRadiusFrom(md, m().containerShape, 0)
            : undefined,
          ...(props.contained === true && m().containerElevation.boxShadow
            ? { boxShadow: m().containerElevation.boxShadow }
            : {}),
        },
        props.style,
      ]}
    >
      {props.label != null
        ? (
            <View style={{ alignSelf: 'stretch', marginBottom: 8 }}>
              <Text style={[
                tokens.headline.type(),
                { color: c().headline },
              ]}
              >{props.label}
              </Text>
            </View>
          )
        : null}
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <ScrollField
          count={hourItems()}
          value={hourIndex()}
          onValueChange={index => setHour(hourFromIndex(index))}
          formatItem={index => String(hourAt(index))}
          itemHeight={itemH()}
          height={m().fieldH}
          width={m().fieldW}
          shape={tokens.vibrant.fieldShape() as CornerToken}
          containerColor={c().scrollContainer}
          contentColor={c().scrollContent}
          selectedContentColor={c().scrollSelectedContent}
          itemTypeRole={SCROLL_LABEL_TYPE_ROLE}
          selectedTypeRole={SCROLL_LABEL_TYPE_ROLE}
          selectedTypeSet="baseline"
          disabled={props.disabled}
          disabledContainerColor={c().scrollContainer}
          disabledContentColor={withAlpha(c().scrollContent, DISABLED_CONTENT_OPACITY)}
          disabledSelectedContentColor={withAlpha(c().scrollContent, DISABLED_CONTENT_OPACITY)}
          accessibilityLabel={`${groupLabel()} — hour`}
          testID={props.testID
            ? `${props.testID}-hour`
            : 'hour'}
        />
        <View style={{ width: m().sepW, alignItems: 'center', justifyContent: 'center' }}>
          <Text
            style={[
              tokens.timeSelector.separator.type(),
              { textAlign: 'center', color: c().inputSeparator },
            ]}
          >
            :
          </Text>
        </View>
        <ScrollField
          count={60}
          value={minuteValue()}
          onValueChange={setMinute}
          formatItem={index => String(index).padStart(2, '0')}
          itemHeight={itemH()}
          height={m().fieldH}
          width={m().fieldW}
          shape={tokens.vibrant.fieldShape() as CornerToken}
          containerColor={c().scrollContainer}
          contentColor={c().scrollContent}
          selectedContentColor={c().scrollSelectedContent}
          itemTypeRole={SCROLL_LABEL_TYPE_ROLE}
          selectedTypeRole={SCROLL_LABEL_TYPE_ROLE}
          selectedTypeSet="baseline"
          disabled={props.disabled}
          disabledContainerColor={c().scrollContainer}
          disabledContentColor={withAlpha(c().scrollContent, DISABLED_CONTENT_OPACITY)}
          disabledSelectedContentColor={withAlpha(c().scrollContent, DISABLED_CONTENT_OPACITY)}
          accessibilityLabel={`${groupLabel()} — minute`}
          testID={props.testID
            ? `${props.testID}-minute`
            : 'minute'}
        />
        <If when={!is24()}>
          <PeriodSelector
            value={period}
            onSelect={(next) => {
              period.set(next)
              setHour(from12h(dialFaceHour(hourValue()), next) ?? hourValue())
            }}
            disabled={props.disabled}
            width={m().periodW}
            height={m().periodH}
            shape={m().periodShape}
            colors={{
              selectedContainer: c().periodSelectedContainer,
              unselectedContainer: c().periodUnselectedContainer,
              selectedLabel: c().periodSelectedLabel,
              unselectedLabel: c().periodUnselectedLabel,
              outline: c().periodOutline,
            }}
            labelType={() => tokens.periodSelector.labelText.type()}
            outlineWidth={tokens.periodSelector.outline.width()}
            startGap={tokens.vibrant.periodTogglePadding()}
            testID={props.testID
              ? `${props.testID}-ampm`
              : 'timepicker-ampm'}
          />
        </If>
      </View>
      {props.supportingText != null
        ? (
            <View style={{ alignSelf: 'stretch', marginTop: SUPPORTING_TEXT_TOP_GAP }}>
              <Text style={[
                tokens.supportingText.type(),
                { color: c().supporting },
              ]}
              >
                {props.supportingText}
              </Text>
            </View>
          )
        : null}
    </View>
  )
}

// ---------------------------------------------------------------------------
// TimePickerDialog (modal draft + confirm)
// ---------------------------------------------------------------------------

export interface TimePickerDialogProps {
  /** Whether the dialog shows. */
  open: boolean
  /**
   * Called when the scrim is tapped or Escape pressed (closing is the
   * caller's job).
   */
  onDismiss?: () => void
  /** The committed time (local 24-hour "HH:MM"); `undefined` = none. */
  value?: string
  /**
   * Called when `confirm` is pressed, with the draft (may be `undefined` — a clear). Confirm
   * only runs while the inner buffers are valid or valid-empty.
   */
  onChange?: (next: string | undefined) => void
  /** Clock for the inner picker: 24 (default) or 12. */
  variant?: TimePickerVariant
  /** Which picker the card hosts: the text input (default) or the clock dial. */
  mode?: 'input' | 'dial'
  /** Stepper step for the inner TimeInput (see TimeInputProps). */
  minuteStep?: number
  /** Dialog title (default "Select time"). */
  headline?: string
  /**
   * The commit action; its `onPress` runs after the draft is committed via
   * `onChange` (close the dialog there). Omit for a look-at-only dialog.
   */
  confirm?: { label: string, onPress: () => void }
  /**
   * The visible Cancel action. Default: shown (label "Cancel") when the dialog has a
   * dismiss path; its press reports `onPress` if given, else `onDismiss`. `false` hides it.
   */
  cancel?: { label?: string, onPress?: () => void } | false
  testID?: string
  /** Extra classes for the card, merged after the component's own. */
  class?: string
  /** Style passthrough for the card. */
  style?: any
}

/**
 * The card's enter: fades in while growing from 80%. Neither source tokenizes
 * dialog motion.
 */
function cardEnter(timing: TimingPairing): import('nsh').MotionSpec {
  return {
    duration: timing.duration,
    easing: timing.easing,
    keyframes: {
      opacity: [0, 1],
      scale: [0.8, 1],
    },
  }
}

/** The card's exit: the mirror image (it never returns to the enter scale's 80%). */
function cardExit(timing: TimingPairing): import('nsh').MotionSpec {
  return {
    duration: timing.duration,
    easing: timing.easing,
    keyframes: {
      opacity: [1, 0],
      scale: [1, 0.9],
    },
  }
}

/**
 * The card width floor: the 12h fields row (280dp of content) plus the card's 48dp padding
 * is exactly 328 — the official container width is dynamic above it.
 */
const CARD_MIN_WIDTH = 328

/**
 * The dialog's dial needs the 256dp face plus the card chrome — the docs publish no number
 * (§Adaptive design only says "when there isn't enough vertical real estate"). Derived from
 * the rows: the portrait form is ~680pt tall, the landscape form ~540. Below its form's
 * threshold the dialog falls back to the input picker (§Density: never density on the dial).
 */
const DIALOG_DIAL_MIN_PORTRAIT = 680
const DIALOG_DIAL_MIN_LANDSCAPE = 540

/**
 * Modal time picker: the md.comp.dialog wrapper holding the headline, the draft in both
 * clocks, either picker bound to the draft, quick-pick chips and the confirm action. Edits
 * touch only the draft, which seeds from `value` at each open; confirm commits it (an
 * `undefined` draft commits a clear) and refuses an invalid pair.
 */
export function TimePickerDialog(props: TimePickerDialogProps) {
  // The overlay mounts when opened and stays mounted until its exit animation finishes, so
  // a close always animates out. The native modal layer is held open for the whole exit
  // (`ModalSurface.open` follows `mounted`). iOS VoiceOver containment is a framework gap
  // (no `accessibilityViewIsModal`), documented, not faked.
  const mounted = signal(false)
  effect(() => {
    if (props.open)
      mounted.set(true)
  })

  // One dismissal path for the native modal attempts, the scrim press and the
  // Cancel action: keyboard first, then the caller closes.
  const dismiss = () => {
    Keyboard.dismiss()
    props.onDismiss?.()
  }

  // Escape is the ONE native attempt a focused form field swallows: the
  // platform's input editing consumes the keydown before the modal's cancel, so
  // the family keeps a focus-independent binding on top of ModalSurface's native
  // onCancel.
  effect(() => {
    if (!props.open)
      return
    const unbind = keymap.bind('escape', dismiss, { when: 'always' })
    cleanup(unbind)
  })

  return (
    <If when={mounted()}>
      <ModalSurface
        open={mounted()}
        onDismissAttempt={dismiss}
        placement="center"
      >
        <TimePickerDialogOverlay
          {...props}
          onDismissAttempt={dismiss}
          onExited={() => mounted.set(false)}
        />
      </ModalSurface>
    </If>
  )
}

/**
 * The dialog's own props plus the unmount report and the scrim-report channel;
 * `{...props}` keeps every prop a getter, so the surface follows `open`.
 */
type TimePickerDialogOverlayProps = TimePickerDialogProps & {
  onExited: () => void
  /** The scrim press reports its reason through the same channel. */
  onDismissAttempt: (reason: 'backdrop') => void
}

/**
 * The dialog surface: scrim + card, each with its own motion. Mounted fresh per open, so
 * the enter motions replay AND the draft seeds from the current `value` at mount.
 */
function TimePickerDialogOverlay(props: TimePickerDialogOverlayProps) {
  const tokens = useCompTokens<TimeInputTokenContract>(TIME_INPUT_TOKEN_NAME, TIME_INPUT_TOKENS)
  const dialogTokens = useCompTokens<DialogTokenContract>(DIALOG_TOKEN_NAME, DIALOG_TOKENS)
  const md = useMaterialTheme()
  // One opacity spring on the default-effects token: NOT the enter/exit screen
  // pairings, which snap an opacity.
  const scrim = createSpringFade('defaultEffects', md)
  const card = createMotion({
    enter: cardEnter(enterOverlayFrom(md)),
  })

  // The draft + its validity are the overlay's own state: a fresh mount per open
  // seeds both (draft from `value`, read once at mount; validity starts true).
  const draft = signal<string | undefined>(normalizeTime(props.value))
  const draftValid = signal(true)

  // Exit bookkeeping: `exiting` marks an exit in flight (a re-open reverses
  // from the held progress); `seq` invalidates stale exits — only the LATEST
  // exit may report the unmount.
  let exiting = false
  const seq = { n: 0 }
  effect(() => {
    if (props.open) {
      seq.n++
      scrim.fadeIn() // re-targets an in-flight exit smoothly (one spring)
      if (exiting) {
        exiting = false
        void (async () => {
          card.play(await specFromCurrent(card, cardEnter(enterOverlayFrom(md))))
        })()
      }
      return
    }
    exiting = true
    const s = seq.n
    void (async () => {
      await Promise.all([
        scrim.fadeOut(),
        card.play(await specFromCurrent(card, cardExit(exitOverlayFrom(md)))),
      ])
      // Only the latest exit unmounts, and only while still closed.
      if (s === seq.n && !props.open)
        props.onExited()
    })()
  })

  const draftText = () => {
    const d = draft()
    return d === undefined
      ? 'No time selected'
      : `${d} · ${format12h(d) ?? d}`
  }

  const commit = () => {
    // Guard under the disabled button: a pair that went invalid between renders
    // can never commit text the user isn't seeing.
    if (!draftValid())
      return
    Keyboard.dismiss()
    props.onChange?.(draft())
    props.confirm?.onPress()
  }

  // accessibility.md §Initial focus: the first field reports its native ref from either
  // picker; this pass sets the screen-reader AND keyboard focus, and no field carries
  // `autoFocus` that could steal it. Guarded to run once per open.
  let firstNode: InputRef | undefined
  let focusedInitial = false
  effect(() => {
    if (!props.open || focusedInitial)
      return
    const node = firstNode
    if (!node)
      return
    focusedInitial = true
    setAccessibilityFocus(node)
    node.focus()
  })

  /** The dial's layout and whether its chrome fits that form's height; else the input picker. */
  const horizontal = () => {
    const win = windowSize()
    return win.width > win.height
  }
  const dialFits = () => windowSize().height >= (horizontal()
    ? DIALOG_DIAL_MIN_LANDSCAPE
    : DIALOG_DIAL_MIN_PORTRAIT)
  const dialMode = () => props.mode === 'dial' && dialFits()

  /** The visible Cancel; see the prop docs. */
  const cancelVisible = () => props.cancel !== false
    && (props.onDismiss !== undefined
      || (typeof props.cancel === 'object' && props.cancel.onPress !== undefined))
  const cancelLabel = () => typeof props.cancel === 'object'
    ? props.cancel.label ?? 'Cancel'
    : 'Cancel'
  const cancelPress = () => {
    Keyboard.dismiss()
    const custom = typeof props.cancel === 'object'
      ? props.cancel.onPress
      : undefined
    if (custom)
      custom()
    else
      props.onDismiss?.()
  }

  // Quick picks: unambiguous 24h labels regardless of the dialog's clock (the
  // draft line renders the current clock's form). No official rows.
  const quickPicks: { label: string, time: string | undefined, id: string }[] = [
    { label: 'Now', time: undefined, id: 'now' }, // resolved at press time
    { label: '09:00', time: '09:00', id: '0900' },
    { label: '12:00', time: '12:00', id: '1200' },
    { label: '18:00', time: '18:00', id: '1800' },
  ]

  return (
    <>
      {/* The family's scrim + card INSIDE the native modal popup (the
         ModalSurface centers the card; the scrim fills the layer). The
         scrim: M3 black @ 32% (androidx ScrimTokens.ContainerOpacity =
          0.32f; the time set has no scrim rows). A BACKDROP, not a control:
          it takes the outside press and reports it through the family's
          dismissal channel (`onDismissAttempt('backdrop')`), and is hidden
          from assistive tech and the Tab order (the audited dialog.tsx
          pattern — a labelled pressable scrim would be ONE iOS element and
          hide the card's controls). */}
      <View
        testID={props.testID
          ? `${props.testID}-scrim`
          : undefined}
        focusable={false}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        onPress={() => props.onDismissAttempt('backdrop')}
        style={[
          {
            position: 'absolute',
            left: 0,
            top: 0,
            right: 0,
            bottom: 0,
            backgroundColor: tokens.dialog.scrim(),
          },
          scrim.style,
        ]}
      />
      <View
        testID={props.testID}
        role="group"
        accessibilityLabel={props.headline ?? 'Select time'}
        focusable={false}
        class={props.class}
        style={[
          {
            alignSelf: 'center',
            minWidth: CARD_MIN_WIDTH,
            flexDirection: 'column',
            rowGap: 16,
            paddingTop: CARD_PADDING,
            paddingLeft: CARD_PADDING,
            paddingRight: CARD_PADDING,
            paddingBottom: CARD_PADDING,
            borderRadius: cornerRadiusFrom(md, tokens.container.shape(), CARD_MIN_WIDTH),
            backgroundColor: tokens.container.color(),
            ...(tokens.container.elevation().boxShadow
              ? { boxShadow: tokens.container.elevation().boxShadow }
              : {}),
          },
          card.style,
          props.style,
        ]}
      >
        <View testID={props.testID
          ? `${props.testID}-headline`
          : undefined}
        >
          <Text style={[
            dialogTokens.headline.type(),
            {
              color: tokens.dialog.title(),
            },
          ]}
          >
            {props.headline ?? 'Select time'}
          </Text>
        </View>
        <View testID={props.testID
          ? `${props.testID}-draft`
          : undefined}
        >
          <Text
            style={[
              dialogTokens.supportingText.type(),
              {
                color: tokens.dialog.supportingText(),
              },
            ]}
          >
            {draftText()}
          </Text>
        </View>
        <If when={dialMode()}>
          {/* The dial can express a complete time only, so nothing can be
             invalid: confirm stays enabled (draftValid starts true; only the
             input path flips it). The dial mounts as `<testID>-clock` so its
             number ids (`<testID>-clock-dial-hour-7`) never collide with the
             card's own testID. Its active display field reports the native
             ref for the initial-focus pass. */}
          <TimePicker
            value={draft()}
            onChange={next => draft.set(next)}
            variant={props.variant}
            activeFieldRef={(node) => {
              firstNode = node
            }}
            testID={props.testID
              ? `${props.testID}-clock`
              : undefined}
          />
        </If>
        <If when={!dialMode()}>
          {/* The input picker: the explicit `mode="input"` and the
             CONSTRAINED-viewport fallback (guidelines.md §Adaptive design /
             §Density: use an input picker, never density or scrolling on a
             dial that cannot fit — the thresholds above). Its visible-buffer
             validity gates confirm exactly like the standalone input mode;
             the hour field reports the initial-focus ref. */}
          <TimeInput
            value={draft()}
            onChange={next => draft.set(next)}
            onValidityChange={valid => draftValid.set(valid)}
            variant={props.variant}
            minuteStep={props.minuteStep}
            initialFocusRef={(node) => {
              firstNode = node
            }}
            testID={props.testID
              ? `${props.testID}-input`
              : undefined}
          />
        </If>
        <View style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          columnGap: 8,
          rowGap: 8,
        }}
        >
          {quickPicks.map(pick => (
            <Chip
              variant="suggestion"
              label={pick.label}
              onPress={() => draft.set(pick.time ?? nowTime())}
              testID={props.testID
                ? `${props.testID}-${pick.id}`
                : undefined}
            />
          ))}
        </View>
        {cancelVisible() || props.confirm != null
          ? (
              <View style={{ flexDirection: 'row', justifyContent: 'flex-end', columnGap: DIALOG_ACTIONS_GAP }}>
                {cancelVisible()
                  ? (
                      /* The Cancel text button: it dismisses through the family
                         path and never commits the draft. */
                      <Button
                        variant="text"
                        size="sm"
                        label={cancelLabel()}
                        onPress={cancelPress}
                        testID={props.testID
                          ? `${props.testID}-cancel`
                          : undefined}
                      />
                    )
                  : null}
                {props.confirm != null
                  ? (
                      <Button
                        variant="text"
                        size="sm"
                        label={props.confirm.label}
                        disabled={!draftValid()}
                        onPress={commit}
                        testID={props.testID
                          ? `${props.testID}-confirm`
                          : undefined}
                      />
                    )
                  : null}
              </View>
            )
          : null}
      </View>
    </>
  )
}
