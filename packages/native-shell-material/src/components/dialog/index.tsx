/**
 * MD3 dialogs: `Dialog` (a modal card over a scrim, with optional icon,
 * headline, supporting text, form slot, divider and up to two text actions) and
 * `FullScreenDialog` (a full-bleed surface with a pinned 56dp header).
 *
 * References:
 * - .agents/skills/material-design/references/components/dialogs/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/AlertDialog.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/{Dialog,Scrim}Tokens.kt
 * - .agents/skills/material-3/references/androidx-material3/Scrim.kt
 */

import type { Bounds, JSX, ViewRef } from 'nsh'
import type { IconSource } from '../../foundation/icon'

import type { TimingPairing } from '../../foundation/motion'
import type { DialogTokenContract, FullScreenDialogTokenContract } from './tokens'
import { cleanup, createMotion, effect, Keyboard, keymap, Scroll, setAccessibilityFocus, signal, Text, View, windowSize } from 'nsh'
import { Icon, iconData, iconName, isIconSource } from '../../foundation/icon'
import { ModalSurface } from '../../foundation/modal-surface'
import { createSpringFade, enterOverlayFrom, exitOverlayFrom, specFromCurrent } from '../../foundation/motion'
import { withAlpha } from '../../foundation/style'
import { extendComponents } from '../../foundation/theme/extend'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { MaterialThemeProvider, useMaterialTheme, useMaterialThemeSource } from '../../foundation/token/material-theme'
import { cornerRadiusFrom } from '../../foundation/token/read'
import { Button, IconButton, textActionThemeOverrides } from '../button'
import { Divider } from '../divider'
import {
  DIALOG_TOKEN_NAME,
  DIALOG_TOKENS,

  FULL_SCREEN_DIALOG_TOKEN_NAME,
  FULL_SCREEN_DIALOG_TOKENS,

} from './tokens'

export * from './tokens'

// accessibility.md "Labeling elements": a basic dialog is an alert dialog, named by its
// headline (`accessibilityLabel`; nsh has no aria-labelledby). A full-screen
// dialog is a task surface, so it takes the dialog role with the same label.

/**
 * An icon slot: a name from ./icon (rendered by the dialog at the
 * `withIcon.icon` token size in the `withIcon.icon` token color — the
 * spec-true path) or a caller-built element (caller owns its size and
 * color).
 */
export type DialogIcon = IconSource | JSX.Element

/** A dialog action button, rendered as a text button. */
export interface DialogAction {
  /** The action's label. */
  label: string
  /** Called when the action is pressed (close the dialog yourself). */
  onPress: () => void
  /**
   * Ignores presses (hub guidelines: confirming actions may disable
   * until a choice is made — dismissive actions are never disabled).
   */
  disabled?: boolean
}

export interface DialogProps {
  /** Whether the dialog shows. */
  open: boolean
  /**
   * Called for a dismissal attempt: the scrim press, Escape, the Android
   * back button and the iOS sheet swipe (the native modal reports Escape/
   * back/swipe through onCancel; the keyboard is dismissed first). The
   * dialogs page does not say where the focus goes after the close (unlike
   * the FAB menu's close button); the card unmounts, so the caller owns the
   * return to its trigger. Omitted, attempts are refused.
   */
  onDismiss?: () => void
  /**
   * The dialog's initial focus — the ref of the FIRST interactive element in
   * it (accessibility.md §Initial focus: "When a dialog appears, focus should
   * automatically land on the first interactive element within the dialog").
   * nsh has no "first focusable" query, so a form's first field is named by
   * the caller; a function is read when the dialog opens (a field inside the
   * card mounts with it). Omitted: the first action (dismiss, else confirm),
   * else the card.
   */
  initialFocus?: ViewRef | (() => ViewRef | undefined)
  /**
   * Leading icon above the headline (centered): an icon NAME (the
   * `withIcon.icon` token size/color) or an element.
   */
  icon?: DialogIcon
  /**
   * The dialog's title (headline-small; the hub marks it optional — it
   * also labels the dialog for assistive technology).
   */
  headline?: string
  /** Body content, rendered inside the supporting-text-styled `<Text>`. */
  children?: JSX.Element
  /**
   * Block content between the body text and the actions — a form: text
   * fields, switches and the like (the M3 text-field dialog pattern).
   * Rendered as a plain view, NOT inside the body `<Text>` (a view in
   * text lays out inline on the text baseline).
   */
  form?: JSX.Element
  /**
   * The hub anatomy's optional divider above the actions, rendered with
   * the standalone ../divider component (md.comp.divider.color/thickness).
   * Rendered only when actions exist.
   */
  divider?: boolean
  /** Reports the actual divider rule's frame (geometry evidence). */
  onDividerLayout?: (e: { bounds: Bounds }) => void
  /** The primary action (rightmost — closest to the trailing edge). */
  confirm?: DialogAction
  /** The cancel action, left of `confirm`. */
  dismiss?: DialogAction
  testID?: string
  /** Extra classes for the card, merged after the component's own. */
  class?: string
  /** Style passthrough for the card. */
  style?: any
}

