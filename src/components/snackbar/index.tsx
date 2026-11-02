/**
 * MD3 snackbar for nsh — token-stack rebuild (md.comp.snackbar).
 *
 * A brief confirmation message on an inverse-surface pill (corner
 * extra-small, elevation level 3, 48dp single-line min height — the
 * two-line row grows it) anchored near the bottom of the screen, with an
 * optional inverse-primary text action and an optional close affordance
 * (hub anatomy: Container; Supporting text; Action; Close button).
 * Data: ./tokens.json for the geometry/elevation/shape/type/behavior
 * rows (hub specs.md 40-row set; androidx
 * Snackbar.kt/SnackbarHost.kt/SnackbarTokens.kt agree on every applied
 * shape/height row) and ./tokens.ts for the COLOR rows as
 * md.comp.snackbar.* definitions (read through useCompTokens). The
 * catalog demonstrates it; the queueing host lives in ./snackbar-host and
 * shares this file's pill pieces.
 *
 * ## PLACEMENT
 *
 * Place inside a full-height container with room at the bottom edge (the
 * app root works): the snackbar positions itself `absolute` bottom/left/
 * right 16, above content (`zIndex` 50). No scrim — the app stays
 * interactive (hub guidelines §Behavior: snackbars don't block).
 *
 * ## DURATION (androidx SnackbarDuration semantics)
 *
 * `duration` accepts a NUMBER of milliseconds (the pre-rebuild meaning —
 * explicit numbers always win) or a preset name: `"short"` (4000ms),
 * `"long"` (10000ms), `"indefinite"` (no auto-dismiss). The DEFAULT is
 * androidx's `showSnackbar` rule — actionless snackbars auto-dismiss
 * after 4000ms (hub: 4–10s), ACTIONED snackbars stay until acted on or
 * dismissed (hub accessibility: "Snackbars with actions shouldn't
 * auto-dismiss"). The pre-rebuild always-4000 default changed with this
 * rebuild (spec-forced, recorded in the JSON apiMapping). The timer
 * restarts whenever `open`/`duration`/`actionLabel` change while open
 * and is cleared on close and unmount. Pressing the action calls
 * `onAction` only — call `onDismiss` from your handler if the action
 * should also close the snackbar (the HOST auto-completes instead).
 *
 * ## CUSTOM CONTENT
 *
 * `children` replaces the default text/action/dismiss row with
 * caller-built content INSIDE the spec surface — androidx's custom
 * snackbar slot (SnackbarHost.kt: "If you want to customize appearance
 * of the Snackbar, you can pass your own version as a child of the
 * SnackbarHost", the `snackbar: @Composable (SnackbarData) -> Unit`
 * parameter whose default is `{ Snackbar(it) }`). The pill keeps every
 * container row — inverse-surface, corner extra-small, elevation
 * level3, the 16/16/14/14 padding, the rise/fall motion and the
 * timer/Escape dismissal — while the content owns its own affordances:
 * style it with the inverse family (inverse-* tokens) and call
 * onDismiss from your own handlers. `message` stays the pill's
 * accessibility label when given; children-only pills carry
 * role="alert" unlabeled and read through the content's own Texts.
 * The auto-dismiss DEFAULT still keys off `actionLabel` (children with
 * none default to the 4000ms short rule — pass an explicit duration).
 *
 * ## DISMISSAL PATHS
 *
 * - auto-dismiss timer → `onDismiss`
 * - Escape while open → `onDismiss` (hub accessibility keyboard table:
 *   "Esc — Dismisses the snackbar when in focus"; bound with
 *   `when: "always"` per the navigation-drawer precedent so it fires
 *   even while a focused input holds keyboard focus). ADDITIVE: the
 *   pre-rebuild snackbar had no Escape path.
 * - the close affordance (`withDismissAction`, the hub icon rows /
 *   androidx `withDismissAction`) → `onDismiss` (androidx:
 *   `snackbarData.dismiss()` → Dismissed)
 * - the action press → `onAction` only (caller decides dismissal)
 *
 * ## A11Y
 *
 * The pill carries `role="alert"` with the message as its label — the
 * closest nsh channel to the hub's polite live region. A real
 * live-region/announce primitive is a KNOWN FRAMEWORK GAP (the
 * text-field backlog precedent — recorded in the JSON notExposed, not
 * faked). Focus is never moved or trapped (hub §Focus).
 *
 * ## STATE LAYERS + RIPPLE (the rebuild's core change)
 *
 * The action's press feedback is the Material ink ripple on every
 * platform (Android native `android.ripple`, the ported ./ripple ink
 * elsewhere); hover/focus are state layers ON the element's own frame
 * (`hoverStyle`/`focusStyle`, flat blends over the pill's inverse
 * surface). The pre-rebuild drew them as an OVERLAY CHILD tinted
 * inverse-ON-SURFACE at 8/12/12 — both mechanism (banned: lags
 * LayoutAnimation on native) and color (the hub's action layers are
 * inverse-PRIMARY) are corrected by the hub rows. The close affordance
 * layers inverse-on-surface per its own hub rows.
 *
 * Motion (motion.ts createSnackbarMotion): the 64pt rise/fall on the
 * expressive fast-spatial spring + the fade on the fast-effects spring —
 * androidx SnackbarHost.kt animates opacity with
 * MotionSchemeKeyTokens.FastEffects and its spatial companion (their
 * 0.8→1 scale; our documented slide displacement) with FastSpatial, one
 * spec per channel for both directions. Reduced-motion follows the
 * system natively.
 */

