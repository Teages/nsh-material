/**
 * MD3 dialog for nsh, rebuilt on the token-data architecture (L1
 * ./tokens.ts — BOTH hub token sets, `md.comp.dialog` → `comp.dialog.*` and
 * `md.comp.full-screen-dialog` → `comp.fullScreenDialog.*` — plus
 * ./tokens.json for the §Measurements geometry + behavior/motion records →
 * L2 ../../foundation/theme.ts → this renderer; ../button/index.tsx is the
 * reference layering, navigation-drawer.tsx the overlay/scrim/
 * exit-bookkeeping precedent). Sources: the hub docs/components/dialogs/*
 * (both token sets, applied) + androidx AlertDialog.kt /
 * tokens/DialogTokens.kt (v0_210) / Scrim.kt. Every token row's source is
 * cited in ./tokens.ts, every measurement's in the JSON; the notes below
 * carry only the renderer's own decisions.
 *
 * ── Anatomy (hub specs + measurements) ─────────────────────────────────
 * A centered card (container `surfaceContainerHigh` @ level3 @ extra-large
 * 28 corners, 24dp padding, 280dp min / 560dp max width) over the 32%-scrim
 * overlay (the androidx ScrimDefaults extension — neither hub set publishes a
 * scrim row), holding: optional icon (`withIcon.icon` 24dp, secondary,
 * centered — a NAME renders at the token size/color, an element escapes),
 * optional headline (`headline` headline-small on-surface — CENTER-aligned
 * when an icon is present, start-aligned otherwise), the supporting text
 * (`supportingText` body-medium on-surface-variant), the legacy `form` slot
 * (block content between the body and the actions — the M3 text-field dialog
 * pattern) and the action row: up to two TEXT buttons — ONE renderer, Button
 * variant "text" size "sm" — whose label colour, typography and
 * ink/state-layer machinery come from the dialog's OWN `action.*` set, handed
 * to it through the nested scope the action row mounts
 * (../button/action-theme.ts: `comp.button.text.*` ← `action.labelText.color` +
 * `action.<state>.*`, `comp.button.small.labelText` ← `action.labelText.type`),
 * the confirm action rightmost (closest to the
 * trailing edge), the dismiss action to its left. An optional divider
 * (the standalone ../divider component, md.comp.divider.color/thickness)
 * may sit above the actions (`divider` prop).
 *
 * ── Interaction & dismissal ────────────────────────────────────────────
 * The dialog's own surfaces draw NO ripple (the hub set defines state
 * layers for the actions only, which the text Buttons carry): the scrim
 * is a plain dismiss tapper (androidx Scrim.kt dismisses through
 * detectTapGestures — no indication) and the card is a non-interactive
 * container that swallows presses so they never reach the scrim. The
 * scrim tap and Escape (a when:"always" keymap binding while open — the
 * default drops Escape while a focused input holds the keyboard; nsh runs
 * only the newest binding per Escape, so nested dialogs close topmost
 * first) both walk onDismiss after Keyboard.dismiss(); action presses
 * call the action's handler — the caller closes by flipping `open`.
 * DialogAction.disabled disables a confirming action (hub guidelines:
 * confirmations may disable until a choice is made; dismissive never).
 *
 * ── Motion ─────────────────────────────────────────────────────────────
 * While `open` the overlay stays mounted; a close fades the scrim and
 * scales/fades the card out on the ./motion overlay pairings (enter:
 * emphasized decelerate 400ms, exit: emphasized accelerate 200ms) and
 * unmounts only when both finish. The surface lives in DialogOverlay,
 * mounted fresh per open, so the entrances replay on every open; the
 * exit bookkeeping (exiting flag + seq counter) lets a re-open interrupt
 * an exit and lets only the LATEST exit unmount. Neither source tokenizes
 * dialog motion — the 0.8→1 enter / 1→0.9 exit scale factors are the
 * legacy build's documented approximations of the M3 dialog scale-in.
 *
 * The body (`children`) renders inside a body-medium `<Text>`, so strings
 * and `<Text>` spans both pick the supporting-text style; deeper views in
 * `children` are not supported (block content goes in `form`, rendered as
 * a plain view — a view inside text lays out inline on the text baseline).
 *
 * Compatibility: the public API is a backward-compatible superset of the
 * pre-rebuild one (open/onDismiss/icon/headline/children/form/confirm/
 * dismiss/testID/class/style — playground/fixtures/library.tsx and
 * the tests/library-*.test.tsx suites keep compiling; the
 * `<testID>`/-scrim/-confirm/-dismiss ids are unchanged). Additions:
 * `divider?: boolean`, `DialogAction.disabled?`, icon-name slots,
 * headline optional (the hub marks it optional), `-icon`/`-headline`/
 * `-divider` testIDs, and the spec-forced visual changes recorded in the
 * JSON's prior-build delta (headline centers under an icon; 280–560 content
 * width). Reactivity: component bodies run once per mount — every
 * reactive read (md.sys.color, signals) lives inside a JSX expression or the
 * accessor it calls.
 */

