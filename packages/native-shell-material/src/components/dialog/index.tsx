/**
 * MD3 dialogs: `Dialog` (a modal card over a scrim) and `FullScreenDialog`.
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

// accessibility.md "Labeling elements": a basic dialog is an alertdialog named
// by its headline (nsh has no aria-labelledby); a full-screen dialog is a task
// surface, so it takes the dialog role with the same label.

/** An icon slot: a name (sized/colored by the withIcon.icon tokens) or a caller element. */
export type DialogIcon = IconSource | JSX.Element

/** A dialog action button, rendered as a text button. */
export interface DialogAction {
  label: string
  /** Called when pressed (close the dialog yourself). */
  onPress: () => void
  /** Hub: confirming actions may disable; dismissive actions never do. */
  disabled?: boolean
}

export interface DialogProps {
  open: boolean
  /** Scrim press, Escape, back or swipe. Omitted = attempts refused. */
  onDismiss?: () => void
  /** The FIRST interactive element (a function is read at open); default: first action, else card. */
  initialFocus?: ViewRef | (() => ViewRef | undefined)
  /** An icon NAME (the withIcon.icon tokens) or an element, centered above the headline. */
  icon?: DialogIcon
  /** Headline-small; optional in the hub, and labels the dialog for AT. */
  headline?: string
  /** Body content, rendered inside the supporting-text-styled `<Text>`. */
  children?: JSX.Element
  /** A form slot rendered as a plain view, NOT inside the body `<Text>`. */
  form?: JSX.Element
  /** The hub's optional divider above the actions; only when actions exist. */
  divider?: boolean
  onDividerLayout?: (e: { bounds: Bounds }) => void
  /** The primary action (rightmost). */
  confirm?: DialogAction
  /** The cancel action, left of `confirm`. */
  dismiss?: DialogAction
  testID?: string
  class?: string
  style?: any
}

/** The hub's dialog measurements that are not token rows. */
const CARD_MIN_WIDTH = 280
const CARD_MAX_WIDTH = 560
const CARD_PADDING = 24
/** Keeps a content-wide card off a narrow screen's edges. */
const CARD_SIDE_INSET = 24
const ROW_GAP = 16
const ACTION_GAP = 8
/** body→actions 24dp = the 16dp row gap + this 8dp. */
const ACTION_EXTRA_SPACE_ABOVE = 8
// specs.md pads top/left/right 24dp, but a top pad would push the 40dp
// controls out of the 56dp header — so only the horizontal inset applies.
const HEADER_INSET = 24
const CONTENT_PADDING = 24
// Full-screen dialogs are compact-only; wider windows cap and center the surface.
const COMPACT_BREAKPOINT = 600
const FULL_SCREEN_MAX_WIDTH = 560

/**
 * A Tab stop with no box of its own: Shift+Tab off the first control and Tab
 * off the last wrap, so focus stays in the dialog. Not hidden from assistive
 * tech — that would also drop it from the Tab order.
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

function requestedFocus(initial: DialogProps['initialFocus']): ViewRef | undefined {
  return typeof initial === 'function'
    ? initial()
    : initial
}

function enabledAction(action: DialogAction | undefined, node: ViewRef | undefined): ViewRef | undefined {
  return action != null && action.disabled !== true
    ? node
    : undefined
}

function toAlign(a: 'center' | 'start'): 'center' | 'flex-start' {
  return a === 'center'
    ? 'center'
    : 'flex-start'
}

function renderIconSlot(spec: DialogIcon, color: string, size: number): JSX.Element {
  return isIconSource(spec)
    ? (
        <Icon name={iconName(spec)} icon={iconData(spec)} size={size} color={color} />
      )
    : (
        spec
      )
}

/** The card's enter: fade in while growing from 80% (no source publishes a number). */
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

/** The mirror-image exit: shrink to 90% (the exit never returns to 80%). */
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
  // The overlay mounts on open and STAYS mounted until its exit finishes, so a
  // close always animates out (the native modal layer is held open too).
  const mounted = signal(false)
  effect(() => {
    if (props.open)
      mounted.set(true)
  })

  // One dismissal path for the native attempts (nsh's Dialog `onCancel`) and
  // the family's scrim press. Omitted `onDismiss` refuses the attempt.
  const dismiss = () => {
    Keyboard.dismiss()
    props.onDismiss?.()
  }

  // NOTE: a focused form field swallows the native Escape (input editing
  // consumes the keydown before the modal's cancel), so the family keeps a
  // focus-independent binding; nesting keeps the newest dialog's binding.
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
        // 24dp bounds the card off the window edges.
        style={{ padding: CARD_SIDE_INSET }}
      >
        <DialogOverlay {...props} onExited={() => mounted.set(false)} />
      </ModalSurface>
    </If>
  )
}