import type { JSX, ViewStyle } from 'nsh'
import type { AnimatedColor, ComponentTokenTree, StaticColor } from '../../foundation/component-tokens'
import type { BaseTheme } from '../../foundation/material-theme'
import type { SnackbarTokenContract } from './tokens'
import {
  Animated,
  cleanup,
  computed,
  createMotion,
  effect,
  Keyboard,
  keymap,
  platform,
  signal,
  Text,
  View,
} from 'nsh'
import { useCompTokens } from '../../foundation/component-tokens'
import { Icon } from '../../foundation/icon'
import { useMaterialTheme } from '../../foundation/material-theme'
import { createRipple } from '../../foundation/ripple'
import {
  cornerRadius,
  hitSlopForTarget,
  shadowWithColor,
  springConfig,
  springConfigFrom,
  stateLayerBackground,
  withAlpha,
} from '../../foundation/theme'
import { SNACKBAR_TOKENS } from './tokens'
import data from './tokens.json'

export * from './tokens'

const IS_ANDROID = platform.os === 'android'

/* ═══════════════ L1→L2: transcribed data, resolved once per pill ═══════════════ */

/**
 * The snackbar's rise/fall travel (pt) — the pre-rebuild build's
 * engineering displacement (Nonetokens.json behavior.motion; the
 * hub publishes no number), kept over androidx's 0.8→1 scale: a scale
 * needs a transform origin an absolutely-positioned pill can't share
 * across platforms.
 */
const SLIDE = 64

/**
 * The snackbar's motion: TWO springs, re-targeted per phase — the alpha
 * on the fast-effects token (androidx SnackbarHost.kt's animatedOpacity
 * with MotionSchemeKeyTokens.FastEffects) and the rise/fall on the
 * expressive fast-spatial spring (their animatedScale's FastSpatial —
 * our documented slide displacement instead of their scale). One spec
 * per channel for both directions, so an open interrupting a close (or
 * vice versa) continues from the current value and velocity.
 *
 * `atRest` (the host's DEPARTING snapshots): born on screen — initial
 * opacity 1 / translateY 0 — and only ever exits. Live rows start hidden
 * below and enter() from their open-effect. Shared by ./snackbar's
 * standalone pill and ./snackbar-host's rows.
 */
