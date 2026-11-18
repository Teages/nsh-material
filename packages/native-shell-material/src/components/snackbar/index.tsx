/**
 * MD3 snackbar: a brief inverse-surface pill with an optional text action and
 * close affordance, anchored near the bottom edge.
 *
 * References:
 * - .agents/skills/material-design/references/components/snackbar/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/{Snackbar.kt,SnackbarHost.kt}
 * - .agents/skills/material-3/references/androidx-material3/tokens/SnackbarTokens.kt
 *
 * Web keyboard shortcut: while an actionable snackbar is open, Alt+G moves
 * keyboard focus to the most recently shown action (snackbar/accessibility.md).
 * Appearing does not move focus. See ./action-shortcut.
 */

import type { JSX, ViewRef, ViewStyle } from 'nsh'
import type { AnimatedColor, ComponentTokenTree, StaticColor } from '../../foundation/token/component-tokens'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { SnackbarTokenContract } from './tokens'
import {
  Animated,
  announce,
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
import { Icon } from '../../foundation/icon'
import { springTo } from '../../foundation/motion'
import { createRipple } from '../../foundation/ripple'
import { shadowWithColor, stateLayerBackground, withAlpha } from '../../foundation/style'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { cornerRadiusFrom, springConfigFrom } from '../../foundation/token/read'
import { focusLatestSnackbarAction, registerSnackbarActionFocus } from './action-shortcut'
import { SNACKBAR_EDGE_MARGIN, SNACKBAR_MAX_WIDTH, snackbarFillsLane } from './placement'
import { SNACKBAR_TOKENS } from './tokens'

export * from './tokens'

const IS_ANDROID = platform.os === 'android'

/**
 * Horizontal inset of the pill. Vertical inset lives on the supporting
 * text (AndroidX pads the text, not the action), so a 48dp action fits
 * the 48dp single-line row: (48 − body-medium 20) / 2 = 14, and the
 * two-line row is the same inset around two 20dp lines.
 */
const PADDING_H = 16
const PADDING_V = 14
/** The pre-rebuild content gap; neither snapshot publishes a gap row. */
const CONTENT_GAP = 8

/**
 * The snackbar's rise/fall travel (pt) — an engineering displacement (the hub
 * publishes no number), kept over androidx's 0.8→1 scale: a scale needs a
 * transform origin an absolutely-positioned pill can't share across platforms.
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
  opts: { atRest?: boolean, md: BaseTheme },
) {
  const spec = (name: 'fastEffects' | 'fastSpatial') =>
    springConfigFrom(opts.md, name)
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
      // The rise is spatial; under reduced motion it lands at rest at once
      // while the opacity fade still plays (foundation/motion's policy).
      void springTo(pill.translateY, 0, spec('fastSpatial'))
    },
    /**
     * Drop + fade out; resolves when BOTH springs settle (await it
     * before unmounting) or `false` if something stopped them.
     */
    exit(): Promise<boolean> {
      return Promise.all([
        Animated.spring(pill.opacity, {
          toValue: 0,
          ...spec('fastEffects'),
        }).start(),
        springTo(pill.translateY, SLIDE, spec('fastSpatial')),
      ]).then(([{ finished: faded }, { finished: dropped }]) => faded && dropped)
    },
  }
}

/** The androidx SnackbarDuration presets, as prop values. */
export type SnackbarDurationName = 'short' | 'long' | 'indefinite'

const DURATIONS = { short: 4000, long: 10000, indefinite: null }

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
 * laid-out message (androidx Snackbar.kt's `isOneLine` rule). `md` is the
 * reading theme the calling component bound in its body.
 */
function pillFrame(
  md: BaseTheme,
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
    paddingLeft: PADDING_H,
    paddingRight: PADDING_H,
    borderRadius: cornerRadiusFrom(md, tokens.container.shape(), minHeight),
    ...(boxShadow === null
      ? {}
      : { boxShadow }),
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: CONTENT_GAP,
  }
}

