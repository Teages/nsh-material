/**
 * MD3 snackbar host for nsh — token-stack rebuild: a queueing
 * container over the ./snackbar pill visuals, per the Compose
 * `SnackbarHost` / `SnackbarHostState` semantics.
 *
 * ## CONTROLLED QUEUE — read before use
 *
 * The host is a **controlled renderer, not a state owner**: it shows
 * `queue[0 .. maxVisible-1]` (oldest first — with `maxVisible > 1` the
 * newest entry lands at the bottom of the stack) and only REPORTS. It
 * never mutates the queue. **Removal is the parent's job:** on a timeout
 * the host calls `onDismiss(id)`; the parent then removes that entry from
 * the `queue` array. If the parent forgets, the entry stays visible
 * forever — the timer fired once and will not refire. This is the
 * documented divergence from androidx's SnackbarHostState (a mutex-
 * serialized suspend `showSnackbar()` returning a SnackbarResult): our
 * surface is controlled callbacks, kept for API compatibility with the
 * pre-rebuild host (data behavior.hostDivergence). The hub's "only one
 * snackbar at a time" guidance is the maxVisible=1 default; >1 stacking
 * is a pre-rebuild extension kept for compatibility.
 *
 * ## TIMERS
 *
 * Each visible entry runs its OWN timeout — `SnackbarEntry.duration` as
 * milliseconds, or the androidx presets "short" (4000ms) / "long"
 * (10000ms) / "indefinite" (no timer; the entry stays until its action,
 * close affordance, or a parent-driven removal), resolved by
 * snackbarDurationMs (./snackbar). UNDEFINED defaults per the androidx
 * `showSnackbar` rule: actionless → short, ACTIONED → indefinite (the
 * pre-rebuild defaulted every entry to 4000ms — spec-forced change,
 * data apiMapping.specForced.defaultDuration; entries that pass an
 * explicit number are unaffected). The timer starts when the entry first
 * becomes visible (its `<Each>` row mounts), is cleared via effect
 * cleanup when the entry leaves the visible window or the host unmounts,
 * and is NOT restarted by later prop changes — rows are keyed by `id`,
 * so a re-sent entry with the same id keeps its row (and its timer)
 * rather than starting over. Documented timer API: plain `setTimeout` +
 * `clearTimeout`, exactly like ./snackbar.
 *
 * ## ACTION PRESS
 *
 * Pressing an entry's action calls, in order: `Keyboard.dismiss()`, then
 * `onAction(id)`, then `onDismiss(id)` — the action auto-completes the
 * entry (Compose's `showSnackbar` returns `ActionPerformed` and the
 * current snackbar leaves), so the parent can react in `onAction` and
 * remove the entry in `onDismiss`. The close affordance
 * (`SnackbarEntry.withDismissAction` — the hub icon rows / androidx
 * `withDismissAction`) presses to `onDismiss(id)` alone (androidx:
 * `snackbarData.dismiss()` → Dismissed).
 *
 * ## VISUALS
 *
 * Entry pills are the ./snackbar pill (shared SnackbarPillBody +
 * snackbarContainerStyle): md.comp.snackbar container rows —
 * inverse-surface, corner extra-small, elevation level 3, 48dp min
 * height — with the inverse-primary text action (ripple + own-frame
 * state layers per the hub rows; the pre-rebuild overlay-child layer is
 * gone) and the inverse-on-surface close affordance. Rows ride the
 * shared createSnackbarMotion springs (./snackbar). On the web, every
 * live actionable row records itself and binds Alt+G to the shared
 * latest-action registry (../snackbar/action-shortcut), so the snackbar
 * that appeared most recently takes focus. DEPARTING rows bind nothing.
 *
 * ## MOTION + THE EXITING OVERLAY (audit overlay-exit fix)
 *
 * Entries rise + fade in (./snackbar's createSnackbarMotion().enter) and,
 * when they leave, drop + fade out (exit()) BEFORE the row unmounts.
 * The host has no unmount of its own to delay — removal is the parent's
 * queue change — so the host keeps an EXITING OVERLAY: a snapshot map of
 * entries that have left the visible window and are playing their exit.
 * Departures are captured two ways:
 *
 * 1. AT REPORT TIME (the common paths): a timer fire, an action press,
 *    or a close-affordance press snapshots the entry into the overlay
 *    BEFORE calling `onDismiss(id)` — the parent's removal then follows
 *    synchronously in the same handler, so the row never blinks out: it
 *    renders straight from the live block to the exiting block. (If the
 *    parent does NOT remove the entry, the snapshot is inert: exiting
 *    rows whose id is still in the visible window are not rendered — the
 *    header's "stays visible forever" contract stands.)
 * 2. VIA RECONCILIATION (parent-driven changes — the queue cleared, a
 *    maxVisible shrink): an effect diffs the last rendered ids against
 *    the visible window and snapshots the vanished ones. The effect runs
 *    after render, so a parent-driven clear can drop the row for a frame
 *    before its exit begins — report-time capture above covers the
 *    host's own paths frame-perfectly.
 *
 * An exiting row is a FRESH component instance born `departing`: no enter
 * motion, no timer (its timer died with the live row — no late
 * onDismiss), and presses are inert. When its exit finishes it reports
 * `onExited(id)` and the host drops the snapshot, unmounting the row. If
 * the id returns to the visible window mid-exit, the snapshot is dropped
 * and the entry remounts as a live row — a fresh enter and a fresh
 * timer, exactly the remove-then-re-add semantics.
 *
 * ## SWIPE-TO-DISMISS
 *
 * Each live row's translateX is pan-bound (`pan={{ x }}`,
 * touch-and-gestures.md — the drag follows the finger on the UI thread;
 * the grab also stops the enter motion where it is). M3 Expressive
 * dismisses a snackbar on a horizontal swipe (material-catalog §Snackbar);
 * on release, a fling faster than SWIPE_DISMISS_VELOCITY or a drag past
 * SWIPE_DISMISS_DISTANCE of the row's measured width (both ./motion —
 * engineering approximations; the spec sets no numbers) dismisses:
 *
 * 1. A per-row `reported` flag latches FIRST, so the row's own auto-dismiss
 *    timer and action/close presses can no longer report (the exit snapshot
 *    guarantees one onDismiss per departure — "the slide-out wins" over a
 *    timer that fires mid-gesture; the timer is NOT paused, it just loses).
 * 2. The live row itself slides out (`x.timing`, the overlay exit pairing
 *    — the MD3 motion duration scale) toward the side the finger dragged.
 * 3. Only then does it take the entry's NORMAL dismiss path —
 *    `onDepart(entry, swiped)` snapshot, then `onDismiss(id)` — so the
 *    parent's removal contract is unchanged.
 *
 * The snapshot carries the `swiped` mark: that departing row is already
 * off-screen (the live row played the slide-out), so it skips the
 * drop-and-fade exit — replaying it from rest would visibly re-enter the
 * pill — and reports `onExited` at once. The mark rides on the snapshot
 * AND the reconcile mirror, so even the safety-net re-snapshot after a
 * dropped-exit race renders inert. A short swipe springs the row back to
 * rest (default spatial spring, ./motion) with the release velocity. Only
 * the drag direction slides out; RTL mirroring is not handled (rows always
 * anchor left-4, so a leftward slide always exits the leading edge).
 *
 * ## CALLBACK ORDERING GUARANTEE
 *
 * Both report paths (action press, close press, timeout) CAPTURE the
 * entry's id before either callback runs and pass that captured string to
 * the follow-up callbacks. A callback that mutates the queue
 * synchronously (e.g. `onAction` replacing the toast with a confirmation
 * entry) therefore cannot retarget the follow-up `onDismiss` at a
 * different entry: the pair of callbacks always names the SAME entry, in
 * that order, exactly once per press (and once per timer fire). The
 * components.test host suite locks this with a fixture whose `onAction`
 * replaces the whole queue mid-press.
 *
 * The host anchor (`absolute` bottom/left/right 16, above content)
 * mounts inside a full-height container (the app root works). No scrim —
 * the app stays interactive. Each entry ANNOUNCES its message when it
 * appears (hub accessibility.md: polite, focus stays put) and keeps the
 * action/close buttons as their own labelled buttons. It deliberately
 * carries no `role="alert"` + label: a labelled non-container view is an
 * accessibility LEAF on iOS (nsh-platform-ios native_view.rs:228-235),
 * which would hide those controls; AndroidX announces through a polite
 * live region instead (SnackbarHost.kt:364-372).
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
  /** Stable identity — keys the `<Each>` row and names the entry's testID. */
  id: string
  /** The message. */
  message: string
  /** Label of the optional action button. */
  actionLabel?: string
  /**
   * Put the action (and optional dismiss) on its own trailing third line
   * (androidx `actionOnNewLine`; no effect without an action).
   */
  actionOnNewLine?: boolean
  /**
   * Milliseconds before auto-dismiss, or a preset name
   * ("short" | "long" | "indefinite"). DEFAULT: androidx's rule — 4000ms
   * without an action, indefinite with one (see the header's TIMERS).
   */
  duration?: number | SnackbarDurationName
  /**
   * The close affordance (hub icon rows; androidx withDismissAction):
   * a trailing 24dp close button whose press reports onDismiss(id).
   */
  withDismissAction?: boolean
}