export function createSnackbarMotion(
  opts: { atRest?: boolean, md?: BaseTheme } = {},
) {
  const spec = (name: 'fastEffects' | 'fastSpatial') =>
    opts.md === undefined
      ? springConfig(name)
      : springConfigFrom(opts.md, name)
  const pill = createMotion({
    initial: {
      opacity: opts.atRest ? 1 : 0,
      translateY: opts.atRest ? 0 : SLIDE,
    },
  })
  return {
    /**
     * Style fragment binding both animated channels — spread it on the
     * pill View after its static styles.
     */
    style: pill.style,
    /** Rise + fade in. */
    enter(): void {
      Animated.spring(pill.opacity, {
        toValue: 1,
        ...spec('fastEffects'),
      }).start()
      Animated.spring(pill.translateY, {
        toValue: 0,
        ...spec('fastSpatial'),
      }).start()
    },
    /**
     * Drop + fade out; resolves when BOTH springs settle (await it
     * before unmounting) or `false` if something stopped them.
     */
    exit(): Promise<boolean> {
      return Animated.parallel([
        Animated.spring(pill.opacity, {
          toValue: 0,
          ...spec('fastEffects'),
        }),
        Animated.spring(pill.translateY, {
          toValue: SLIDE,
          ...spec('fastSpatial'),
        }),
      ]).start()
    },
  }
}

/** The androidx SnackbarDuration presets, as prop values. */
export type SnackbarDurationName = 'short' | 'long' | 'indefinite'

const DURATIONS = data.behavior.duration as {
  short: number
  long: number
  indefinite: null
}

/**
 * The auto-dismiss delay in ms, or null for indefinite (no timer).
 * Explicit NUMBERS pass through (the pre-rebuild contract); presets map
 * through the androidx toMillis table; `undefined` takes the androidx
 * default rule — actionless → short, actioned → indefinite.
 */
export function snackbarDurationMs(
  duration: number | SnackbarDurationName | undefined,
  hasAction: boolean,
): number | null {
  if (typeof duration === 'number')
    return duration
  const name = duration ?? (hasAction ? 'indefinite' : 'short')
  if (name === 'indefinite')
    return null
  return name === 'long'
    ? DURATIONS.long
    : DURATIONS.short
}

/** Resolved colors of one pill. */
export interface SnackbarColors {
  /**
   * md.comp.snackbar.container.color — the pill background. STATIC: the
   * hover/focus composites blend the state layers INTO it.
   */
  container: StaticColor
  /** supporting-text.color — the message (a Text color, animatable). */
  message: AnimatedColor
  /**
   * action.label-text.color for the interaction passed to `snackbarColors`
   * (default rows agree — inverse-primary) — the action Text's color
   * (animatable).
   */
  action: AnimatedColor
  /**
   * action.(hover|focus|pressed).state-layer.color, full alpha — the
   * ink base (static).
   */
  actionLayer: StaticColor
  /**
   * The native ripple / ported ink color: actionLayer at the pressed
   * state-layer alpha.
   */
  actionRipple: string
  /**
   * Pre-blended hover/focus state layers over the container (the
   * hoverStyle/focusStyle backgrounds).
   */
  actionHover: string
  actionFocus: string
  /**
   * icon.color for the interaction passed to `snackbarColors` (default rows
   * agree — inverse-on-surface; the static `Icon` paint).
   */
  icon: StaticColor
  /** icon.(hover|focus|pressed).state-layer.color, full alpha. */
  iconLayer: StaticColor
  iconRipple: string
  iconHover: string
  iconFocus: string
}

/**
 * The live interaction whose action/icon CONTENT rows paint. The hub prints
 * `action.<state>.label-text.color` and `icon.<state>.icon.color` (all equal
 * the resting row today), so only a theme override proves the live row is
 * read.
 */
export type SnackbarInteraction = 'rest' | 'hover' | 'focus' | 'pressed'

