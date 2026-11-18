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
 * Web: Alt+G focuses the latest actionable pill (accessibility.md; appearing
 * never moves focus). See ./action-shortcut.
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

// Vertical inset lives on the supporting text (AndroidX pads the text, not the
// action), so a 48dp action fits the single-line row: (48 − 20) / 2 = 14.
const PADDING_H = 16
const PADDING_V = 14
/** No gap row is published; this is an engineering value. */
const CONTENT_GAP = 8

/**
 * NOTE: the hub publishes no displacement, so this travel stands in for
 * androidx's 0.8→1 scale (a scale needs a shared transform origin an
 * absolutely-positioned pill does not have).
 */
const SLIDE = 64

/**
 * The snackbar's motion: an alpha spring (fastEffects) and a rise/fall spring
 * (fastSpatial), one spec per channel both ways, so an interrupted close/open
 * continues from the current value and velocity. `atRest`: born on screen (the
 * host's DEPARTING snapshots) and only ever exits.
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
    style: pill.style,
    enter(): void {
      Animated.spring(pill.opacity, {
        toValue: 1,
        ...spec('fastEffects'),
      }).start()
      void springTo(pill.translateY, 0, spec('fastSpatial'))
    },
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

export type SnackbarDurationName = 'short' | 'long' | 'indefinite'

const DURATIONS = { short: 4000, long: 10000, indefinite: null }

/**
 * The auto-dismiss delay in ms (null = no timer). Numbers pass through; presets
 * map through androidx's table; undefined gives its rule — actionless short,
 * actioned indefinite.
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

export interface SnackbarColors {
  /** STATIC: the hover/focus composites blend the state layers into it. */
  container: StaticColor
  message: AnimatedColor
  /** The action label for the live interaction (all rows are inverse-primary today). */
  action: AnimatedColor
  /** Full-alpha state-layer color, the ink base. */
  actionLayer: StaticColor
  /** `actionLayer` at the pressed opacity. */
  actionRipple: string
  /** Pre-blended hover/focus layers over the container. */
  actionHover: string
  actionFocus: string
  icon: StaticColor
  iconLayer: StaticColor
  iconRipple: string
  iconHover: string
  iconFocus: string
}

/** The live interaction whose action/icon content rows paint (all equal rest today). */
export type SnackbarInteraction = 'rest' | 'hover' | 'focus' | 'pressed'

/**
 * The per-state color resolution, read from the caller's bound token tree (call
 * inside JSX or a `computed`). `interaction` selects the content row (default rest).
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

/** The pill frame minus background; `twoLines` selects the two-line height row. */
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

/** The pill container style: static frame + reactive background (call inside JSX). */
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

/**
 * NOTE: the hub publishes no action box. The border box is the 48dp target —
 * web hit-tests it, so hitSlop would not grow the pointer's state layer.
 */
const ACTION_PADDING_H = 12
const TOUCH_TARGET = 48
/** 3dp secondary, 2dp outside (no snackbar focus-indicator row exists). */
const FOCUS_RING_THICKNESS = 3
const FOCUS_RING_OFFSET = 2
/** Guidelines: at most two lines, which selects the two-line height row. */
const SUPPORTING_MAX_LINES = 2

/** For `focusVisibleStyle` only: the keyboard's cue. */
function focusRing(color: string): ViewStyle {
  return {
    outlineWidth: FOCUS_RING_THICKNESS,
    outlineColor: color,
    outlineOffset: FOCUS_RING_OFFSET,
    outlineStyle: 'solid',
  }
}

/** The action text button: ripple + own-frame state layers. */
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
  // NOTE: the engine has no press-cancel callback, but `onPressUp` ends the
  // press (release/move-away/cancel) and leave/blur end the other two states.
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
      {/* The pressed ink (non-Android), clipped by this view's frame. */}
      {IS_ANDROID
        ? null
        : ripple.ink(props.colors().actionLayer)}
      {/* label-large. */}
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

/** The close affordance: a 24dp glyph in a 48dp target with its own state layers. */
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

/** The pill content: message, then optional action and dismiss (androidx order). */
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
  /** The laid-out line count, so the pill can swap to the two-line height row. */
  onLines?: (lines: number) => void
  /** Compact lane: the message grows to a full-width bar; wider lanes hug the text. */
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
          // A hugging bar keeps the text's width; the new-line column keeps its height.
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
  // androidx Snackbar.kt:124/286-333: with an action the new-line branch becomes
  // a full-width Column — message, then an end-aligned action/dismiss row.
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

/* The standalone snackbar */

export interface SnackbarProps {
  open: boolean
  /**
   * The supporting text; with `children` it is only the text announced (custom
   * content owns its own labels).
   */
  message?: string
  /** Custom content replacing the default row; the pill keeps its container and motion. */
  children?: JSX.Element
  actionLabel?: string
  /** Called when the action is pressed (NOT a dismissal — the caller decides). */
  onAction?: () => void
  /** Auto-dismiss, Escape, or the close affordance. */
  onDismiss?: () => void
  /** Ms, or a preset. Default: androidx — 4000ms without an action, indefinite with one. */
  duration?: number | SnackbarDurationName
  /** A trailing 24dp close button whose press reports onDismiss. */
  withDismissAction?: boolean
  /** androidx `actionOnNewLine` (default false; no effect without an action). */
  actionOnNewLine?: boolean
  testID?: string
  class?: string
  style?: any
}

export function Snackbar(props: SnackbarProps) {
  // Stays mounted until the pill's exit finishes (reported via `onExited`).
  const mounted = signal(false)
  effect(() => {
    if (props.open)
      mounted.set(true)
  })

  // NOTE: the pill is NOT a labelled alert node — a labelled non-container view
  // is an accessibility LEAF on iOS (nsh-platform-ios native_view.rs:228-235)
  // and would hide the controls; `announce` is the polite live-region
  // announcement instead (androidx SnackbarHost.kt:364-372).
  effect(() => {
    if (!props.open)
      return
    if (props.message)
      announce(props.message)
  })

  // One timer per open period; indefinite pills run none.
  effect(() => {
    if (!props.open)
      return
    const ms = snackbarDurationMs(props.duration, props.actionLabel != null)
    if (ms == null)
      return
    const id = setTimeout(() => props.onDismiss?.(), ms)
    cleanup(() => clearTimeout(id))
  })

  // NOTE: `when: "always"` so a focused input cannot swallow Escape.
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

/** The snackbar's props plus the unmount report. */
type SnackbarPillProps = SnackbarProps & { onExited: () => void }

/** The pill; mounted fresh per open, so every appearance animates. */
function SnackbarPill(props: SnackbarPillProps) {
  const md = useMaterialTheme()
  const pill = createSnackbarMotion({ md })
  const tokens = useCompTokens<SnackbarTokenContract>('snackbar', SNACKBAR_TOKENS)
  const colors = computed(() => snackbarColors(tokens))
  // Every open pill records itself, so the Alt+G jump targets the latest one.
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
  // >1 selects the two-line height row; custom `children` keep the single-line frame.
  const twoLines = signal(false)
  // Compact lanes fill; wider parents hug the text up to ContainerMaxWidth.
  const laneWidth = signal(0)
  const fill = () => snackbarFillsLane(laneWidth())

  // Only the LATEST exit may unmount; a re-open mid-exit re-targets the springs.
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
