/**
 * The time dialog overlay's read model: the draft and its validity, the open/exit bookkeeping on
 * the card and scrim timelines, the initial-focus pass, the adaptive dial gate and the action row's
 * rules — every member a closure over the SAME props object.
 *
 * References:
 * - .agents/skills/material-design/references/components/time-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/
 *   {TimePicker,TimePickerDialog,ScrollField}.kt, tokens/{TimePicker,TimeInput}Tokens.kt
 */

import type { InputRef, Motion } from 'nsh'
import type { createSpringFade } from '../../foundation/motion'
import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { DialogTokenContract } from '../dialog/tokens'
import type { TimeInputTokenContract } from './tokens'
import type { TimePickerDialogOverlayProps } from './types-dialog'

import { effect, Keyboard, setAccessibilityFocus, signal, windowSize } from 'nsh'
import { enterOverlayFrom, exitOverlayFrom, specFromCurrent } from '../../foundation/motion'
import { format12h, normalizeTime } from '../../foundation/time'
import { DIALOG_DIAL_MIN_LANDSCAPE, DIALOG_DIAL_MIN_PORTRAIT } from './constants'
import { cardEnter, cardExit } from './dialog-motion'

export function createTimePickerDialogModel(
  props: TimePickerDialogOverlayProps,
  input: {
    tokens: ComponentTokenTree<TimeInputTokenContract>
    dialogTokens: ComponentTokenTree<DialogTokenContract>
    md: BaseTheme
    card: Motion
    /** The scrim's fade (`./dialog-motion` builds the card; the overlay builds this spring). */
    scrim: ReturnType<typeof createSpringFade>
  },
) {
  const { tokens, dialogTokens, md, card, scrim } = input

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

  return {
    props,
    tokens,
    dialogTokens,
    md,
    card,
    scrim,
    draft,
    draftValid,
    draftText,
    commit,
    horizontal,
    dialFits,
    dialMode,
    cancelVisible,
    cancelLabel,
    cancelPress,
    /** The initial-focus registry both pickers write their first field's ref into. */
    setFirstNode: (node: InputRef) => {
      firstNode = node
    },
  }
}

export type TimePickerDialogModel = ReturnType<typeof createTimePickerDialogModel>