/**
 * The full pill container style: the static frame + the reactive
 * background. Call inside JSX with a live colors accessor. Shared with
 * ./snackbar-host's rows (which drop the anchor keys).
 */
export function snackbarContainerStyle(
  md: BaseTheme,
  tokens: ComponentTokenTree<SnackbarTokenContract>,
  colors: () => SnackbarColors,
  twoLines = false,
): ViewStyle {
  return {
    ...pillFrame(md, tokens, twoLines),
    backgroundColor: colors().container,
  }
}

/* ═══════════════ Shared pill content (./snackbar-host reuses it) ═══════════════ */

/**
 * The action is a text button inside the bar. The hub publishes no action
 * box: horizontal padding is ButtonDefaults.TextButtonContentPadding (12dp).
 * The border box is the 48dp touch target — web hit-tests that box, so
 * hitSlop would not grow the state layer the pointer and focus land on.
 * The corner is full (a text button); the hub publishes no action shape.
 */
const ACTION_PADDING_H = 12
const TOUCH_TARGET = 48
/** Focus ring: 3dp secondary, 2dp outside the target (no snackbar focus-indicator row). */
const FOCUS_RING_THICKNESS = 3
const FOCUS_RING_OFFSET = 2
/**
 * Compact supporting text is at most two lines (guidelines Text label).
 * The container then uses `withTwoLines.container.height`.
 */
const SUPPORTING_MAX_LINES = 2

/**
 * The pill's ring: spread it into `focusVisibleStyle` only (the keyboard's
 * cue — a focus the app moves after a press shows the state layer alone).
 */
function focusRing(color: string): ViewStyle {
  return {
    outlineWidth: FOCUS_RING_THICKNESS,
    outlineColor: color,
    outlineOffset: FOCUS_RING_OFFSET,
    outlineStyle: 'solid',
  }
}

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
  nodeRef?: (node: ViewRef) => void
  testID?: string
}) {
  const md = useMaterialTheme()
  const ripple = createRipple()
  /**
   * The live interaction for the hub's per-state action label row. The
   * engine has no press-cancel callback, but `onPressUp` is the end of the
   * press (release/move-away/cancel) and `onMouseLeave`/`onBlur` end the other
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
  const pressedLayer = () => stateLayerBackground(
    props.colors().container,
    props.tokens.action.pressed.stateLayer.color(),
    props.tokens.action.pressed.stateLayer.opacity(),
  )
  return (
    <View
      ref={node => props.nodeRef?.(node)}
      role="button"
      accessibilityLabel={props.label}
      onPress={props.onPress}
      testID={props.testID}
      onTouchStart={ripple.touchProps.onTouchStart}
      onMouseEnter={() => hovered.set(true)}
      onMouseLeave={() => {
        hovered.set(false)
      }}
      onFocus={() => focused.set(true)}
      onBlur={() => focused.set(false)}
      onPressDown={(e) => {
        pressed.set(true)
        ripple.touchProps.onPressDown(e)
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
        minWidth: TOUCH_TARGET,
        minHeight: TOUCH_TARGET,
        paddingLeft: ACTION_PADDING_H,
        paddingRight: ACTION_PADDING_H,
        flexShrink: 0,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        borderRadius: TOUCH_TARGET / 2,
      }}
      hoverStyle={{ backgroundColor: props.colors().actionHover }}
      focusStyle={{ backgroundColor: props.colors().actionFocus }}
      focusVisibleStyle={{
        backgroundColor: props.colors().actionFocus,
        ...focusRing(md.sys.color.secondary()),
      }}
      activeStyle={{
        backgroundColor: pressedLayer(),
      }}
    >
      {/* The pressed ink (non-Android): clipped by this view's own frame
       * (overflow:hidden above); color = the action state-layer color. */}
      {IS_ANDROID
        ? null
        : ripple.ink(props.colors().actionLayer)}
      {/* Action label: md.comp.snackbar.action.labelText.type = label-large. */}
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
 * 24dp close glyph in a 48dp target, pressing the dismiss path, with its
 * own inverse-on-surface state layers + ripple.
 */
