/**
 * The modal date RANGE picker: the range grid (or its two date-input fields)
 * on the audited native modal layer, with the range header, the calendar/input
 * mode switch, the divider and the text-button actions.
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/
 *   {specs,guidelines,accessibility}.md — "On compact breakpoints, such as
 *   mobile, a full-screen modal date picker is recommended ... They're often
 *   used for selecting a date range" (guidelines §Modal date picker); the
 *   modal anatomy "1. Headline 2. Supporting text 3. Icon button 4. Container
 *   5. Text button 6. Icon button 7. Divider 8. Day of week labels ..."
 *   (guidelines.md:111); §Use cases "Enter dates manually by inputting text,
 *   without using the picker" and "On the modal date picker, the date input
 *   option should be available using the edit icon" (accessibility.md:19-25);
 *   §Accessible date input "Automatically format the date after the user hits
 *   Enter or navigates out of the text field. Don't automatically format the
 *   date ... while the user is typing" (accessibility.md:52-54).
 * - .agents/skills/material-3/references/androidx-material3/
 *   {DateRangePicker,DateRangeInput,DatePicker}.kt — the headline
 *   (DateRangePicker.kt:414-522), the two fields labelled "Start date"/
 *   "End date" with a "{label}, {pattern}" description (DateRangeInput.kt:
 *   76-121) and the range validation "start after end / end before start"
 *   (DateInput.kt:333-343).
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   DatePickerModalTokens.kt — the modal card and header rows (shared with the
 *   date picker: the range picker is the same modal, so this file reads the
 *   `comp.datePicker` modal rows — the SearchView-embeds-SearchBar precedent).
 * - .zcode/ledger-notes.md — R12's modal-layer ruling, R17's input-state and
 *   dropdown records.
 */

import type { JSX } from 'nsh'

import type { DateInputState } from '../date-picker'
import type { DatePickerTokenContract } from '../date-picker/tokens'
import type { DateRangePickerDialogProps } from './dialog-types'
import type { DateRangePickerTokenContract } from './tokens'
import { cleanup, createMotion, effect, Keyboard, keymap, signal, View } from 'nsh'
import { isSelectableISO, normalizeISO } from '../../foundation/calendar'
import { ModalSurface } from '../../foundation/modal-surface'
import {
  createSpringFade,
  enterOverlayFrom,
  exitOverlayFrom,
  specFromCurrent,
} from '../../foundation/motion'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { cornerRadiusFrom } from '../../foundation/token/read'
import { Button, IconButton } from '../button'
import {
  createDateInputState,
  DATE_PICKER_TOKEN_NAME,
  DATE_PICKER_TOKENS,
  GRID_HORIZONTAL_PADDING,
} from '../date-picker'
import { Divider } from '../divider'
import { TextField } from '../text-field'
import { DateRangeHeadline } from './headline'
import { DateRangePicker } from './index'
import { DATE_RANGE_PICKER_TOKEN_NAME, DATE_RANGE_PICKER_TOKENS } from './tokens'

/**
 * The card's enter: fades in while growing from 80% (the M3 dialog scale-in
 * approximation — the Dialog's documented values, no numeric spec in either
 * date-picker source; the date picker's own dialogs use the same pair).
 */
function cardEnter(timing: import('../../foundation/motion').TimingPairing): import('nsh').MotionSpec {
  return {
    duration: timing.duration,
    easing: timing.easing,
    keyframes: {
      opacity: [0, 1],
      scale: [0.8, 1],
    },
  }
}

/** The card's exit: the mirror image — shrinks to 90% while fading out. */
function cardExit(timing: import('../../foundation/motion').TimingPairing): import('nsh').MotionSpec {
  return {
    duration: timing.duration,
    easing: timing.easing,
    keyframes: {
      opacity: [1, 0],
      scale: [1, 0.9],
    },
  }
}

/** The range's spoken/typed validation for the two manual-entry fields. */
function rangeInputErrors(
  start: DateInputState,
  end: DateInputState,
): { start?: string, end?: string } {
  // androidx DateInput.kt:333-343 — "start after end" and "end before start"
  // are the range input's two cross-field errors (strings.xml is not in the
  // vendored source, so the family states the same meaning in its own words).
  const s = start.draftISO()
  const e = end.draftISO()
  if (s === undefined || e === undefined)
    return {}
  if (s > e)
    return { start: 'Start date must be on or before the end date.', end: 'End date must be on or after the start date.' }
  return {}
}