export interface SnackbarHostProps {
  /**
   * The controlled queue, oldest first. The host renders
   * `queue[0 .. maxVisible-1]` and never mutates it — remove dismissed
   * entries yourself in `onDismiss`.
   */
  queue: SnackbarEntry[]
  /**
   * Called when an entry's timer fires, or right after its action press
   * (see ACTION PRESS above). Remove the entry from `queue` here.
   */
  onDismiss?: (id: string) => void
  /** Called when an entry's action is pressed, before `onDismiss(id)`. */
  onAction?: (id: string) => void
  /**
   * How many entries show at once (default 1 — the hub's one-at-a-time
   * guidance; >1 stacks a column, oldest first / newest at the bottom).
   */
  maxVisible?: number
  testID?: string
  /** Extra classes for the anchor, merged after the component's own. */
  class?: string
  /** Style passthrough for the anchor. */
  style?: any
}

/**
 * A snapshot in the host's exiting overlay: the entry plus whether it
 * already slid off-screen (SWIPE-TO-DISMISS — the departing row then has
 * nothing to animate and unmounts at once).
 */
interface DepartingEntry { entry: SnackbarEntry, swiped?: boolean }

/**
 * One visible entry: the ./snackbar pill plus its own per-mount timer.
 * An instance is born either LIVE (`departing: false` — enter motion,
 * timer, presses, swipe-to-dismiss) or DEPARTING (`departing: true` —
 * plays the exit, then reports `onExited`; see MOTION in this file's
 * header).
 */