/**
 * The hub's dialog Measurements that are not token rows: the 280/560dp width
 * bounds, the 24dp card padding and 16dp row gap, the action row's 8dp gaps.
 */
const CARD_MIN_WIDTH = 280
const CARD_MAX_WIDTH = 560
const CARD_PADDING = 24
/** Keeps a content-wide card off a narrow screen's edges (nsh constant). */
const CARD_SIDE_INSET = 24
const ROW_GAP = 16
const ACTION_GAP = 8
/** body→actions 24dp = the 16dp row gap + this 8dp (hub Measurements). */
const ACTION_EXTRA_SPACE_ABOVE = 8
/**
 * Full-screen header's left/right inset. specs.md "Full-screen dialog
 * measurements": top/left/right padding 24dp. The 56dp header centers its
 * 40dp controls, so the 24dp is horizontal; a 24dp top pad would push them
 * out of the bar.
 */
const HEADER_INSET = 24
const CONTENT_PADDING = 24
/**
 * Full-screen dialogs are for compact windows only (guidelines.md
 * "Full-screen dialog"). At 600dp and wider the surface stays the full-screen
 * anatomy and caps at the measurements' max width, centered.
 */
const COMPACT_BREAKPOINT = 600
const FULL_SCREEN_MAX_WIDTH = 560

/**
 * A Tab stop with no box of its own. Shift+Tab off the first control and
 * Tab off the last land here and move to the other end, so focus stays in
 * the dialog (accessibility.md "Keyboard navigation"). Not hidden from
 * assistive technologies: that also removes the stop from the Tab order.
 */
function FocusTrapSentinel(props: { onFocus: () => void }) {
  return (
    <View
      focusable
      onFocus={props.onFocus}
      style={{
        position: 'absolute',
        width: 1,
        height: 1,
        opacity: 0,
        pointerEvents: 'none',
      }}
    />
  )
}

/** The caller's initial-focus ref, read at the moment focus moves. */
function requestedFocus(initial: DialogProps['initialFocus']): ViewRef | undefined {
  return typeof initial === 'function'
    ? initial()
    : initial
}

/** An action's view when that action is shown and accepts focus. */
function enabledAction(action: DialogAction | undefined, node: ViewRef | undefined): ViewRef | undefined {
  return action != null && action.disabled !== true
    ? node
    : undefined
}

/** "start" alignment → the engine's flex-start. */
function toAlign(a: 'center' | 'start'): 'center' | 'flex-start' {
  return a === 'center'
    ? 'center'
    : 'flex-start'
}

/**
 * Renders an icon slot per the icon contract (name → Icon at the token size
 * and color; element → untouched).
 */
function renderIconSlot(spec: DialogIcon, color: string, size: number): JSX.Element {
  return isIconSource(spec)
    ? (
        <Icon name={iconName(spec)} icon={iconData(spec)} size={size} color={color} />
      )
    : (
        spec
      )
}

/**
 * The card's enter: fades in while growing from 80% (the M3 dialog scale-in
 * approximation — neither source publishes a numeric spec).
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

/**
 * The card's exit: the mirror image — shrinks to 90% while fading out
 * (the exit never returns to the enter scale's 80%), with the exit
 * pairing's timing.
 */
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

export function Dialog(props: DialogProps) {
  // The overlay mounts when opened and STAYS mounted until its surface's
  // exit animation finishes (DialogOverlay reports back via `onExited`):
  // the unmount decision lives with the motions, so a close always
  // animates out. The native modal layer is held open for the whole exit
  // (`ModalSurface.open` follows `mounted`, not `props.open`), so the
  // scrim/card animate out inside it.
  const mounted = signal(false)
  effect(() => {
    if (props.open)
      mounted.set(true)
  })

  // One dismissal path for the native attempts (Escape, Android back, the
  // iOS sheet swipe — nsh's Dialog `onCancel`, which fires even when its
  // closeOn* flags refuse) and for the family's own scrim press. The
  // caller's `onDismiss` is optional: without it the attempt is refused
  // and the layer stays up; with it the caller flips `open` and the exit
  // runs before this surface unmounts.
  const dismiss = () => {
    Keyboard.dismiss()
    props.onDismiss?.()
  }

  // Escape is the ONE native attempt that a focused form field swallows: the
  // platform's input editing consumes the keydown before the modal's cancel,
  // so the family keeps a focus-independent binding (the audited
  // Escape-while-editing rule; when:"always"). Back, the backdrop and the
  // sheet swipe come from the native layer through ModalSurface; nesting
  // keeps the newest dialog's binding, so the top layer closes first.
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
        // The hub's dialogs keep clear of the window edges; 24dp on all
        // sides bounds the card (its content scroll starts below).
        style={{ padding: CARD_SIDE_INSET }}
      >
        <DialogOverlay {...props} onExited={() => mounted.set(false)} />
      </ModalSurface>
    </If>
  )
}

