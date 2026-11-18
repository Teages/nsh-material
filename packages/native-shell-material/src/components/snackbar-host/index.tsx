/**
 * MD3 snackbar host: a controlled queueing container over the ./snackbar pill.
 *
 * References:
 * - .agents/skills/material-design/references/components/snackbar/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/{Snackbar.kt,SnackbarHost.kt}
 *
 * NOTE: the host REPORTS, it never mutates `queue` — the parent removes the id
 * in `onDismiss` (androidx's SnackbarHostState owns that removal itself). An
 * action press calls `onAction(id)` then `onDismiss(id)`, the id captured first
 * so a synchronous queue change cannot retarget them. A departed row plays its
 * exit in an EXITING OVERLAY before unmounting; a swipe latches first so its
 * timer/press cannot double-report. No `role="alert"`: a labelled non-container
 * view is an iOS accessibility LEAF that would hide the controls.
 */

import type { ViewRef } from 'nsh'
import type { SnackbarDurationName } from '../snackbar'
import type { SnackbarTokenContract } from '../snackbar/tokens'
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
  View,
} from 'nsh'
import {
  exitOverlayFrom,
  springPresetFrom,
  springTo,
  SWIPE_DISMISS_DISTANCE,
  SWIPE_DISMISS_VELOCITY,
  timingTo,
} from '../../foundation/motion'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import {
  createSnackbarMotion,
  snackbarColors,
  snackbarContainerStyle,
  snackbarDurationMs,

  SnackbarPillBody,
} from '../snackbar'
import { focusLatestSnackbarAction, registerSnackbarActionFocus } from '../snackbar/action-shortcut'
import { SNACKBAR_EDGE_MARGIN, SNACKBAR_MAX_WIDTH, snackbarFillsLane } from '../snackbar/placement'
import { SNACKBAR_TOKENS } from '../snackbar/tokens'

export interface SnackbarEntry {
  id: string
  message: string
  actionLabel?: string
  actionOnNewLine?: boolean
  /** Ms, or a preset. Default: androidx — 4000ms without an action, indefinite with one. */
  duration?: number | SnackbarDurationName
  /** A trailing 24dp close button whose press reports onDismiss(id). */
  withDismissAction?: boolean
}

export interface SnackbarHostProps {
  /** The controlled queue, oldest first; the host renders `queue[0 .. maxVisible-1]`. */
  queue: SnackbarEntry[]
  /** A timer fired, or an action was pressed. Remove the entry from `queue` here. */
  onDismiss?: (id: string) => void
  onAction?: (id: string) => void
  /** Default 1 (the hub's one-at-a-time guidance); >1 stacks oldest first. */
  maxVisible?: number
  testID?: string
  class?: string
  style?: any
}

/** A snapshot in the exiting overlay, with whether the row already slid off-screen. */
interface DepartingEntry { entry: SnackbarEntry, swiped?: boolean }

