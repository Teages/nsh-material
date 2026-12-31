/**
 * The time dialog overlay's read model: the draft and its validity, the initial-focus pass, the
 * adaptive dial gate and the action row's rules — every member a closure over the SAME props object
 * (the card and scrim transition it binds is `../../foundation/modal-transition`, in the overlay).
 *
 * References:
 * - .agents/skills/material-design/references/components/time-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {TimePicker,TimePickerDialog,ScrollField}.kt, tokens/{TimePicker,TimeInput}Tokens.kt
 */

import type { Motion, ViewRef } from 'nsh'
import type { createSpringFade } from '../../foundation/motion'
import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { DialogTokenContract } from '../dialog/tokens'
import type { TimeInputTokenContract } from './tokens'
import type { TimePickerDialogOverlayProps } from './types-dialog'

import { effect, Keyboard, setAccessibilityFocus, signal, untracked, windowSize } from 'nsh'
import { format12h, normalizeTime } from '../../foundation/time'
import { DIALOG_DIAL_MIN_LANDSCAPE, DIALOG_DIAL_MIN_PORTRAIT } from './constants'

export function createTimePickerDialogModel(
  props: TimePickerDialogOverlayProps,
  input: {
    tokens: ComponentTokenTree<TimeInputTokenContract>
    dialogTokens: ComponentTokenTree<DialogTokenContract>
    md: BaseTheme
    card: Motion
    /** The scrim's fade (`../../foundation/modal-transition` builds both handles, in the overlay). */
    scrim: ReturnType<typeof createSpringFade>
  },
) {
  const { tokens, dialogTokens, md, card, scrim } = input

  // The draft + its validity are the overlay's own state: a fresh mount per open
  // seeds both (draft from `value`, read once at mount; validity starts true).
  const draft = signal<string | undefined>(normalizeTime(props.value))
  const draftValid = signal(true)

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

  // accessibility.md §Initial focus: "Initial focus lands on the hour field" — the first control
  // reports its native ref from either picker (the dial's hour toggle, the input's hour field);
  // this pass sets the screen-reader AND keyboard focus, and no field carries `autoFocus` that
  // could steal it. Guarded to run once per open.
  let firstNode: ViewRef | undefined
  let focusedInitial = false
  effect(() => {
    if (!props.open || focusedInitial)
      return
    const node = firstNode
    if (!node)
      return
    focusedInitial = true
    untracked(() => {
      setAccessibilityFocus(node)
      node.focus()
    })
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
    /** The initial-focus registry both pickers write their first control's ref into. */
    setFirstNode: (node: ViewRef) => {
      firstNode = node
    },
  }
}

export type TimePickerDialogModel = ReturnType<typeof createTimePickerDialogModel>