/**
 * The per-state color resolution of the hub rows, read from the component
 * token tree (md.comp.snackbar.*) — call inside JSX or a `computed` (each
 * token read is tracked, so the theme read stays reactive). `interaction`
 * selects the action label / icon content row (default `rest`).
 *
 * `tokens` is the tree the caller bound in its body (./component-tokens'
 * `useCompTokens("snackbar", SNACKBAR_TOKENS)`); it is REQUIRED — the resolver never
 * binds a tree itself, so the value a caller reads is the value the
 * component painted.
 */
export function snackbarColors(
  tokens: ComponentTokenTree<SnackbarTokenContract>,
  interaction: SnackbarInteraction = 'rest',
): SnackbarColors {
  const container = tokens.container.color()
  const actionLayer = tokens.action.pressed.stateLayer.color()
  const iconLayer = tokens.icon.pressed.stateLayer.color()
  const actionRow = interaction === 'rest'
    ? null
    : tokens.action[interaction]
  const iconRow = interaction === 'rest'
    ? null
    : tokens.icon[interaction]
  return {
    container,
    message: tokens.supportingText.color(),
    action: actionRow
      ? actionRow.labelText.color()
      : tokens.action.labelText.color(),
    actionLayer,
    // The per-state opacity rows are token leaves referencing the sys
    // opacities, so a themed override reaches the composite.
    actionRipple: withAlpha(actionLayer, tokens.action.pressed.stateLayer.opacity()),
    actionHover: stateLayerBackground(
      container,
      tokens.action.hover.stateLayer.color(),
      tokens.action.hover.stateLayer.opacity(),
    ),
    actionFocus: stateLayerBackground(
      container,
      tokens.action.focus.stateLayer.color(),
      tokens.action.focus.stateLayer.opacity(),
    ),
    icon: iconRow
      ? iconRow.icon.color()
      : tokens.icon.color(),
    iconLayer,
    iconRipple: withAlpha(iconLayer, tokens.icon.pressed.stateLayer.opacity()),
    iconHover: stateLayerBackground(
      container,
      tokens.icon.hover.stateLayer.color(),
      tokens.icon.hover.stateLayer.opacity(),
    ),
    iconFocus: stateLayerBackground(
      container,
      tokens.icon.focus.stateLayer.color(),
      tokens.icon.focus.stateLayer.opacity(),
    ),
  }
}

/**
 * The pill's container frame minus its background, read from the token
 * tree (shape / both height rows / elevation / shadow color are spec rows).
 * `twoLines` selects `withTwoLines.container.height`; the caller measures the
 * laid-out message (androidx Snackbar.kt's `isOneLine` rule).
 */
function pillFrame(
  tokens: ComponentTokenTree<SnackbarTokenContract>,
  twoLines: boolean,
): ViewStyle {
  const minHeight = twoLines
    ? tokens.withTwoLines.container.height()
    : tokens.withSingleLine.container.height()
  const elevation = tokens.container.elevation()
  const boxShadow = shadowWithColor(elevation.boxShadow, tokens.container.shadowColor())
  return {
    minHeight,
    paddingLeft: data.container.padding.horizontal,
    paddingRight: data.container.padding.horizontal,
    paddingTop: data.container.padding.vertical,
    paddingBottom: data.container.padding.vertical,
    borderRadius: cornerRadius(tokens.container.shape(), minHeight),
    ...(boxShadow === null
      ? {}
      : { boxShadow }),
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: data.container.contentGap,
  }
}

/**
 * The full pill container style: the static frame + the reactive
 * background. Call inside JSX with a live colors accessor. Shared with
 * ./snackbar-host's rows (which drop the anchor keys).
 */
export function snackbarContainerStyle(
  tokens: ComponentTokenTree<SnackbarTokenContract>,
  colors: () => SnackbarColors,
  twoLines = false,
): ViewStyle {
  return {
    ...pillFrame(tokens, twoLines),
    backgroundColor: colors().container,
  }
}

/* ═══════════════ Shared pill content (./snackbar-host reuses it) ═══════════════ */

/**
 * The action's symmetric hitSlop (pre-rebuild contract; the label-sized
 * host is below the 48dp target — legacy carried, JSON action note).
 */