/**
 * Props of the mounted dialog surface: the dialog's own plus the
 * unmount report. `{...props}` keeps every prop a getter, so the surface
 * follows `open` reactively (jsx-and-components.md §Spreading props).
 */
type DialogOverlayProps = DialogProps & { onExited: () => void }

/**
 * The dialog surface: scrim + card, each with its own motion. Mounted
 * fresh per open (Dialog's `<If>` re-creates it), so the `enter` motions
 * — which play when `createMotion` runs, i.e. when this body runs —
 * animate every opening.
 */
function DialogOverlay(props: DialogOverlayProps) {
  const themeSource = useMaterialThemeSource()
  const tokens = useCompTokens<DialogTokenContract>(DIALOG_TOKEN_NAME, DIALOG_TOKENS)
  const md = useMaterialTheme()
  // Scrim: one opacity spring on the default-effects token (androidx's
  // ScrimAlphaAnimation spec — see createSpringFade; NOT the enter/exit
  // screen pairings, which snap an opacity).
  const scrim = createSpringFade('defaultEffects', md)
  const card = createMotion({
    enter: cardEnter(enterOverlayFrom(md)),
  })
  /** The card and its action views, for the open focus pass. */
  let cardNode: ViewRef | undefined
  let dismissNode: ViewRef | undefined
  let confirmNode: ViewRef | undefined

  // Exit bookkeeping: `exiting` marks an exit in flight (a re-open then reverses from the held progress,
  // specFromCurrent); `seq` invalidates stale exits —
  // only the LATEST exit may report the unmount, so a late-resolving
  // interrupted exit (superseded by a re-open → close) can never unmount a
  // newly-playing one.
  let exiting = false
  const seq = { n: 0 }
  effect(() => {
    if (props.open) {
      seq.n++
      scrim.fadeIn() // re-targets an in-flight exit smoothly (one spring)
      if (exiting) {
        exiting = false
        // The re-enter reverses from the held progress (a re-open during
        // the exit), not from the spec's first frame.
        void (async () => {
          card.play(await specFromCurrent(card, cardEnter(enterOverlayFrom(md))))
        })()
      }
      return
    }
    exiting = true
    const s = seq.n
    void (async () => {
      // The exit starts where the channels really are: a close during the
      // enter reverses the held progress instead of jumping to rest.
      await Promise.all([
        scrim.fadeOut(),
        card.play(await specFromCurrent(card, cardExit(exitOverlayFrom(md)))),
      ])
      // Only the latest exit unmounts, and only while still closed.
      if (s === seq.n && !props.open)
        props.onExited()
    })()
  })

  // accessibility.md §Initial focus: "When a dialog appears, focus should
  // automatically land on the first interactive element within the dialog."
  // The caller's `initialFocus` names a form's first field; otherwise the
  // first rendered action (dismiss, left of confirm), else the card. The
  // effect runs after this pass's elements exist (reactivity.md §effect), so
  // every ref is set; a re-open while the exit still runs re-runs the pass.
  effect(() => {
    if (!props.open)
      return
    const requested = typeof props.initialFocus === 'function'
      ? props.initialFocus()
      : props.initialFocus
    const node = requested ?? dismissNode ?? confirmNode ?? cardNode
    if (node) {
      // The screen reader's focus (the hub's initial-focus rule) AND the
      // keyboard focus the Tab model uses (macOS/web; the native dialog has
      // no auto-focus of its own). A `focusable={false}` node (the card
      // fallback) ignores the keyboard call and keeps the a11y one.
      setAccessibilityFocus(node)
      node.focus()
    }
  })

  // The action row adds its 8dp only when a body or form sits directly above
  // it, without the divider. The condition reads INSIDE the JSX expression, so
  // a content change on the mounted overlay re-derives it.

  // Tab cycle (accessibility.md "Keyboard navigation"). The sentinels sit
  // outside the caller's form, so a field the caller named with initialFocus
  // is the first stop and the last enabled action is the last. The closures
  // read the refs when Tab arrives (the body runs once).
  const focusFirst = () => {
    const node = requestedFocus(props.initialFocus)
      ?? enabledAction(props.dismiss, dismissNode)
      ?? enabledAction(props.confirm, confirmNode)
    node?.focus()
  }
  const focusLast = () => {
    const node = enabledAction(props.confirm, confirmNode)
      ?? enabledAction(props.dismiss, dismissNode)
      ?? requestedFocus(props.initialFocus)
    node?.focus()
  }

  return (
    <>
      {/* The family's scrim + card inside the native modal popup (the
         ModalSurface centers the popup; the scrim fills the layer). The
         scrim: comp.dialog.scrim.color @ comp.dialog.scrim.opacity —
          androidx ScrimDefaults (ScrimTokens.ContainerOpacity = 0.32f); the
          md.comp.dialog set defines no scrim rows, so the two leaves are the
          recorded extension. `withAlpha` composes them at read time. A
          BACKDROP, not a control: it takes the outside press (the card is its
          SIBLING above, so a press inside the card never reaches it). A
          pressable with no role is a button on web, so it carries the name
          "Dismiss". accessibilityElementsHidden keeps that button out of the
          platform trees — a labelled scrim that stays visible would be one
          iOS element and hide the card — and focusable={false} keeps it out
          of the Tab order. */}
      <View
        testID={props.testID
          ? `${props.testID}-scrim`
          : undefined}
        focusable={false}
        // Web turns a pressable with no role into a button. Name that
        // button; the hidden flag keeps it out of the platform trees.
        role="button"
        accessibilityLabel="Dismiss"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        onPress={() => {
          Keyboard.dismiss()
          props.onDismiss?.()
        }}
        style={[
          {
            position: 'absolute',
            left: 0,
            top: 0,
            right: 0,
            bottom: 0,
            backgroundColor: withAlpha(tokens.scrim.color(), tokens.scrim.opacity()),
          },
          scrim.style,
        ]}
      />
      <View
        testID={props.testID}
        ref={node => (cardNode = node)}
        // accessibility.md §Labeling elements: basic dialogs take the alert
        // dialog role, named by the headline.
        role="alertdialog"
        accessibilityLabel={props.headline}
        // NOT pressable: a pressable container would be one accessibility
        // ELEMENT on iOS (its children, the actions, hidden); the dialog must
        // stay a container so the controls inside are read. The scrim is a
        // SIBLING behind it, so a press on the card never reaches the
        // backdrop without a handler here.
        focusable={false}
        class={props.class}
        style={[
          {
            alignSelf: 'center',
            minWidth: CARD_MIN_WIDTH,
            maxWidth: CARD_MAX_WIDTH,
            // The bounded card: the body/form scrolls between the pinned
            // title and the pinned actions (guidelines §Scrolling).
            maxHeight: '100%',
            flexDirection: 'column',
            paddingTop: CARD_PADDING,
            paddingLeft: CARD_PADDING,
            paddingRight: CARD_PADDING,
            paddingBottom: CARD_PADDING,
            // comp.dialog.container.shape (extra-large) resolved against the
            // card's minimum side (the corner row is a CornerToken).
            borderRadius: cornerRadiusFrom(
              md,
              tokens.container.shape(),
              CARD_MIN_WIDTH,
            ),
            backgroundColor: tokens.container.color(),
            // comp.dialog.container.elevation (level3) — the row's own shadow.
            boxShadow: tokens.container.elevation().boxShadow ?? undefined,
            // The card column's base gap (icon→title / title→body).
            rowGap: ROW_GAP,
          },
          card.style,
          props.style,
        ]}
      >
        <FocusTrapSentinel onFocus={focusLast} />
        {props.icon != null
          ? (
              <View
                testID={props.testID
                  ? `${props.testID}-icon`
                  : undefined}
                // The icon is decorative: the headline names the dialog and
                // the action text carries the meaning (foundations'
                // "hide what adds nothing"); a CALLER element inside must not
                // become a second, redundant stop.
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
                style={{ alignSelf: 'center' }}
              >
                {renderIconSlot(
                  props.icon,
                  tokens.withIcon.icon.color(),
                  tokens.withIcon.icon.size(),
                )}
              </View>
            )
          : null}
        {props.headline != null
          ? (
              <View
                testID={props.testID
                  ? `${props.testID}-headline`
                  : undefined}
                style={{
                  // The hub: centered under an icon, start-aligned without.
                  alignSelf: toAlign(props.icon != null
                    ? 'center'
                    : 'start'),
                }}
              >
                <Text
                  style={[
                    tokens.headline.type(),
                    {
                      color: tokens.headline.color(),
                    },
                  ]}
                >
                  {props.headline}
                </Text>
              </View>
            )
          : null}
        {props.children != null || props.form != null
          ? (
              <Scroll
                testID={props.testID
                  ? `${props.testID}-content`
                  : undefined}
                style={{ flexShrink: 1 }}
              >
                <View style={{ alignSelf: 'stretch', rowGap: ROW_GAP }}>
                  {props.children != null
                    ? (
                        <Text
                          style={[
                            tokens.supportingText.type(),
                            {
                              color: tokens.supportingText.color(),
                            },
                          ]}
                        >
                          {props.children}
                        </Text>
                      )
                    : null}
                  {props.form ?? null}
                </View>
              </Scroll>
            )
          : null}
        {props.divider && (props.dismiss != null || props.confirm != null)
          ? (
              <Divider
                testID={props.testID
                  ? `${props.testID}-divider`
                  : undefined}
                onLayout={props.onDividerLayout}
              />
            )
          : null}
        {props.dismiss != null || props.confirm != null
          ? (
        // The action row's own md.comp.dialog.action.* set, PROJECTED into
        // the nested scope the hosted text Buttons resolve in: the rest
        // label color, the three interaction rows (label color + state
        // layer color/opacity) and the action typography aggregate are the
        // dialog's rows, consumed through the Button's single renderer
        // (TextActionTheme in ../button/action-theme.ts — no second button
        // renderer, no new Button prop, no global state). The reads sit in
        // the JSX expression, so a host-token / theme override re-mirrors.
              <MaterialThemeProvider
                reference={themeSource.reference()}
                system={themeSource.system()}
                components={extendComponents(themeSource.components(), textActionThemeOverrides(
                  {
                    label: {
                      color: tokens.action.labelText.color(),
                      type: tokens.action.labelText.type(),
                    },
                    hover: {
                      labelText: {
                        color: tokens.action.hover.labelText.color(),
                      },
                      stateLayer: {
                        color: tokens.action.hover.stateLayer.color(),
                        opacity: tokens.action.hover.stateLayer.opacity(),
                      },
                    },
                    focus: {
                      labelText: {
                        color: tokens.action.focus.labelText.color(),
                      },
                      stateLayer: {
                        color: tokens.action.focus.stateLayer.color(),
                        opacity: tokens.action.focus.stateLayer.opacity(),
                      },
                    },
                    pressed: {
                      labelText: {
                        color: tokens.action.pressed.labelText.color(),
                      },
                      stateLayer: {
                        color: tokens.action.pressed.stateLayer.color(),
                        opacity: tokens.action.pressed.stateLayer.opacity(),
                      },
                    },
                  },
                  { size: 'sm' },
                ))}
              >
                <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'flex-end',
                    columnGap: ACTION_GAP,
                    paddingTop:
                  !props.divider && (props.children != null || props.form != null)
                    ? ACTION_EXTRA_SPACE_ABOVE
                    : 0,
                  }}
                >
                  {props.dismiss != null
                    ? (
                        <Button
                          ref={node => (dismissNode = node)}
                          variant="text"
                          size="sm"
                          label={props.dismiss.label}
                          disabled={props.dismiss.disabled}
                          onPress={() => {
                            Keyboard.dismiss()
                            props.dismiss?.onPress()
                          }}
                          testID={props.testID
                            ? `${props.testID}-dismiss`
                            : undefined}
                        />
                      )
                    : null}
                  {props.confirm != null
                    ? (
                        <Button
                          ref={node => (confirmNode = node)}
                          variant="text"
                          size="sm"
                          label={props.confirm.label}
                          disabled={props.confirm.disabled}
                          onPress={() => {
                            Keyboard.dismiss()
                            props.confirm?.onPress()
                          }}
                          testID={props.testID
                            ? `${props.testID}-confirm`
                            : undefined}
                        />
                      )
                    : null}
                </View>
              </MaterialThemeProvider>
            )
          : null}
        <FocusTrapSentinel onFocus={focusFirst} />
      </View>
    </>
  )
}

