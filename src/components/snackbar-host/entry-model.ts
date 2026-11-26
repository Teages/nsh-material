/**
 * A host row's reactive read model: the pill's entrance/exit handle, its resolved colors, the
 * measured line count, the swipe's offset and measurement, the one-report latch and the
 * announcement, timer, shortcut and exit effects. Every member is a closure over the SAME props
 * object — the row body runs once, so a style expression is where a read becomes a dependency.
 * Placement math stays out: `./entry` composes it, `./entry-gesture` owns the pointer.
 *
 * References:
 * - .agents/skills/material-design/references/components/snackbar/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Snackbar.kt,SnackbarHost.kt}
 */

import type { ViewRef } from 'nsh'
import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { SnackbarTokenContract } from '../snackbar/tokens'
import type { SnackbarEntry, SnackbarHostEntryProps } from './types'

import {
  announce,
  cleanup,
  computed,
  createAnimatedValue,
  effect,
  Keyboard,
  keymap,
  platform,
  signal,
  untracked,
} from 'nsh'
import { createSnackbarMotion, snackbarColors, snackbarDurationMs } from '../snackbar'
import { focusLatestSnackbarAction, registerSnackbarActionFocus } from '../snackbar/action-shortcut'

export function createSnackbarHostEntryModel(
  props: SnackbarHostEntryProps,
  input: {
    md: BaseTheme
    tokens: ComponentTokenTree<SnackbarTokenContract>
  },
) {
  const { md, tokens } = input
  // LIVE rows start hidden and enter; DEPARTING rows are born at rest and only exit.
  const pill = createSnackbarMotion({ atRest: props.departing, md })
  const colors = computed(() => snackbarColors(tokens))
  // Each live row records itself; Alt+G targets whichever appeared last.
  let actionNode: ViewRef | undefined
  effect(() => {
    if (props.departing || platform.os !== 'web' || props.entry.actionLabel == null)
      return
    const unregister = registerSnackbarActionFocus(() => actionNode?.focus())
    const unbind = keymap.bind(
      'alt+g',
      () => focusLatestSnackbarAction(),
      { when: 'always' },
    )
    cleanup(() => {
      unregister()
      unbind()
    })
  })
  const twoLines = signal(false)

  effect(() => {
    if (props.departing)
      return
    announce(props.entry.message)
  })

  effect(() => {
    if (!props.departing)
      pill.enter()
  })

  const x = createAnimatedValue(0)
  // The swipe-distance threshold; 0 until the first layout, so only velocity can dismiss.
  let rowWidth = 0
  // One-report latch: a timer or press during the slide-out loses the race.
  let reported = false

  /** The report-time capture of the entry, untracked so a same-id change cannot reset a clock. */
  const snapshot = () => untracked(() => props.entry)

  /** The report pair: snapshot into the exiting overlay, then report the dismissal. */
  const report = (entry: SnackbarEntry, swiped?: boolean) => {
    props.onDepart?.(entry, swiped)
    props.onDismiss?.(entry.id)
  }

  // One timeout per mounted LIVE entry, cleared on unmount, never restarted: the
  // payload is captured `untracked` (a same-id change must not reset the clock)
  // and the id is captured too, so `onDismiss` always names the timer's entry.
  // A DEPARTING row runs no timer. Indefinite entries run none.
  effect(() => {
    if (props.departing)
      return
    const entry = snapshot()
    const ms = snackbarDurationMs(entry.duration, entry.actionLabel != null)
    if (ms == null)
      return
    const timer = setTimeout(() => {
      if (reported)
        return
      report(entry)
    }, ms)
    cleanup(() => clearTimeout(timer))
  })

  const pressAction = () => {
    if (props.departing || reported)
      return
    Keyboard.dismiss()
    // NOTE: capture FIRST — `onAction` may change the queue synchronously, and
    // the follow-up `onDismiss` must name the pressed entry; the snapshot makes
    // the parent's synchronous removal hand the row straight to its exit.
    const entry = snapshot()
    props.onDepart?.(entry)
    props.onAction?.(entry.id)
    props.onDismiss?.(entry.id)
  }

  /** The same normal dismiss path as an action press, without the action. */
  const pressDismiss = () => {
    if (props.departing || reported)
      return
    report(snapshot())
  }

  // DEPARTING rows play the exit, then ask to be unmounted; a row re-added
  // mid-exit must not be removed. A SWIPED snapshot is already off-screen, so it
  // skips the drop-and-fade (replaying it would re-enter the pill) and drops.
  effect(() => {
    if (!props.departing)
      return
    const entryId = untracked(() => props.entry).id
    if (props.swiped) {
      props.onExited?.(entryId)
      return
    }
    void (async () => {
      await pill.exit()
      if (props.departing)
        props.onExited?.(entryId)
    })()
  })

  return {
    motion: pill,
    colors,
    twoLines,
    /** The swipe offset the pan writes and the settle/exit springs read. */
    x,
    /** The measured row width the swipe-distance threshold reads. */
    rowWidth: () => rowWidth,
    /** Whether a report already left this row — a timer, a press or a committed swipe. */
    reported: () => reported,
    snapshot,
    report,
    /** The committing swipe's latch: an in-flight timer or press loses the race. */
    claimReport() {
      reported = true
    },
    /** The body's laid-out line count, which selects the two-line height row. */
    setLines(lines: number) {
      twoLines.set(lines > 1)
    },
    /** The row's laid-out width, written by the LIVE row's `onLayout`. */
    setRowWidth(width: number) {
      rowWidth = width
    },
    /** The Alt+G shortcut's target, written by the body's `ref` callback. */
    setActionRef(node: ViewRef) {
      actionNode = node
    },
    pressAction,
    pressDismiss,
  }
}

export type SnackbarHostEntryModel = ReturnType<typeof createSnackbarHostEntryModel>