import type { Bounds, JSX } from 'nsh'
import type { IconName } from '../../foundation/icon'

import type { DialogTokenContract, FullScreenDialogTokenContract } from './tokens'
import { cleanup, createMotion, effect, Keyboard, keymap, signal, Text, View } from 'nsh'
import { useCompTokens } from '../../foundation/component-tokens'
import { Icon } from '../../foundation/icon'
import { MaterialThemeProvider, useMaterialTheme } from '../../foundation/material-theme'
import { createSpringFade, ENTER_OVERLAY, EXIT_OVERLAY } from '../../foundation/motion'
import { cornerRadius, withAlpha } from '../../foundation/theme'
import { Button, IconButton, textActionThemeOverrides } from '../button'
import { Divider } from '../divider'
import {
  DIALOG_TOKEN_NAME,
  DIALOG_TOKENS,

  FULL_SCREEN_DIALOG_TOKEN_NAME,
  FULL_SCREEN_DIALOG_TOKENS,

} from './tokens'
import data from './tokens.json'

export * from './tokens'

/**
 * An icon slot: a name from ./icon (rendered by the dialog at the
 * `withIcon.icon` token size in the `withIcon.icon` token color — the
 * spec-true path) or a caller-built element (caller owns its size and
 * color).
 */
export type DialogIcon = IconName | JSX.Element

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
   * Called when the scrim is tapped or Escape pressed (both dismiss the
   * keyboard first).
   */
  onDismiss?: () => void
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
  onDividerLayout?: (bounds: Bounds) => void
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
 * Typed view over the JSON's §Measurements block (JSON values arrive widened
 * to string; the cast documents the schema, which is ours and reviewed by
 * tests). The token rows (color / elevation / shape / length / typography)
 * live in ./tokens.ts.
 */
interface DialogData {
  measurement: {
    container: {
      minWidth: number
      maxWidth: number
      padding: number
      sideInset: number
      rowGap: number
    }
    headline: {
      alignWithIcon: 'center' | 'start'
      alignWithoutIcon: 'center' | 'start'
    }
    action: { spaceBetween: number, extraSpaceAbove: number }
    fullScreen: { headerInset: number, contentPadding: number }
  }
}

const D = data as unknown as DialogData

/**
 * "start" alignment → the engine's flex-start (the JSON quotes the hub's
 * measurement vocabulary: 'Center-aligned' / 'Start-aligned').
 */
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
  return typeof spec === 'string'
    ? (
        <Icon name={spec as IconName} size={size} color={color} />
      )
    : (
        spec
      )
}

/**
 * The card's enter: fades in while growing from 80% (the M3 dialog
 * scale-in — ./tokens.json motion.scaleNote: an approximation, no
 * numeric spec in either source), with the enter pairing's timing.
 */