// ---------------------------------------------------------------------------
// FullScreenDialog (the hub's second variant)
// ---------------------------------------------------------------------------

export interface FullScreenDialogProps {
  /** Whether the full-screen dialog shows. */
  open: boolean
  /**
   * Called for a dismissal attempt: the close (X) icon, Escape, the Android
   * back button and the iOS sheet swipe (the native modal reports Escape/
   * back/swipe through onCancel; the keyboard is dismissed first). Closing
   * is the caller's job — flipping `open`. There is no scrim: a full-screen
   * dialog is not a floating modal (hub "Dialog windows"), so there is no
   * outside tap to catch. The dialogs page does not say where the focus goes
   * after the close; the caller owns the return to its trigger. Omitted,
   * attempts are refused.
   */
  onDismiss?: () => void
  /**
   * The initial focus (accessibility.md §Initial focus: "When a dialog
   * appears, focus should automatically land on the first interactive element
   * within the dialog"). The first interactive element here is the header's
   * close button — the default; pass a field's ref (or a function read at
   * open) when the task starts in the content.
   */
  initialFocus?: ViewRef | (() => ViewRef | undefined)
  /**
   * The header's title (title-large, start-aligned; optional — the hub
   * marks it so). Long titles belong in the content instead (hub
   * guidelines: truncated app-bar headlines mislead).
   */
  headline?: string
  /**
   * The content, filling below the header in a plain stretch view with
   * the measurements' 24dp top/left/right padding. Full-screen content is
   * forms and task blocks, so it renders as a plain view — NOT inside a
   * styled `<Text>` (wrap strings in `<Text>` yourself). The measurements'
   * 8dp "between elements" spacing is the content's own layout: sibling
   * spacing inside the slot belongs to the caller (the set publishes no
   * inter-slot rows).
   */
  children?: JSX.Element
  /**
   * The header's end-side text action (e.g. Save) — label-large primary
   * per the header.action rows, hosted as Button variant "text" size "sm"
   * (the state layers ride the button token machinery). Hub guidance
   * differs from the basic dialog: the confirmation action should never be
   * disabled and must not open a second dialog on success — `DialogAction`
   * is reused for API symmetry, the disabled flag is the caller's to
   * misuse (documented, not blocked).
   */
  confirm?: DialogAction
  /**
   * The optional divider under the header, rendered with the standalone
   * ../divider component (md.comp.divider.color/thickness).
   */
  divider?: boolean
  /** Reports the actual divider rule's frame (geometry evidence). */
  onDividerLayout?: (e: { bounds: Bounds }) => void
  testID?: string
  /** Extra classes for the surface, merged after the component's own. */
  class?: string
  /** Style passthrough for the surface. */
  style?: any
}