export function SnackbarDismissAction(props: {
  onPress: () => void
  colors: () => SnackbarColors
  tokens: ComponentTokenTree<SnackbarTokenContract>
  testID?: string
}) {
  const md = useMaterialTheme()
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
  const pressedLayer = () => stateLayerBackground(
    props.colors().container,
    props.tokens.icon.pressed.stateLayer.color(),
    props.tokens.icon.pressed.stateLayer.opacity(),
  )
  return (
    <View
      role="button"
      accessibilityLabel="Dismiss"
      onPress={props.onPress}
      testID={props.testID}
      onTouchStart={ripple.touchProps.onTouchStart}
      onMouseEnter={() => hovered.set(true)}
      onMouseLeave={() => {
        hovered.set(false)
      }}
      onFocus={() => focused.set(true)}
      onBlur={() => focused.set(false)}
      onPressDown={(e) => {
        pressed.set(true)
        ripple.touchProps.onPressDown(e)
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
        width: TOUCH_TARGET,
        height: TOUCH_TARGET,
        flexShrink: 0,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        borderRadius: TOUCH_TARGET / 2,
      }}
      hoverStyle={{ backgroundColor: props.colors().iconHover }}
      focusStyle={{ backgroundColor: props.colors().iconFocus }}
      focusVisibleStyle={{
        backgroundColor: props.colors().iconFocus,
        ...focusRing(md.sys.color.secondary()),
      }}
      activeStyle={{
        backgroundColor: pressedLayer(),
      }}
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
  /** Put the action (and dismiss) on a trailing third line. */
  actionOnNewLine?: boolean
  actionRef?: (node: ViewRef) => void
  /**
   * Reports the laid-out line count so the pill can swap to
   * `withTwoLines.container.height` (androidx measures the same way).
   */
  onLines?: (lines: number) => void
  /**
   * Compact lane: the message grows so the action sits on the trailing
   * edge of a full-width bar. Wider lanes hug the text instead.
   */
  fillWidth?: boolean
  testID?: string
}) {
  const newLine = props.actionOnNewLine === true && props.actionLabel != null
  const fill = props.fillWidth !== false
  const message = (
    <Text
      onTextLayout={e => props.onLines?.(e.lines.length)}
      style={[
        props.tokens.supportingText.type(),
        {
          color: props.colors().message,
          paddingTop: PADDING_V,
          paddingBottom: PADDING_V,
          flexShrink: 1,
          numberOfLines: SUPPORTING_MAX_LINES,
          // The row layout flexes the message beside the action; a hugging
          // bar keeps the text's own width. The new-line column must let
          // the text keep its natural height.
          ...(newLine
            ? {}
            : fill
              ? { flexGrow: 1, flexBasis: 0 }
              : { flexGrow: 0 }),
        },
      ]}
    >
      {props.message}
    </Text>
  )
  const action = props.actionLabel != null
    ? (
        <SnackbarAction
          label={props.actionLabel}
          onPress={() => props.onActionPress?.()}
          colors={props.colors}
          tokens={props.tokens}
          nodeRef={props.actionRef}
          testID={props.testID
            ? `${props.testID}-action`
            : undefined}
        />
      )
    : null
  const dismiss = props.withDismissAction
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
    : null
  // androidx Snackbar.kt:124/286-333: only when the action exists does the
  // new-line branch become a full-width Column — the message row keeps its
  // line measurement, then an end-aligned action/dismiss row follows. The
  // container height stays unpinned; the family's existing paddings/frame do
  // the spacing.
  if (newLine) {
    return (
      <View
        testID={props.testID
          ? `${props.testID}-action-row`
          : undefined}
        style={{
          flexDirection: 'column',
          flexGrow: 1,
          flexBasis: 0,
          alignSelf: 'stretch',
          rowGap: CONTENT_GAP,
        }}
      >
        {message}
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'flex-end',
            alignItems: 'center',
            columnGap: CONTENT_GAP,
          }}
        >
          {action}
          {dismiss}
        </View>
      </View>
    )
  }
  return (
    <>
      {message}
      {action}
      {dismiss}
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
   * is only the text announced when the pill appears — custom content
   * owns its own labels).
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
  /**
   * Put the action (and optional dismiss) on its own trailing third line —
   * androidx `actionOnNewLine` (default false; no effect without an action).
   */
  actionOnNewLine?: boolean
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

  // Announce the message when the pill appears (hub accessibility.md: it is
  // announced once, politely, and focus does not move). The pill is NOT a
  // labelled alert node: a labelled non-container view is an accessibility
  // LEAF on iOS (nsh-platform-ios native_view.rs:228-235, is_container at
  // 459-468), which would hide the action and close buttons inside it. The
  // platform source uses a polite live region instead (androidx
  // SnackbarHost.kt:364-372); `announce` is that queued announcement on
  // every backend and leaves the controls in the tree.
  effect(() => {
    if (!props.open)
      return
    if (props.message)
      announce(props.message)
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
  // The action's real node for the web shortcut (AndroidX keeps focus where
  // it is; the web page asks for an Alt+G jump to the action). Every open
  // pill binds the shortcut to the shared latest-action registry, so a
  // page with several snackbars focuses the one that appeared last.
  let actionNode: ViewRef | undefined
  effect(() => {
    if (platform.os !== 'web' || !props.open || props.actionLabel == null)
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
  // The measured message line count: >1 selects `withTwoLines.container.height`
  // (androidx Snackbar.kt measures the same way; custom `children` keep the
  // single-line frame — the caller owns its content).
  const twoLines = signal(false)
  // The lane is the parent minus the fixed insets. Compact fills it;
  // wider parents hug the text up to ContainerMaxWidth.
  const laneWidth = signal(0)
  const fill = () => snackbarFillsLane(laneWidth())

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
      onLayout={({ bounds }) => {
        const w = bounds.size.width
        if (w !== laneWidth())
          laneWidth.set(w)
      }}
      class={props.class}
      style={[
        {
          position: 'absolute',
          bottom: SNACKBAR_EDGE_MARGIN,
          left: SNACKBAR_EDGE_MARGIN,
          right: SNACKBAR_EDGE_MARGIN,
          zIndex: 50,
          flexDirection: 'column',
          alignItems: fill()
            ? 'stretch'
            : 'flex-start',
        },
        props.style,
      ]}
    >
      <View
        testID={props.testID}
        style={[
          pill.style,
          snackbarContainerStyle(md, tokens, colors, twoLines()),
          {
            maxWidth: SNACKBAR_MAX_WIDTH,
            flexShrink: 1,
            alignSelf: fill()
              ? 'stretch'
              : 'flex-start',
            width: fill()
              ? '100%'
              : 'fit-content',
          },
        ]}
      >
        {props.children
          ? (
              <View style={{
                flexGrow: 1,
                flexShrink: 1,
                paddingTop: PADDING_V,
                paddingBottom: PADDING_V,
                justifyContent: 'center',
              }}
              >
                {props.children}
              </View>
            )
          : (
              <SnackbarPillBody
                message={props.message ?? ''}
                actionLabel={props.actionLabel}
                onActionPress={() => props.onAction?.()}
                withDismissAction={props.withDismissAction}
                onDismissPress={() => props.onDismiss?.()}
                actionOnNewLine={props.actionOnNewLine}
                actionRef={(node) => {
                  actionNode = node
                }}
                colors={colors}
                tokens={tokens}
                onLines={lines => twoLines.set(lines > 1)}
                fillWidth={fill()}
                testID={props.testID}
              />
            )}
      </View>
    </View>
  )
}