const ACTION_HIT_SLOP = 8

/**
 * The action text button: ripple + own-frame state layers (see the
 * header's STATE LAYERS section). `colors` is the pill's accessor — one
 * computed per pill.
 */
export function SnackbarAction(props: {
  label: string
  onPress: () => void
  colors: () => SnackbarColors
  tokens: ComponentTokenTree<SnackbarTokenContract>
  testID?: string
}) {
  const ripple = createRipple()
  /**
   * The live interaction for the hub's per-state action label row. The
   * engine has no press-cancel callback, but `onPressUp` is the end of the
   * press (release/move-away/cancel) and `onHoverOut`/`onBlur` end the other
   * two, so no signal sticks past its state.
   */
  const hovered = signal(false)
  const focused = signal(false)
  const pressed = signal(false)
  const interaction = (): SnackbarInteraction =>
    pressed()
      ? 'pressed'
      : focused()
        ? 'focus'
        : hovered()
          ? 'hover'
          : 'rest'
  const content = computed(() => snackbarColors(props.tokens, interaction()))
  return (
    <View
      role="button"
      hitSlop={ACTION_HIT_SLOP}
      accessibilityLabel={props.label}
      onPress={props.onPress}
      testID={props.testID}
      onTouchStart={ripple.touchProps.onTouchStart}
      onHoverMove={ripple.touchProps.onHoverMove}
      onHoverIn={() => hovered.set(true)}
      onHoverOut={() => {
        hovered.set(false)
        ripple.touchProps.onHoverOut()
      }}
      onFocus={() => focused.set(true)}
      onBlur={() => focused.set(false)}
      onPressDown={() => {
        pressed.set(true)
        ripple.touchProps.onPressDown()
      }}
      onPressUp={() => {
        pressed.set(false)
        ripple.touchProps.onPressUp()
      }}
      onLayout={ripple.touchProps.onLayout}
      android={{
        ripple: { color: props.colors().actionRipple, foreground: true },
      }}
      style={{
        overflow: 'hidden',
        // The engineering ink-clip radius: the family shape over the
        // label's 20dp line box (the hub publishes no action shape row).
        borderRadius: cornerRadius(props.tokens.container.shape(), 20),
      }}
      hoverStyle={{ backgroundColor: props.colors().actionHover }}
      focusStyle={{ backgroundColor: props.colors().actionFocus }}
    >
      {/* The pressed ink (non-Android): clipped by this view's own frame
       * (overflow:hidden above); color = the action state-layer color. */}
      {IS_ANDROID
        ? null
        : ripple.ink(props.colors().actionLayer)}
      {/* Action label: md.comp.snackbar.action.label-text.type = label-large
       * (tokens/snackbar/tokens.json, androidx SnackbarTokens.ActionLabelTextFont). */}
      <Text style={[
        props.tokens.action.labelText.type(),
        { color: content().action },
      ]}
      >
        {props.label}
      </Text>
    </View>
  )
}

/**
 * The close affordance (hub icon rows / androidx withDismissAction): a
 * 24dp close icon button pressing to the dismiss path, with its own
 * inverse-on-surface state layers + ripple.
 */