/**
 * The full-screen surface's enter: a plain fade (opacity 0→1) on the
 * overlay pairing's timing. The hub directs a container-transform entry
 * (FAB → dialog) that this API cannot express — no shared-element source —
 * so the fade is the documented approximation, recorded here rather than
 * silently scaling a screen-filling surface (a scale would read as camera
 * zoom, not material).
 */
function surfaceEnter(timing: TimingPairing): import('nsh').MotionSpec {
  return {
    duration: timing.duration,
    easing: timing.easing,
    keyframes: {
      opacity: [0, 1],
    },
  }
}

/** The mirror-image exit fade (the same approximation). */
function surfaceExit(timing: TimingPairing): import('nsh').MotionSpec {
  return {
    duration: timing.duration,
    easing: timing.easing,
    keyframes: {
      opacity: [1, 0],
    },
  }
}

/**
 * The hub's second dialog variant: a full-bleed task surface (container
 * surface @ level0 @ corner-none — no scrim, no radius) holding a 56dp
 * header — the 24dp on-surface close (X) icon on the start side, the
 * optional start-aligned title-large headline, the optional label-large
 * primary text action on the end — the optional divider, and the caller's
 * content filling below. PLATFORM NOTE: androidx ships NO full-screen
 * dialog composable (the pinned snapshot has only AlertDialog.kt /
 * DatePickerDialog.kt / TimePickerDialog.kt), so there is no Compose
 * counterpart to trace — the hub guidance is the authority here (compact
 * windows only; close-icon-only navigation; a discard-confirmation basic
 * dialog on unsaved close is CALLER behavior, composable over this
 * surface; nested dialogs now stack in the native modal layer). Motion
 * approximates the container-transform entry with a fade (see surfaceEnter).
 * Escape/back/swipe come from the native Dialog through ModalSurface (the
 * family keeps the dismissal gate). The header's
 * on-scroll `header.onScroll.container.*` rows are transcribed as tokens but
 * have NO channel (no scroll signal in this API — listed unconsumed in
 * ./tokens.ts). On compact windows the surface fills the host; from 600dp it
 * stays this anatomy, capped at 560dp and centered (guidelines.md
 * "Full-screen dialog", specs.md container width). a11y: the surface is a
 * named `dialog` (the headline is the label), the open pass focuses the
 * header's close button (the first interactive element), and the controls
 * (close icon, action, content fields) label themselves.
 */