const CARD_ENTER: import('nsh').MotionSpec = {
  duration: ENTER_OVERLAY.duration,
  easing: ENTER_OVERLAY.easing,
  keyframes: {
    opacity: [0, 1],
    scale: [0.8, 1],
  },
}

/**
 * The card's exit: the mirror image — shrinks to 90% while fading out
 * (the exit never returns to the enter scale's 80%), with the exit
 * pairing's timing.
 */
const CARD_EXIT: import('nsh').MotionSpec = {
  duration: EXIT_OVERLAY.duration,
  easing: EXIT_OVERLAY.easing,
  keyframes: {
    opacity: [1, 0],
    scale: [1, 0.9],
  },
}

export function Dialog(props: DialogProps) {
  // The overlay mounts when opened and STAYS mounted until its surface's
  // exit animation finishes (DialogOverlay reports back via `onExited`):
  // the unmount decision lives with the motions, so a close always
  // animates out.
  const mounted = signal(false)
  effect(() => {
    if (props.open)
      mounted.set(true)
  })

  // Escape closes while open — the same path as the scrim tap. The binding
  // is scoped to `open` (effect + cleanup unbind on close and on unmount).
  // when:"always": the DEFAULT would drop Escape while a form field in the
  // dialog holds the keyboard focus — keymap.rs `edits_text` treats every
  // non-typing key, Escape included, as one the focused input may use, and
  // Escape-while-typing is exactly when the dialog must close. Nested
  // dialogs stack bindings; nsh runs only the newest per Escape (the
  // library.tsx nested-dialogs precedent), so the topmost closes first.
  effect(() => {
    if (!props.open)
      return
    const unbind = keymap.bind(
      'escape',
      () => {
        Keyboard.dismiss()
        props.onDismiss?.()
      },
      { when: 'always' },
    )
    cleanup(unbind)
  })

  return (
    <If when={mounted()}>
      <DialogOverlay {...props} onExited={() => mounted.set(false)} />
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
  const tokens = useCompTokens<DialogTokenContract>(DIALOG_TOKEN_NAME, DIALOG_TOKENS)
  const md = useMaterialTheme()
  // Scrim: one opacity spring on the default-effects token (androidx's
  // ScrimAlphaAnimation spec — see createSpringFade; NOT the enter/exit
  // screen pairings, which snap an opacity).
  const scrim = createSpringFade('defaultEffects', md)
  const card = createMotion({ enter: CARD_ENTER })

  // Exit bookkeeping: `exiting` marks an exit in flight (a re-open then
  // replays the entrances, interrupting it); `seq` invalidates stale exits —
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
        void card.play(CARD_ENTER)
      }
      return
    }
    exiting = true
    const s = seq.n
    void (async () => {
      await Promise.all([
        scrim.fadeOut(),
        card.play(CARD_EXIT),
      ])
      // Only the latest exit unmounts, and only while still closed.
      if (s === seq.n && !props.open)
        props.onExited()
    })()
  })

  // The action row rides the card's base row gap under the body/form and adds
  // the derived 8dp (24 = 16+8, the body→actions measurement) only when a body
  // or form sits directly above it — without the divider
  // (JSON measurement.action.extraSpaceAbove).
  // The condition reads INSIDE the JSX expression, so a content change on
  // the mounted overlay re-derives it (reactivity rule).

  return (
    <View
      /* The scrim: comp.dialog.scrim.color @ comp.dialog.scrim.opacity —
         androidx ScrimDefaults (ScrimTokens.ContainerOpacity = 0.32f); the
         md.comp.dialog set defines no scrim rows, so the two leaves are the
         recorded extension. `withAlpha` composes them at read time. */
      testID={props.testID
        ? `${props.testID}-scrim`
        : undefined}
      accessibilityLabel={props.headline}
      role="alert"
      style={[
        {
          position: 'absolute',
          left: 0,
          top: 0,
          right: 0,
          bottom: 0,
          zIndex: 50,
          justifyContent: 'center',
          // sideInset: an engineering constant keeping a content-wide
          // (up to 560dp) card off a narrow screen's edges (JSON
          // measurement.container.sideInsetSource).
          paddingLeft: D.measurement.container.sideInset,
          paddingRight: D.measurement.container.sideInset,
          backgroundColor: withAlpha(tokens.scrim.color(), tokens.scrim.opacity()),
        },
        scrim.style,
      ]}
      onPress={() => {
        Keyboard.dismiss()
        props.onDismiss?.()
      }}
    >
      <View
        testID={props.testID}
        onPress={() => {}}
        focusable={false}
        class={props.class}
        style={[
          {
            alignSelf: 'center',
            minWidth: D.measurement.container.minWidth,
            maxWidth: D.measurement.container.maxWidth,
            flexDirection: 'column',
            paddingTop: D.measurement.container.padding,
            paddingLeft: D.measurement.container.padding,
            paddingRight: D.measurement.container.padding,
            paddingBottom: D.measurement.container.padding,
            // comp.dialog.container.shape (extra-large) resolved against the
            // card's minimum side (the corner row is a CornerToken).
            borderRadius: cornerRadius(
              tokens.container.shape(),
              D.measurement.container.minWidth,
            ),
            backgroundColor: tokens.container.color(),
            // comp.dialog.container.elevation (level3) — the row's own shadow.
            boxShadow: tokens.container.elevation().boxShadow ?? undefined,
            // The card column's base gap (the icon→title / title→body
            // measurements; JSON measurement.container.rowGap).
            rowGap: D.measurement.container.rowGap,
          },
          card.style,
          props.style,
        ]}
      >
        {props.icon != null
          ? (
              <View
                testID={props.testID
                  ? `${props.testID}-icon`
                  : undefined}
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
                  alignSelf: toAlign(
                    props.icon != null
                      ? D.measurement.headline.alignWithIcon
                      : D.measurement.headline.alignWithoutIcon,
                  ),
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
        {props.children != null
          ? (
              <View style={{ alignSelf: 'stretch' }}>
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
              </View>
            )
          : null}
        {props.form != null
          ? (
              <View style={{ alignSelf: 'stretch' }}>
                {props.form}
              </View>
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
                overrides={textActionThemeOverrides(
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
                )}
              >
                <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'flex-end',
                    columnGap: D.measurement.action.spaceBetween,
                    paddingTop:
                  !props.divider && (props.children != null || props.form != null)
                    ? D.measurement.action.extraSpaceAbove
                    : 0,
                  }}
                >
                  {props.dismiss != null
                    ? (
                        <Button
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
      </View>
    </View>
  )
}

// ---------------------------------------------------------------------------
// FullScreenDialog (the hub's second variant)
// ---------------------------------------------------------------------------

export interface FullScreenDialogProps {
  /** Whether the full-screen dialog shows. */
  open: boolean
  /**
   * Called when the close (X) icon is pressed or Escape pressed (both
   * dismiss the keyboard first; closing is the caller's job — flipping
   * `open`). There is no scrim: a full-screen dialog is not a floating
   * modal (hub "Dialog windows"), so there is no outside tap to catch.
   */
  onDismiss?: () => void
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
  onDividerLayout?: (bounds: Bounds) => void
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
const SURFACE_ENTER: import('nsh').MotionSpec = {
  duration: ENTER_OVERLAY.duration,
  easing: ENTER_OVERLAY.easing,
  keyframes: {
    opacity: [0, 1],
  },
}

/** The mirror-image exit fade (the same approximation). */
const SURFACE_EXIT: import('nsh').MotionSpec = {
  duration: EXIT_OVERLAY.duration,
  easing: EXIT_OVERLAY.easing,
  keyframes: {
    opacity: [1, 0],
  },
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
 * surface because the surface is the only dialog other dialogs may stack
 * onto — same zIndex plane, later sibling wins). Motion approximates the
 * container-transform entry with a fade (see SURFACE_ENTER). Escape closes
 * while open (`when: "always"` — the ./dialog ruling: the default drops
 * Escape while a focused form field holds the keyboard). The header's
 * on-scroll `header.onScroll.container.*` rows are transcribed as tokens but
 * have NO channel (no scroll signal in this API — listed unconsumed in
 * ./tokens.ts); the adaptive full-screen↔basic swap needs a window
 * size class nsh does not expose. a11y: the alert-dialog role is the BASIC
 * dialog's rule (hub accessibility.md) — the full-screen surface carries
 * no role; its controls (close icon, action, content fields) label
 * themselves.
 */
export function FullScreenDialog(props: FullScreenDialogProps) {
  // The same open/exit machinery as the basic dialog: the surface mounts
  // when opened and stays mounted until its exit fade finishes (the
  // surface reports back via `onExited`), so a close always animates out.
  const mounted = signal(false)
  effect(() => {
    if (props.open)
      mounted.set(true)
  })

  // Escape closes while open — the scrim-tap twin of the basic dialog's
  // dismissal, minus the scrim (when:"always"; see ./dialog's header).
  effect(() => {
    if (!props.open)
      return
    const unbind = keymap.bind(
      'escape',
      () => {
        Keyboard.dismiss()
        props.onDismiss?.()
      },
      { when: 'always' },
    )
    cleanup(unbind)
  })

  return (
    <If when={mounted()}>
      <FullScreenSurface {...props} onExited={() => mounted.set(false)} />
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
  const surface = createMotion({ enter: SURFACE_ENTER })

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
        void surface.play(SURFACE_ENTER)
      }
      return
    }
    exiting = true
    const s = seq.n
    void (async () => {
      await surface.play(SURFACE_EXIT)
      // Only the latest exit unmounts, and only while still closed.
      if (s === seq.n && !props.open)
        props.onExited()
    })()
  })

  return (
    <View
      /* The full-bleed container: comp.fullScreenDialog.container.color /
         .elevation / .shape (surface @ level0 @ corner-none — the hub
         measurements' "Container shape | 0dp corner radius": no radius, no
         scrim; the surface IS the screen). "Container width | Container
         width; Max 560dp" is recorded-not-applied: the width cap matters
         only on non-compact windows, where the guideline says to use the
         basic dialog instead — this API exposes no window size class, so
         the surface fills its host. */
      testID={props.testID}
      class={props.class}
      style={[
        {
          position: 'absolute',
          left: 0,
          top: 0,
          right: 0,
          bottom: 0,
          zIndex: 50,
          flexDirection: 'column',
          backgroundColor: tokens.container.color(),
          // corner.none resolves to 0 (the shape row is still the source).
          borderRadius: cornerRadius(tokens.container.shape(), 0),
          boxShadow: tokens.container.elevation().boxShadow ?? undefined,
        },
        surface.style,
        props.style,
      ]}
    >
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
          paddingLeft: D.measurement.fullScreen.headerInset,
          paddingRight: D.measurement.fullScreen.headerInset,
          backgroundColor: tokens.header.container.color(),
          boxShadow: tokens.header.container.elevation().boxShadow ?? undefined,
        }}
      >
        <IconButton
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
                  numberOfLines={1}
                  style={[
                    tokens.header.headline.type(),
                    {
                      color: tokens.header.headline.color(),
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
                overrides={textActionThemeOverrides(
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
                )}
              >
                <Button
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
          paddingTop: D.measurement.fullScreen.contentPadding,
          paddingLeft: D.measurement.fullScreen.contentPadding,
          paddingRight: D.measurement.fullScreen.contentPadding,
        }}
      >
        {props.children}
      </View>
    </View>
  )
}