/** Props of the mounted dialog surface: the dialog's own plus the unmount report. */
type DialogOverlayProps = DialogProps & { onExited: () => void }

/**
 * The dialog surface: scrim + card, each with its own motion. Mounted fresh per
 * open, so the enter motions animate every opening.
 */
function DialogOverlay(props: DialogOverlayProps) {
  const themeSource = useMaterialThemeSource()
  const tokens = useCompTokens<DialogTokenContract>(DIALOG_TOKEN_NAME, DIALOG_TOKENS)
  const md = useMaterialTheme()
  // Scrim: one opacity spring on the default-effects token (androidx's
  // ScrimAlphaAnimation; not the enter/exit pairings, which snap an opacity).
  const scrim = createSpringFade('defaultEffects', md)
  const card = createMotion({
    enter: cardEnter(enterOverlayFrom(md)),
  })
  /** The card and its action views, for the open focus pass. */
  let cardNode: ViewRef | undefined
  let dismissNode: ViewRef | undefined
  let confirmNode: ViewRef | undefined

  // `exiting` marks an exit in flight; `seq` invalidates stale exits so only
  // the LATEST may report the unmount.
  let exiting = false
  const seq = { n: 0 }
  effect(() => {
    if (props.open) {
      seq.n++
      scrim.fadeIn() // re-targets an in-flight exit smoothly (one spring)
      if (exiting) {
        exiting = false
        // The re-enter reverses from the held progress, not the spec's first frame.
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

  // accessibility.md §Initial focus: the caller's `initialFocus`, else the
  // first rendered action, else the card. Runs after this pass's elements exist.
  effect(() => {
    if (!props.open)
      return
    const requested = typeof props.initialFocus === 'function'
      ? props.initialFocus()
      : props.initialFocus
    const node = requested ?? dismissNode ?? confirmNode ?? cardNode
    if (node) {
      // Screen-reader focus AND keyboard focus (the native dialog has no
      // auto-focus). A `focusable={false}` node (the card fallback) ignores the
      // keyboard call and keeps the a11y one.
      setAccessibilityFocus(node)
      node.focus()
    }
  })

  // The sentinels sit outside the caller's form, so a caller-named field is
  // the first stop and the last enabled action is the last.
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
      {/* The family's scrim + card inside the native modal popup. The scrim:
         comp.dialog.scrim.{color,opacity} — androidx ScrimDefaults; the dialog
         set defines no scrim rows, so the two leaves are the recorded extension.
         A BACKDROP, not a control: the card is its SIBLING above. Web turns a
         pressable with no role into a button, so it is named and hidden from
         the platform trees (a labelled visible scrim would hide the card). */}
      <View
        testID={props.testID
          ? `${props.testID}-scrim`
          : undefined}
        focusable={false}
        // Web turns a pressable with no role into a button; name it, and the
        // hidden flag keeps it out of the platform trees.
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
        // accessibility.md: basic dialogs take the alertdialog role, named by the headline.
        role="alertdialog"
        accessibilityLabel={props.headline}
        // NOTE: NOT pressable — a pressable container would be one accessibility
        // ELEMENT on iOS and hide the actions; the scrim is a sibling behind it.
        focusable={false}
        class={props.class}
        style={[
          {
            alignSelf: 'center',
            minWidth: CARD_MIN_WIDTH,
            maxWidth: CARD_MAX_WIDTH,
            // The body/form scrolls between the pinned title and actions.
            maxHeight: '100%',
            flexDirection: 'column',
            paddingTop: CARD_PADDING,
            paddingLeft: CARD_PADDING,
            paddingRight: CARD_PADDING,
            paddingBottom: CARD_PADDING,
            // comp.dialog.container.shape resolved against the card's minimum side.
            borderRadius: cornerRadiusFrom(
              md,
              tokens.container.shape(),
              CARD_MIN_WIDTH,
            ),
            backgroundColor: tokens.container.color(),
            boxShadow: tokens.container.elevation().boxShadow ?? undefined,
            // icon→title / title→body.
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
                // Decorative: the headline names the dialog; a caller element
                // inside must not become a second, redundant stop.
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
        // The action rows projected into the hosted text Buttons' nested scope
        // (../button/action-theme.ts); no second button renderer.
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

// FullScreenDialog (the hub's second variant)
// ---------------------------------------------------------------------------

export interface FullScreenDialogProps {
  open: boolean
  /** The close icon, Escape, back or swipe. Omitted = attempts refused (no scrim here). */
  onDismiss?: () => void
  /** Defaults to the header's close button; a function is read at open. */
  initialFocus?: ViewRef | (() => ViewRef | undefined)
  /** Header title-large (optional in the hub); long titles belong in the content. */
  headline?: string
  /** A plain view below the header, NOT inside a styled `<Text>`; sibling spacing is the caller's. */
  children?: JSX.Element
  /**
   * The header's end-side text action (e.g. Save). The hub wants it never
   * disabled and never opening a second dialog; `DialogAction` is reused for
   * API symmetry, so that is the caller's to honour.
   */
  confirm?: DialogAction
  /** The optional divider under the header. */
  divider?: boolean
  /** Reports the actual divider rule's frame. */
  onDividerLayout?: (e: { bounds: Bounds }) => void
  testID?: string
  class?: string
  style?: any
}

/**
 * NOTE: the hub's container-transform entry cannot be expressed here (no
 * shared-element source), and a scale would read as camera zoom.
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

/** The mirror-image exit fade. */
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
 * The hub's second dialog variant: a full-bleed task surface with a 56dp header,
 * an optional divider and content.
 *
 * NOTE: androidx ships no full-screen dialog composable in the pinned snapshot.
 */
export function FullScreenDialog(props: FullScreenDialogProps) {
  const mounted = signal(false)
  effect(() => {
    if (props.open)
      mounted.set(true)
  })

  // One dismissal path for the native attempts and the header's close icon.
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

/** Props of the mounted full-screen surface: the dialog's own plus the unmount report. */
type FullScreenSurfaceProps = FullScreenDialogProps & { onExited: () => void }

/** The full-bleed surface; mounted fresh per open, so the enter fade plays every time. */
function FullScreenSurface(props: FullScreenSurfaceProps) {
  // The hub's second set, registered under its own name (not a `dialog` sub-tree).
  const tokens = useCompTokens<FullScreenDialogTokenContract>(
    FULL_SCREEN_DIALOG_TOKEN_NAME,
    FULL_SCREEN_DIALOG_TOKENS,
  )
  const themeSource = useMaterialThemeSource()
  const md = useMaterialTheme()
  const surface = createMotion({
    enter: surfaceEnter(enterOverlayFrom(md)),
  })
  let surfaceNode: ViewRef | undefined
  let closeNode: ViewRef | undefined
  let confirmNode: ViewRef | undefined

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
      if (s === seq.n && !props.open)
        props.onExited()
    })()
  })

  effect(() => {
    if (!props.open)
      return
    const requested = typeof props.initialFocus === 'function'
      ? props.initialFocus()
      : props.initialFocus
    const node = requested ?? closeNode ?? confirmNode ?? surfaceNode
    if (node) {
      setAccessibilityFocus(node)
      node.focus()
    }
  })

  const fullBleed = () => windowSize().width < COMPACT_BREAKPOINT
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
      // Basic dialogs use alertdialog; a full-screen task is a `dialog`.
      role="dialog"
      accessibilityLabel={props.headline}
      /* Surface @ level0 @ corner-none: no radius, no scrim. Compact windows
         fill the host; wider ones cap at the measurements' 560dp, centered. */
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
          borderRadius: cornerRadiusFrom(md, tokens.container.shape(), 0),
          boxShadow: tokens.container.elevation().boxShadow ?? undefined,
        },
        surface.style,
        props.style,
      ]}
    >
      <FocusTrapSentinel onFocus={focusLast} />
      {/* The 56dp header: close icon, headline, text action. Its on-scroll
          rows have no channel and stay transcribed-not-applied. */}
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