export function FullScreenDialog(props: FullScreenDialogProps) {
  // The same open/exit machinery as the basic dialog: the surface mounts
  // when opened and stays mounted until its exit fade finishes (the
  // surface reports back via `onExited`), so a close always animates out.
  // The native modal layer is held open for the whole exit.
  const mounted = signal(false)
  effect(() => {
    if (props.open)
      mounted.set(true)
  })

  // One dismissal path for the native attempts (Escape, Android back, the
  // iOS sheet swipe — nsh's Dialog onCancel) and the header's close icon
  // below. The caller's `onDismiss` is optional: without it attempts are
  // refused. There is no scrim to tap (the full-screen surface is not a
  // floating modal).
  const dismiss = () => {
    Keyboard.dismiss()
    props.onDismiss?.()
  }

  // Escape-while-editing: the native layer swallows the keydown when a
  // content field has the focus (see the basic Dialog's binding); the
  // family keeps the focus-independent binding. Back/swipe are native.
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
        <FullScreenSurface {...props} onExited={() => mounted.set(false)} />
      </ModalSurface>
    </If>
  )
}

/**
 * Props of the mounted full-screen surface: the dialog's own plus the
 * unmount report. `{...props}` keeps every prop a getter (jsx-and-
 * components.md §Spreading props).
 */