/**
 * The modal range picker. The draft range is owned here (day presses and the
 * two fields write it); `onChange` fires only when the confirm action is
 * pressed, and closing discards an uncommitted draft (the date-picker dialog's
 * confirm policy, unchanged for the range). Reopening re-seeds the draft from
 * `start`/`end`.
 */
export function DateRangePickerDialog(props: DateRangePickerDialogProps) {
  // The native layer mounts while the family's lifecycle says shown and stays
  // mounted through the exit animation (the Dialog/ModalSurface pattern).
  const mounted = signal(false)
  effect(() => {
    if (props.open)
      mounted.set(true)
  })

  // The draft range: day presses and the input fields write it; confirm
  // commits it. Reseeded on every opening.
  const draft = signal<{ start?: string, end?: string }>({
    start: normalizeISO(props.start),
    end: normalizeISO(props.end),
  })
  effect(() => {
    if (!props.open)
      return
    draft.set({
      start: normalizeISO(props.start),
      end: normalizeISO(props.end),
    })
  })

  // One dismissal path: the scrim press, the native attempts (Escape, back,
  // the iOS sheet swipe — routed by ModalSurface's onDismissAttempt) and the
  // family's dismiss button all land here.
  const dismiss = signal<() => void>(() => {})
  dismiss.set(() => {
    Keyboard.dismiss()
    props.onDismiss?.()
  })

  // Escape is the one native attempt a focused text field swallows (the
  // audited Escape-while-editing rule), so the family keeps a
  // focus-independent binding while the dialog shows.
  effect(() => {
    if (!props.open)
      return
    const unbind = keymap.bind('escape', () => dismiss()(), { when: 'always' })
    cleanup(unbind)
  })

  return (
    <If when={mounted()}>
      <ModalSurface
        open={mounted()}
        onDismissAttempt={() => dismiss()()}
        placement="center"
        style={{ padding: GRID_HORIZONTAL_PADDING }}
      >
        <RangeDialogSurface
          {...props}
          draft={draft}
          onExited={() => mounted.set(false)}
        />
      </ModalSurface>
    </If>
  )
}

/** The mounted surface's props: the dialog's own plus the draft and the unmount report. */
type RangeDialogSurfaceProps = DateRangePickerDialogProps & {
  draft: import('nsh').Signal<{ start?: string, end?: string }>
  onExited: () => void
}

/**
 * The dialog card: scrim + card, each with its own motion. Mounted fresh per
 * open (the `<If>` above re-creates it), so the enter motions replay on every
 * opening.
 */