export function SnackbarDismissAction(props: {
  onPress: () => void
  colors: () => SnackbarColors
  tokens: ComponentTokenTree<SnackbarTokenContract>
  testID?: string
}) {
  const ripple = createRipple()
  const size = props.tokens.icon.size()
  const hovered = signal(false)
  const focused = signal(false)
  const pressed = signal(false)
  const interaction = (): SnackbarInteraction =>
    pressed()
      ? 'pressed'
      : focused()
        ? 'focus'
        : hovered()
          ? 'hover'
          : 'rest'
  const content = computed(() => snackbarColors(props.tokens, interaction()))
  return (
    <View
      role="button"
      accessibilityLabel="Dismiss"
      hitSlop={hitSlopForTarget(size, size)}
      onPress={props.onPress}
      testID={props.testID}
      onTouchStart={ripple.touchProps.onTouchStart}
      onHoverMove={ripple.touchProps.onHoverMove}
      onHoverIn={() => hovered.set(true)}
      onHoverOut={() => {
        hovered.set(false)
        ripple.touchProps.onHoverOut()
      }}
      onFocus={() => focused.set(true)}
      onBlur={() => focused.set(false)}
      onPressDown={() => {
        pressed.set(true)
        ripple.touchProps.onPressDown()
      }}
      onPressUp={() => {
        pressed.set(false)
        ripple.touchProps.onPressUp()
      }}
      onLayout={ripple.touchProps.onLayout}
      android={{
        ripple: { color: props.colors().iconRipple, foreground: true },
      }}
      style={{
        width: size,
        height: size,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        borderRadius: size / 2,
      }}
      hoverStyle={{ backgroundColor: props.colors().iconHover }}
      focusStyle={{ backgroundColor: props.colors().iconFocus }}
    >
      {IS_ANDROID
        ? null
        : ripple.ink(props.colors().iconLayer)}
      <Icon name="close" size={size} color={content().icon} />
    </View>
  )
}

/**
 * The pill's content: the supporting text (flex-grown) + the optional
 * action + the optional close affordance (androidx order: text, action,
 * dismiss). One `computed` per pill resolves the colors.
 */
export function SnackbarPillBody(props: {
  message: string
  actionLabel?: string
  onActionPress?: () => void
  withDismissAction?: boolean
  onDismissPress?: () => void
  colors: () => SnackbarColors
  tokens: ComponentTokenTree<SnackbarTokenContract>
  /**
   * Reports the laid-out line count so the pill can swap to
   * `withTwoLines.container.height` (androidx measures the same way).
   */
  onLines?: (lines: number) => void
  testID?: string
}) {
  return (
    <>
      {/* Supporting text: md.comp.snackbar.supporting-text.type = body-medium
       * (tokens/snackbar/tokens.json, androidx SnackbarTokens.SupportingTextFont). */}
      <Text
        onTextLayout={e => props.onLines?.(e.lines.length)}
        style={[
          props.tokens.supportingText.type(),
          { color: props.colors().message, flexGrow: 1, flexBasis: 0 },
        ]}
      >
        {props.message}
      </Text>
      {props.actionLabel != null
        ? (
            <SnackbarAction
              label={props.actionLabel}
              onPress={() => props.onActionPress?.()}
              colors={props.colors}
              tokens={props.tokens}
              testID={props.testID
                ? `${props.testID}-action`
                : undefined}
            />
          )
        : null}
      {props.withDismissAction
        ? (
            <SnackbarDismissAction
              onPress={() => props.onDismissPress?.()}
              colors={props.colors}
              tokens={props.tokens}
              testID={props.testID
                ? `${props.testID}-dismiss`
                : undefined}
            />
          )
        : null}
    </>
  )
}

/* ═══════════════════════════ The standalone snackbar ═══════════════════════════ */

export interface SnackbarProps {
  /** Whether the snackbar shows. */
  open: boolean
  /**
   * The message (the hub anatomy's supporting text). REQUIRED for the
   * default anatomy; optional when `children` replaces the body (then it
   * is only the pill's accessibility label).
   */
  message?: string
  /**
   * Custom content replacing the default text/action/dismiss row
   * inside the spec surface (androidx's custom snackbar slot — see the
   * header's CUSTOM CONTENT). The pill keeps its container rows, motion
   * and dismissal paths; the content owns its affordances.
   */
  children?: JSX.Element
  /** Label of the optional action button. */
  actionLabel?: string
  /**
   * Called when the action is pressed (NOT a dismissal — the caller
   * decides; the HOST auto-completes instead).
   */
  onAction?: () => void
  /** Called on auto-dismiss, Escape, or the close affordance. */
  onDismiss?: () => void
  /**
   * Milliseconds before auto-dismiss, or a preset name
   * ("short" | "long" | "indefinite"). DEFAULT: androidx's rule — 4000ms
   * without an action, indefinite with one (see the header's DURATION).
   */
  duration?: number | SnackbarDurationName
  /**
   * The close affordance (hub icon rows; androidx withDismissAction):
   * a trailing 24dp close button whose press reports onDismiss.
   */
  withDismissAction?: boolean
  testID?: string
  /** Extra classes, merged after the component's own. */
  class?: string
  /** Style passthrough. */
  style?: any
}