function SnackbarHostEntry(props: {
  entry: SnackbarEntry
  departing: boolean
  /**
   * Snapshot mark: this row already slid off-screen (SWIPE-TO-DISMISS);
   * skip the exit, drop the snapshot at once. DEPARTING rows only.
   */
  swiped?: boolean
  /**
   * Report-time capture: snapshots the entry into the host's exiting
   * overlay before onDismiss runs (LIVE rows only). `swiped` marks a row
   * that already slid off-screen (SWIPE-TO-DISMISS in this file's header).
   */
  onDepart?: (entry: SnackbarEntry, swiped?: boolean) => void
  /** Exit finished: the host drops the snapshot, unmounting this row. */
  onExited?: (id: string) => void
  onDismiss?: (id: string) => void
  onAction?: (id: string) => void
  /** Compact lane: the row fills the anchor. Wider lanes hug the text. */
  fillLane?: boolean
  testID?: string
}) {
  // LIVE rows start hidden below and enter from the effects below;
  // DEPARTING rows start at rest (they are already on screen) and only
  // ever exit. (./snackbar's createSnackbarMotion({ atRest }).)
  const md = useMaterialTheme()
  const pill = createSnackbarMotion({ atRest: props.departing, md })
  // The pill's colors (./snackbar's resolver over this row's own token tree
  // binding) — one computed per row.
  const tokens = useCompTokens<SnackbarTokenContract>('snackbar', SNACKBAR_TOKENS)
  const colors = computed(() => snackbarColors(tokens))
  // The web shortcut (snackbar/accessibility.md: Alt+G moves focus to an
  // actionable snackbar). Each live row records itself; the binding focuses
  // whichever action appeared most recently, including a standalone pill.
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
  // The message's measured line count: >1 grows the pill to the hub's
  // `with-two-lines.container.height` row (androidx Snackbar.kt measures it).
  const twoLines = signal(false)

  // Speak the entry once it is live (hub accessibility.md: announce, never
  // move focus; this row is not an alert label leaf, see the header).
  // DEPARTING snapshots stay silent — their live twin already announced.
  effect(() => {
    if (props.departing)
      return
    announce(props.entry.message)
  })

  // LIVE rows enter on mount (the pill starts hidden below; the springs
  // play from the effect — the fab-menu stagger precedent). DEPARTING
  // rows are born at rest (createSnackbarMotion's atRest) and never enter.
  effect(() => {
    if (!props.departing)
      pill.enter()
  })

  // Swipe-to-dismiss (header §SWIPE-TO-DISMISS): the row's horizontal drag
  // value, pan-bound below on LIVE rows. DEPARTING rows never bind it —
  // they are born after the gesture that dismissed their live twin.
  const x = createAnimatedValue(0)
  // The row's laid-out width, for the swipe distance threshold; a plain
  // local written by onLayout and read only in the gesture handler. Zero
  // until the first layout — the distance criterion then stays silent and
  // velocity alone can dismiss.
  let rowWidth = 0
  // One-report latch (header §SWIPE-TO-DISMISS): set the moment a swipe
  // release commits to dismissing. The timer and the action/close presses
  // below check it, so a timer firing during the slide-out cannot
  // double-report — the snapshot mechanism still guarantees exactly one
  // onDismiss.
  let reported = false

  // One timeout per mounted LIVE entry, per the header's TIMERS contract:
  // starts at mount, cleared on unmount, never restarted. All fields are
  // captured `untracked` — a payload change (same id, new message/duration)
  // keeps its row and must not reset the clock, and the timeout must fire
  // for the id the timer was started with — so the id is captured as a
  // plain string too (CALLBACK ORDERING GUARANTEE in this file's header):
  // whatever the queue looks like when the timer fires, onDismiss names the
  // entry the timer was started for. A DEPARTING row runs NO timer: the
  // live row's timer died with it, so a departing exit can never produce a
  // late report (the lifecycle smoke tests lock this). INDEFINITE entries
  // (snackbarDurationMs → null) run none.
  effect(() => {
    if (props.departing)
      return
    const entry = untracked(() => props.entry)
    const entryId = entry.id
    const ms = snackbarDurationMs(entry.duration, entry.actionLabel != null)
    if (ms == null)
      return
    const timer = setTimeout(() => {
      // A swipe dismissal in flight owns the report (SWIPE-TO-DISMISS):
      // the timer loses the race and stays silent — no double onDismiss.
      if (reported)
        return
      props.onDepart?.(entry)
      props.onDismiss?.(entryId)
    }, ms)
    cleanup(() => clearTimeout(timer))
  })

  const pressAction = () => {
    // An exiting row is inert, and a row whose swipe is sliding out has
    // already latched the report (SWIPE-TO-DISMISS).
    if (props.departing || reported)
      return
    Keyboard.dismiss()
    // Capture FIRST (header, CALLBACK ORDERING GUARANTEE): onAction may
    // mutate the queue synchronously, which must not retarget the
    // follow-up onDismiss at a different entry than the pressed one. The
    // departure is snapshotted before either callback so the parent's
    // synchronous removal hands the row straight to its exit.
    const entry = untracked(() => props.entry)
    props.onDepart?.(entry)
    props.onAction?.(entry.id)
    props.onDismiss?.(entry.id)
  }

  // The close affordance (header §ACTION PRESS): the entry's normal
  // dismiss path — snapshot first, then onDismiss(id) — with the same
  // inertness and latch rules as the action press.
  const pressDismiss = () => {
    if (props.departing || reported)
      return
    const entry = untracked(() => props.entry)
    props.onDepart?.(entry)
    props.onDismiss?.(entry.id)
  }

  // Release of a swipe-to-dismiss (header §SWIPE-TO-DISMISS). The pan
  // binding below already followed the finger on the UI thread (and stopped
  // the enter motion at grab); this settles or commits. Thresholds are
  // engineering approximations (./motion — the spec sets no numbers): a
  // fling past SWIPE_DISMISS_VELOCITY (points/second) or a drag past
  // SWIPE_DISMISS_DISTANCE of the measured width commits. A commit latches
  // `reported` FIRST (timer/press lose the race, one onDismiss total), then
  // slides the live row out at the overlay exit pairing (§338) toward the
  // side the finger dragged, and only then walks the entry's NORMAL dismiss
  // path — onDepart snapshot (marked swiped) + onDismiss — so the
  // parent's removal contract is untouched. A short drag — or a
  // system-cancelled gesture — springs back to rest on the default spatial
  // spring with the release velocity. The slide direction follows the
  // finger; RTL mirroring is not handled (header note).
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
    // The criterion that committed decides the slide direction: a fling
    // follows the release velocity, a slow deliberate drag follows where
    // the finger left the row (default leftward when both are zero).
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

  // DEPARTING rows play the exit and then ask to be unmounted. The check
  // after the await keeps a snapshot whose id was re-added mid-exit from
  // removing the (already remounted) live row. A SWIPED snapshot is already
  // off-screen — its live twin played the slide-out (header
  // §SWIPE-TO-DISMISS) — so it skips the drop-and-fade (replaying it from
  // rest would visibly re-enter the pill) and drops at once.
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
      // Swipe-to-dismiss on LIVE rows only: pan-bound translateX + release
      // decision (header §SWIPE-TO-DISMISS). Presses on the action coexist
      // with the pan natively — a tap never activates the drag.
      {...(props.departing
        ? {}
        : {
            pan: { x },
            onPanEnd: panEnd,
            onLayout: ({ bounds }: { bounds: import('nsh').Bounds }) => {
              rowWidth = bounds.size.width
            },
          })}
      // The pill frame (md.comp.snackbar container rows) + the enter/exit
      // motion style. A swiped departing row is already off-screen: render
      // it invisible so even a pre-effect frame can never flash it at its
      // resting spot (no motion style at all — it slides via `x`).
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
  // The anchor is already inset by the fixed margins. Compact fills that
  // lane; a wider parent hugs each row up to ContainerMaxWidth.
  const laneWidth = signal(0)
  const fill = () => snackbarFillsLane(laneWidth())

  // The EXITING OVERLAY (header §MOTION): id → snapshot of entries left
  // the visible window and playing their exit. Captured at report time and
  // by the reconcile effect below; dropped when an exit finishes. The value
  // carries the swiped mark (header §SWIPE-TO-DISMISS) for rows whose live
  // twin already slid them off-screen.
  const exiting = signal(new Map<string, DepartingEntry>())
  // What the last reconcile pass rendered (plain, untracked mirror), with
  // each row's latest departing mark — the safety-net re-snapshot of a
  // vanished id uses it, so a swiped row can never come back flag-less and
  // replay a visible exit from rest.
  const prevRendered = new Map<string, DepartingEntry>()

  // Reconcile: snapshot parent-driven departures (a cleared queue, a
  // maxVisible shrink) and cancel snapshots whose id returned to the
  // visible window. `exiting` is read untracked — this effect writes it,
  // so tracking it would re-run the write. Runs after render (the header
  // §MOTION: report-time capture is what keeps the host's own paths
  // frame-perfect; this pass is the safety net).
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
                // Report-time capture (header §MOTION). The swiped mark
                // rides on BOTH the snapshot and the reconcile mirror:
                // if the snapshot is dropped and the safety net re-adds
                // it before the next live render, it must come back
                // swiped — never replay a visible exit (header
                // §SWIPE-TO-DISMISS).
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