type FullScreenSurfaceProps = FullScreenDialogProps & { onExited: () => void }

/**
 * The full-bleed surface. Mounted fresh per open (FullScreenDialog's
 * `<If>` re-creates it), so the enter fade plays on every opening.
 */
function FullScreenSurface(props: FullScreenSurfaceProps) {
  // The hub's SECOND set (`md.comp.full-screen-dialog` → comp.fullScreenDialog.*),
  // registered under its own name — NOT a `dialog` sub-tree.
  const tokens = useCompTokens<FullScreenDialogTokenContract>(
    FULL_SCREEN_DIALOG_TOKEN_NAME,
    FULL_SCREEN_DIALOG_TOKENS,
  )
  const themeSource = useMaterialThemeSource()
  const md = useMaterialTheme()
  const surface = createMotion({
    enter: surfaceEnter(enterOverlayFrom(md)),
  })
  /** The surface and its header controls, for the open focus pass. */
  let surfaceNode: ViewRef | undefined
  let closeNode: ViewRef | undefined
  let confirmNode: ViewRef | undefined

  // Exit bookkeeping (the basic-dialog pattern, one motion): `exiting`
  // marks an exit in flight; `seq` invalidates stale exits — only the
  // LATEST exit may report the unmount, so an interrupted exit can never
  // tear down a newer one.
  let exiting = false
  const seq = { n: 0 }
  effect(() => {
    if (props.open) {
      seq.n++
      if (exiting) {
        exiting = false
        void (async () => {
          surface.play(await specFromCurrent(surface, surfaceEnter(enterOverlayFrom(md))))
        })()
      }
      return
    }
    exiting = true
    const s = seq.n
    void (async () => {
      await surface.play(await specFromCurrent(surface, surfaceExit(exitOverlayFrom(md))))
      // Only the latest exit unmounts, and only while still closed.
      if (s === seq.n && !props.open)
        props.onExited()
    })()
  })

  // accessibility.md §Initial focus: the header's close button is the first
  // interactive element (the caller's `initialFocus` overrides it for a task
  // that starts in the content). The effect runs after this pass's elements
  // exist, so the refs are set.
  effect(() => {
    if (!props.open)
      return
    const requested = typeof props.initialFocus === 'function'
      ? props.initialFocus()
      : props.initialFocus
    const node = requested ?? closeNode ?? confirmNode ?? surfaceNode
    if (node) {
      // The screen reader focus and the keyboard focus (macOS/web; the
      // native dialog has no auto-focus).
      setAccessibilityFocus(node)
      node.focus()
    }
  })

  // Compact fills the window. Read inside the style expression: the body
  // runs once, and windowSize() is a signal.
  const fullBleed = () => windowSize().width < COMPACT_BREAKPOINT
  // Close is the first header control. The header action is the last
  // dialog-owned stop; caller fields in the content sit between the header
  // and the trailing sentinel, so Tab off the real last stop still wraps.
  const focusFirst = () => {
    closeNode?.focus()
  }
  const focusLast = () => {
    const node = enabledAction(props.confirm, confirmNode) ?? closeNode
    node?.focus()
  }

  return (
    <View
      ref={node => (surfaceNode = node)}
      // A full-screen task is a dialog, named by its headline
      // (accessibility.md §Labeling elements). Basic dialogs use alertdialog.
      role="dialog"
      accessibilityLabel={props.headline}
      /* The container: comp.fullScreenDialog.container.color / .elevation /
         .shape (surface @ level0 @ corner-none — measurements' "Container
         shape | 0dp corner radius": no radius, no scrim). Compact windows
         fill the host. From the compact breakpoint the width caps at 560dp
         and the surface stays centered (measurements' max width). */
      testID={props.testID}
      class={props.class}
      style={[
        fullBleed()
          ? {
              position: 'absolute',
              left: 0,
              top: 0,
              right: 0,
              bottom: 0,
            }
          : {
              width: FULL_SCREEN_MAX_WIDTH,
              maxWidth: '100%',
              alignSelf: 'center',
              height: '100%',
            },
        {
          flexDirection: 'column',
          backgroundColor: tokens.container.color(),
          // corner.none resolves to 0 (the shape row is still the source).
          borderRadius: cornerRadiusFrom(md, tokens.container.shape(), 0),
          boxShadow: tokens.container.elevation().boxShadow ?? undefined,
        },
        surface.style,
        props.style,
      ]}
    >
      <FocusTrapSentinel onFocus={focusLast} />
      {/* The 56dp header: close icon (start), headline, text action (end).
          comp.fullScreenDialog.header.container.{height,color,elevation}
          are the header's own rows. The on-scroll container rows have no
          channel (no scroll signal) and stay transcribed-not-applied. */}
      <View
        testID={props.testID
          ? `${props.testID}-header`
          : undefined}
        style={{
          height: tokens.header.container.height(),
          alignSelf: 'stretch',
          flexDirection: 'row',
          alignItems: 'center',
          paddingLeft: HEADER_INSET,
          paddingRight: HEADER_INSET,
          backgroundColor: tokens.header.container.color(),
          boxShadow: tokens.header.container.elevation().boxShadow ?? undefined,
        }}
      >
        <IconButton
          ref={node => (closeNode = node)}
          variant="standard"
          icon={(
            <Icon
              name="close"
              size={tokens.header.icon.size()}
              color={tokens.header.icon.color()}
            />
          )}
          accessibilityLabel="Close"
          onPress={() => {
            Keyboard.dismiss()
            props.onDismiss?.()
          }}
          testID={props.testID
            ? `${props.testID}-close`
            : undefined}
        />
        {props.headline != null
          ? (
              <View
                testID={props.testID
                  ? `${props.testID}-headline`
                  : undefined}
                style={{ flex: 1, justifyContent: 'center' }}
              >
                <Text
                  style={[
                    tokens.header.headline.type(),
                    {
                      color: tokens.header.headline.color(),
                      numberOfLines: 1,
                    },
                  ]}
                >
                  {props.headline}
                </Text>
              </View>
            )
          : (
              <View style={{ flex: 1 }} />
            )}
        {props.confirm != null
          ? (
        // The full-screen header's OWN action set
        // (md.comp.full-screen-dialog.header.action.*) projected into the
        // hosted text Button's scope — the basic card's mechanism
        // (../button/action-theme.ts).
              <MaterialThemeProvider
                reference={themeSource.reference()}
                system={themeSource.system()}
                components={extendComponents(themeSource.components(), textActionThemeOverrides(
                  {
                    label: {
                      color: tokens.header.action.labelText.color(),
                      type: tokens.header.action.labelText.type(),
                    },
                    hover: {
                      labelText: {
                        color: tokens.header.action.hover.labelText.color(),
                      },
                      stateLayer: {
                        color: tokens.header.action.hover.stateLayer.color(),
                        opacity: tokens.header.action.hover.stateLayer.opacity(),
                      },
                    },
                    focus: {
                      labelText: {
                        color: tokens.header.action.focus.labelText.color(),
                      },
                      stateLayer: {
                        color: tokens.header.action.focus.stateLayer.color(),
                        opacity: tokens.header.action.focus.stateLayer.opacity(),
                      },
                    },
                    pressed: {
                      labelText: {
                        color: tokens.header.action.pressed.labelText.color(),
                      },
                      stateLayer: {
                        color: tokens.header.action.pressed.stateLayer.color(),
                        opacity: tokens.header.action.pressed.stateLayer.opacity(),
                      },
                    },
                  },
                  { size: 'sm' },
                ))}
              >
                <Button
                  ref={node => (confirmNode = node)}
                  variant="text"
                  size="sm"
                  label={props.confirm.label}
                  disabled={props.confirm.disabled}
                  onPress={() => {
                    Keyboard.dismiss()
                    props.confirm?.onPress()
                  }}
                  // The text button's own alignSelf is flex-start, which in
                  // this row pins the 40dp control to the top of the 56dp
                  // header. Center it with the close icon and the title.
                  style={{ alignSelf: 'center' }}
                  testID={props.testID
                    ? `${props.testID}-confirm`
                    : undefined}
                />
              </MaterialThemeProvider>
            )
          : null}
      </View>
      {props.divider
        ? (
            <Divider
              testID={props.testID
                ? `${props.testID}-divider`
                : undefined}
              onLayout={props.onDividerLayout}
            />
          )
        : null}
      {/* The content fills below the header with the measurements' 24dp
          top/left/right padding (no bottom row is published — content
          runs to the bottom edge; a caller-pinned footer is the caller's
          layout). */}
      <View
        style={{
          flex: 1,
          flexDirection: 'column',
          paddingTop: CONTENT_PADDING,
          paddingLeft: CONTENT_PADDING,
          paddingRight: CONTENT_PADDING,
        }}
      >
        {props.children}
      </View>
      <FocusTrapSentinel onFocus={focusFirst} />
    </View>
  )
}