function RangeDialogSurface(props: RangeDialogSurfaceProps) {
  // The card chrome is the date picker's modal set: the range picker is the
  // same modal (md.comp.date-picker.modal.container/header.*), and reading it
  // here keeps one card definition (the SearchView-embeds-SearchBar
  // precedent for cross-family token reads).
  const picker = useCompTokens<DatePickerTokenContract>(DATE_PICKER_TOKEN_NAME, DATE_PICKER_TOKENS)
  const range = useCompTokens<DateRangePickerTokenContract>(
    DATE_RANGE_PICKER_TOKEN_NAME,
    DATE_RANGE_PICKER_TOKENS,
  )
  const md = useMaterialTheme()
  const container = picker.modal.container
  const scrim = createSpringFade('defaultEffects', md)
  const card = createMotion({
    enter: cardEnter(enterOverlayFrom(md)),
  })

  // Exit bookkeeping (the Dialog pattern): only the LATEST exit may report the
  // unmount, and only while still closed.
  let exiting = false
  const seq = { n: 0 }
  effect(() => {
    if (props.open) {
      seq.n++
      scrim.fadeIn()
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
      if (s === seq.n && !props.open)
        props.onExited()
    })()
  })

  const draft = props.draft
  // The display-mode switch (accessibility.md §Use cases: the edit icon on the
  // modal picker opens the manual entry; the calendar glyph swaps back —
  // DatePicker.kt DisplayModeToggleButton, the date-picker family's landed
  // switch).
  const mode = signal<'calendar' | 'input'>('calendar')
  // The two MM/DD/YYYY buffers, sharing the date picker's entry rules
  // (`createDateInputState`, autoFormat=false: accessibility.md:52-54 — format
  // on Enter/blur, never while typing).
  const startInput = createDateInputState(draft().start, props, false)
  const endInput = createDateInputState(draft().end, props, false)
  // Field focus gates the commit bindings (keymap is app-wide).
  const startFocused = signal(false)
  const endFocused = signal(false)

  const commitStart = () => {
    const iso = startInput.draftISO()
    if (!startInput.draftValid() || rangeInputErrors(startInput, endInput).start !== undefined)
      return
    startInput.resetFrom(iso)
    if (iso === draft().start && draft().end === undefined)
      return
    draft.set({ start: iso, end: draft().end })
  }
  const commitEnd = () => {
    const iso = endInput.draftISO()
    if (!endInput.draftValid() || rangeInputErrors(startInput, endInput).end !== undefined)
      return
    endInput.resetFrom(iso)
    draft.set({ start: draft().start, end: iso })
  }

  // Enter commits a focused field without waiting for blur (the date-picker
  // dialogs' rule).
  effect(() => {
    if (!startFocused() && !endFocused())
      return
    const unbind = keymap.bind(
      'enter',
      () => (startFocused()
        ? commitStart()
        : commitEnd()),
      { when: 'always' },
    )
    cleanup(unbind)
  })

  const toggleMode = () => {
    if (mode() === 'input') {
      mode.set('calendar')
      return
    }
    startInput.resetFrom(draft().start)
    endInput.resetFrom(draft().end)
    mode.set('input')
  }

  const commitValue = (value: { start?: string, end?: string }) => {
    const ok = (iso: string | undefined) =>
      iso === undefined || isSelectableISO(iso, props.min, props.max, props.disabledDates)
    if (!ok(value.start) || !ok(value.end))
      return
    if (value.start !== undefined && value.end !== undefined && value.start > value.end)
      return
    Keyboard.dismiss()
    props.onChange?.(value)
    props.confirm?.onPress()
  }

  const canConfirm = () => {
    const value = draft()
    const ok = (iso: string | undefined) =>
      iso === undefined || isSelectableISO(iso, props.min, props.max, props.disabledDates)
    if (!ok(value.start) || !ok(value.end))
      return false
    return value.start === undefined || value.end === undefined || value.start <= value.end
  }

  const headline = () => props.headline ?? 'Select date range'
  const startError = () => startInput.errorText() ?? rangeInputErrors(startInput, endInput).start
  const endError = () => endInput.errorText() ?? rangeInputErrors(startInput, endInput).end

  const field = (which: 'start' | 'end'): JSX.Element => {
    const state = which === 'start'
      ? startInput
      : endInput
    const label = which === 'start'
      ? 'Start date'
      : 'End date'
    return (
      <TextField
        variant="outlined"
        label={label}
        // date-pickers/accessibility.md §Labeling elements: the field's name
        // states its purpose and the helper text specifies the format —
        // androidx composes "{label}, {pattern}" as the description
        // (DateRangeInput.kt:79-80).
        accessibilityLabel={`${label}, MM/DD/YYYY`}
        placeholder="MM/DD/YYYY"
        value={state.text()}
        onChange={({ value: raw }) => state.setText(raw)}
        error={(which === 'start'
          ? startError()
          : endError()) != null}
        supportingText={(which === 'start'
          ? startError()
          : endError()) ?? 'MM/DD/YYYY'}
        onFocusChange={(focused) => {
          if (which === 'start')
            startFocused.set(focused)
          else endFocused.set(focused)
          if (!focused) {
            if (which === 'start')
              commitStart()
            else commitEnd()
          }
        }}
        testID={props.testID
          ? `${props.testID}-${which}-input`
          : undefined}
      />
    )
  }

  return (
    <View
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        right: 0,
        bottom: 0,
        justifyContent: 'center',
      }}
    >
      {/* The scrim: md.sys.color.scrim @ 32% (androidx ScrimDefaults) — a
          BACKDROP, hidden from assistive technologies and the Tab order (the
          Dialog ruling): the card's own controls dismiss it. */}
      <View
        testID={props.testID
          ? `${props.testID}-scrim`
          : undefined}
        focusable={false}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[
          {
            position: 'absolute',
            left: 0,
            top: 0,
            right: 0,
            bottom: 0,
            backgroundColor: picker.scrim(),
          },
          scrim.style,
        ]}
        onPress={() => props.onDismiss?.()}
      />
      <View
        testID={props.testID}
        // nsh has no dialog/alertdialog role: a named `group` is the honest
        // label channel (the audited ruling — a container role, so the grid
        // inside remains reachable).
        role="group"
        accessibilityLabel={headline()}
        focusable={false}
        class={props.class}
        style={[
          {
            alignSelf: 'center',
            width: container.width(),
            borderRadius: cornerRadiusFrom(md, container.shape(), container.width()),
            backgroundColor: container.color(),
            ...(container.elevation().boxShadow === null
              ? {}
              : { boxShadow: container.elevation().boxShadow ?? undefined }),
          },
          card.style,
          props.style,
        ]}
      >
        {/* The header: the range headline (start – end) and the mode switch
            (the hub's modal range anatomy: headline, supporting text, icon
            button). The supporting text rides the headline's own label slot;
            the 128dp header box is the range set's row. */}
        <View
          style={{
            height: range.rangeSelection.header.container.height(),
            flexDirection: 'row',
            alignItems: 'flex-start',
            paddingLeft: GRID_HORIZONTAL_PADDING,
            paddingRight: GRID_HORIZONTAL_PADDING / 2,
            paddingTop: 12,
          }}
        >
          <View style={{ flex: 1 }}>
            <DateRangeHeadline
              start={draft().start}
              end={draft().end}
              label={headline()}
              testID={props.testID
                ? `${props.testID}-headline`
                : undefined}
            />
          </View>
          <IconButton
            variant="standard"
            icon={mode() === 'input'
              ? 'event'
              : 'edit'}
            accessibilityLabel={mode() === 'input'
              ? 'Switch to calendar'
              : 'Switch to date input'}
            onPress={toggleMode}
            testID={props.testID
              ? `${props.testID}-mode`
              : undefined}
          />
        </View>
        {mode() === 'input'
          ? (
              <View
                style={{
                  flexDirection: 'row',
                  columnGap: 8,
                  paddingLeft: GRID_HORIZONTAL_PADDING,
                  paddingRight: GRID_HORIZONTAL_PADDING,
                  paddingBottom: 8,
                }}
              >
                <View style={{ flex: 1 }}>{field('start')}</View>
                <View style={{ flex: 1 }}>{field('end')}</View>
              </View>
            )
          : (
              <View
                style={{
                  paddingLeft: GRID_HORIZONTAL_PADDING,
                  paddingRight: GRID_HORIZONTAL_PADDING,
                }}
              >
                <DateRangePicker
                  header={false}
                  focusOnMount
                  start={draft().start}
                  end={draft().end}
                  onChange={({ start, end }) => draft.set({ start, end })}
                  min={props.min}
                  max={props.max}
                  disabledDates={props.disabledDates}
                  startWeekday={props.startWeekday}
                  testID={props.testID
                    ? `${props.testID}-picker`
                    : undefined}
                />
              </View>
            )}
        <Divider
          testID={props.testID
            ? `${props.testID}-divider`
            : undefined}
          style={{
            marginLeft: GRID_HORIZONTAL_PADDING,
            marginRight: GRID_HORIZONTAL_PADDING,
          }}
        />
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'flex-end',
            columnGap: 8,
            paddingLeft: GRID_HORIZONTAL_PADDING,
            paddingRight: GRID_HORIZONTAL_PADDING,
            paddingTop: 8,
            paddingBottom: 8,
          }}
        >
          {props.dismiss === undefined
            ? null
            : (
                <Button
                  variant="text"
                  size="sm"
                  label={props.dismiss.label}
                  onPress={() => {
                    props.dismiss?.onPress?.()
                    props.onDismiss?.()
                  }}
                  testID={props.testID
                    ? `${props.testID}-dismiss`
                    : undefined}
                />
              )}
          {props.confirm === undefined
            ? null
            : (
                <Button
                  variant="text"
                  size="sm"
                  label={props.confirm.label}
                  disabled={!canConfirm()}
                  onPress={() => commitValue(draft())}
                  testID={props.testID
                    ? `${props.testID}-confirm`
                    : undefined}
                />
              )}
        </View>
      </View>
    </View>
  )
}