export function Snackbar(props: SnackbarProps) {
  // The snackbar mounts when opened and STAYS mounted until its pill's
  // exit animation finishes (SnackbarPill reports back via `onExited`).
  const mounted = signal(false)
  effect(() => {
    if (props.open)
      mounted.set(true)
  })

  // Auto-dismiss (header DURATION): one timer per open period, cleared
  // on close/unmount via effect cleanup. Indefinite pills run none.
  effect(() => {
    if (!props.open)
      return
    const ms = snackbarDurationMs(props.duration, props.actionLabel != null)
    if (ms == null)
      return
    const id = setTimeout(() => props.onDismiss?.(), ms)
    cleanup(() => clearTimeout(id))
  })

  // Escape dismisses while open (hub accessibility keyboard table; the
  // drawer's keymap precedent — when:"always" so a focused input cannot
  // swallow it). The same path as the timer → one onDismiss; the binding
  // unbinds on close, so it cannot double-fire with the exit.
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
      <SnackbarPill {...props} onExited={() => mounted.set(false)} />
    </If>
  )
}

/**
 * Props of the mounted snackbar pill: the snackbar's own plus the
 * unmount report. `{...props}` keeps every prop a getter.
 */
type SnackbarPillProps = SnackbarProps & { onExited: () => void }

/**
 * The snackbar pill. Mounted fresh per open (Snackbar's `<If>`
 * re-creates it); the springs start hidden below and the open-effect
 * below enters, so every appearance animates.
 */
function SnackbarPill(props: SnackbarPillProps) {
  const md = useMaterialTheme()
  const pill = createSnackbarMotion({ md })
  /**
   * The Snackbar's own component tokens (md.comp.snackbar.*), bound to the
   * nearest theme — an unregistered snackbar still renders its defaults.
   */
  const tokens = useCompTokens<SnackbarTokenContract>('snackbar', SNACKBAR_TOKENS)
  const colors = computed(() => snackbarColors(tokens))
  // The measured message line count: >1 selects `withTwoLines.container.height`
  // (androidx Snackbar.kt measures the same way; custom `children` keep the
  // single-line frame — the caller owns its content).
  const twoLines = signal(false)

  // Exit bookkeeping (dialog.tsx's): `seq` invalidates stale exits —
  // only the LATEST exit may report the unmount. A re-open mid-exit
  // re-targets the two springs (no replay machinery).
  const seq = { n: 0 }
  effect(() => {
    if (props.open) {
      seq.n++
      pill.enter()
      return
    }
    const s = seq.n
    void (async () => {
      await pill.exit()
      // Only the latest exit unmounts, and only while still closed.
      if (s === seq.n && !props.open)
        props.onExited()
    })()
  })

  return (
    <View
      role="alert"
      accessibilityLabel={props.message}
      testID={props.testID}
      class={props.class}
      style={[
        pill.style,
        {
          position: 'absolute',
          bottom: 16,
          left: 16,
          right: 16,
          zIndex: 50,
          ...snackbarContainerStyle(tokens, colors, twoLines()),
        },
        props.style,
      ]}
    >
      {props.children ?? (
        <SnackbarPillBody
          message={props.message ?? ''}
          actionLabel={props.actionLabel}
          onActionPress={() => props.onAction?.()}
          withDismissAction={props.withDismissAction}
          onDismissPress={() => props.onDismiss?.()}
          colors={colors}
          tokens={tokens}
          onLines={lines => twoLines.set(lines > 1)}
          testID={props.testID}
        />
      )}
    </View>
  )
}