/** One row: the pill plus its per-mount timer, born either LIVE or DEPARTING. */
function SnackbarHostEntry(props: {
  entry: SnackbarEntry
  departing: boolean
  /** A departing row that already slid off-screen skips the exit and drops at once. */
  swiped?: boolean
  /** Report-time capture into the exiting overlay before onDismiss runs (LIVE rows). */
  onDepart?: (entry: SnackbarEntry, swiped?: boolean) => void
  onExited?: (id: string) => void
  onDismiss?: (id: string) => void
  onAction?: (id: string) => void
  fillLane?: boolean
  testID?: string
}) {
  // LIVE rows start hidden and enter; DEPARTING rows are born at rest and only exit.
  const md = useMaterialTheme()
  const pill = createSnackbarMotion({ atRest: props.departing, md })
  const tokens = useCompTokens<SnackbarTokenContract>('snackbar', SNACKBAR_TOKENS)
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

  // One timeout per mounted LIVE entry, cleared on unmount, never restarted: the
  // payload is captured `untracked` (a same-id change must not reset the clock)
  // and the id is captured too, so `onDismiss` always names the timer's entry.
  // A DEPARTING row runs no timer. Indefinite entries run none.
  effect(() => {
    if (props.departing)
      return
    const entry = untracked(() => props.entry)
    const entryId = entry.id
    const ms = snackbarDurationMs(entry.duration, entry.actionLabel != null)
    if (ms == null)
      return
    const timer = setTimeout(() => {
      if (reported)
        return
      props.onDepart?.(entry)
      props.onDismiss?.(entryId)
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
    const entry = untracked(() => props.entry)
    props.onDepart?.(entry)
    props.onAction?.(entry.id)
    props.onDismiss?.(entry.id)
  }

  /** The same normal dismiss path as an action press, without the action. */
  const pressDismiss = () => {
    if (props.departing || reported)
      return
    const entry = untracked(() => props.entry)
    props.onDepart?.(entry)
    props.onDismiss?.(entry.id)
  }

  /**
   * Release of a swipe. Thresholds are engineering approximations (./motion — no
   * spec numbers): a fling past SWIPE_DISMISS_VELOCITY or a drag past
   * SWIPE_DISMISS_DISTANCE commits; a short/cancelled drag springs back.
   */
  const panEnd = (e: import('nsh').PanEvent) => {
    if (reported)
      return
    const settle = () => springTo(x, 0, {
      ...springPresetFrom(md, 'defaultSpatial'),
      velocity: e.velocity.x,
    })
    if (e.cancelled)
      return settle()
    const at = e.value?.x ?? 0
    const dragged = rowWidth > 0 && Math.abs(at) > rowWidth * SWIPE_DISMISS_DISTANCE
    if (!dragged && Math.abs(e.velocity.x) <= SWIPE_DISMISS_VELOCITY)
      return settle()
    reported = true
    const entry = untracked(() => props.entry)
    // The committing criterion decides the direction: fling velocity, else drag position.
    const target
      = (Math.abs(e.velocity.x) > SWIPE_DISMISS_VELOCITY
        ? e.velocity.x
        : at) < 0
        ? -rowWidth
        : rowWidth
    void (async () => {
      await timingTo(x, target, exitOverlayFrom(md))
      props.onDepart?.(entry, true)
      props.onDismiss?.(entry.id)
    })()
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

  return (
    <View
      testID={props.testID}
      // Swipe only on LIVE rows; presses coexist with the pan natively.
      {...(props.departing
        ? {}
        : {
            pan: { x },
            onPanEnd: panEnd,
            onLayout: ({ bounds }: { bounds: import('nsh').Bounds }) => {
              rowWidth = bounds.size.width
            },
          })}
      // A swiped departing row is already off-screen: invisible, no motion style,
      // so even a pre-effect frame cannot flash it at its resting spot.
      style={[
        props.swiped
          ? { opacity: 0 }
          : pill.style,
        snackbarContainerStyle(md, tokens, colors, twoLines()),
        {
          maxWidth: SNACKBAR_MAX_WIDTH,
          flexShrink: 1,
          alignSelf: props.fillLane ? 'stretch' : 'flex-start',
          width: props.fillLane ? '100%' : 'fit-content',
        },
      ]}
    >
      <SnackbarPillBody
        message={props.entry.message}
        actionLabel={props.entry.actionLabel}
        onActionPress={pressAction}
        withDismissAction={props.entry.withDismissAction}
        onDismissPress={pressDismiss}
        actionOnNewLine={props.entry.actionOnNewLine}
        actionRef={(node) => {
          actionNode = node
        }}
        colors={colors}
        tokens={tokens}
        onLines={lines => twoLines.set(lines > 1)}
        fillWidth={props.fillLane === true}
        testID={props.testID}
      />
    </View>
  )
}

export function SnackbarHost(props: SnackbarHostProps) {
  const max = () => Math.max(1, Math.floor(props.maxVisible ?? 1))
  const visible = () => props.queue.slice(0, max())
  const laneWidth = signal(0)
  const fill = () => snackbarFillsLane(laneWidth())

  // The EXITING OVERLAY: id → snapshot of departed rows playing their exit.
  const exiting = signal(new Map<string, DepartingEntry>())
  // The last rendered ids with their departing mark — the safety net's mirror,
  // so a swiped row cannot come back flag-less and replay a visible exit.
  const prevRendered = new Map<string, DepartingEntry>()

  // Snapshot parent-driven departures and cancel ids that returned; `exiting` is
  // read untracked because this effect writes it. Runs after render, as the net.
  effect(() => {
    const vis = visible()
    const ids = new Set(vis.map(e => e.id))
    const current = untracked(() => exiting())
    for (const [id, rendered] of prevRendered) {
      if (!ids.has(id) && !current.has(id)) {
        exiting.update((m) => {
          const next = new Map(m)
          next.set(id, rendered)
          return next
        })
      }
    }
    let changed = false
    const next = new Map(current)
    for (const id of ids) {
      if (next.delete(id))
        changed = true
    }
    if (changed)
      exiting.set(next)
    prevRendered.clear()
    for (const e of vis) prevRendered.set(e.id, { entry: e })
  })

  const dropExited = (id: string) => {
    exiting.update((m) => {
      if (!m.has(id))
        return m
      const next = new Map(m)
      next.delete(id)
      return next
    })
  }

  const live = () => visible()
  const exitingRows = () => {
    const ids = new Set(visible().map(e => e.id))
    return [
      ...exiting().values(),
    ].filter(de => !ids.has(de.entry.id))
  }

  return (
    <If when={live().length > 0 || exitingRows().length > 0}>
      <View
        testID={props.testID}
        class={props.class}
        onLayout={({ bounds }) => {
          const w = bounds.size.width
          if (w !== laneWidth())
            laneWidth.set(w)
        }}
        style={[
          {
            position: 'absolute',
            bottom: SNACKBAR_EDGE_MARGIN,
            left: SNACKBAR_EDGE_MARGIN,
            right: SNACKBAR_EDGE_MARGIN,
            zIndex: 50,
            flexDirection: 'column',
            rowGap: 8,
            alignItems: fill()
              ? 'stretch'
              : 'flex-start',
          },
          props.style,
        ]}
      >
        <Each of={live()} key={entry => entry.id}>
          {entry => (
            <SnackbarHostEntry
              entry={entry()}
              departing={false}
              fillLane={fill()}
              onDepart={(e, swiped) => {
                // The swiped mark rides on both the snapshot and the mirror, so a
                // safety-net re-add can never replay a visible exit.
                exiting.update((m) => {
                  const next = new Map(m)
                  next.set(e.id, { entry: e, swiped })
                  return next
                })
                prevRendered.set(e.id, { entry: e, swiped })
              }}
              onDismiss={props.onDismiss}
              onAction={props.onAction}
              testID={props.testID
                ? `${props.testID}-item-${entry().id}`
                : undefined}
            />
          )}
        </Each>
        <Each of={exitingRows()} key={de => de.entry.id}>
          {de => (
            <SnackbarHostEntry
              entry={de().entry}
              swiped={de().swiped}
              departing={true}
              fillLane={fill()}
              onExited={dropExited}
              testID={props.testID
                ? `${props.testID}-item-${de().entry.id}`
                : undefined}
            />
          )}
        </Each>
      </View>
    </If>
  )
}
