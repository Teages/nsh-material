/**
 * MD3 tri-state Checkbox: an 18dp box in the 40dp state-layer circle, or the
 * 48dp labelled row; boolean and `"mixed"` states, an error set, and the
 * androidx Expressive rounded-strokes check.
 *
 * References:
 * - .agents/skills/material-design/references/components/checkbox/{specs,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/{Checkbox.kt,ListItem.kt,
 *   InteractiveComponentSize.kt,tokens/CheckboxTokens.kt}
 */

import type { CanvasRenderingContext2D, GestureResponderEvent, PressEvent, ViewStyle } from 'nsh'
import type { SpringPreset } from '../../foundation/motion'

import type { AnimatedColor, ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { CheckboxTokenContract } from './tokens'
import {
  Canvas,
  computed,
  createAnimatedValue,
  createMotion,
  effect,
  platform,
  reduceMotion,
  signal,
  Text,
  View,
} from 'nsh'
import { Icon } from '../../foundation/icon'
import { exitOverlayFrom, springPresetFrom, springTo, timingTo } from '../../foundation/motion'
import { createRipple } from '../../foundation/ripple'
import { hitSlopForTarget, springTransition, withAlpha } from '../../foundation/style'
import { SYS_A11Y } from '../../foundation/theme/tokens/sys'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { bezierFrom, durationFrom, easingFrom, springFrom, typeStyleFrom } from '../../foundation/token/read'
import { CHECKBOX_TOKENS } from './tokens'

export * from './tokens'

export interface CheckboxProps {
  /** Whether the box is checked; `"mixed"` renders the indeterminate dash. */
  checked?: boolean | 'mixed'
  /**
   * Called with the next state when pressed: `!checked` for boolean states,
   * `true` when mixed (pressing a mixed box selects all).
   */
  onChange?: (next: boolean) => void
  /** Takes no presses; `error` is ignored while disabled (no disabled+error rows). */
  disabled?: boolean
  /**
   * The hub's error set. A `"mixed"` box resolves through the checked rows, so
   * `error` gives it `error.selected` (no error+mixed group is published).
   */
  error?: boolean
  /**
   * The androidx Expressive rounded-strokes check: `drawCheck` at 2dp with ROUND
   * cap/join on a component-owned Canvas (the mixed dash included). The outline
   * keeps its token border — androidx ignores StrokeJoin on a closed round rect.
   */
  roundedStrokes?: boolean
  /**
   * The visible label: given, the box becomes the 48dp ROW, label included in
   * the press target and in the one accessibility element. Config-level: the
   * layout follows the first mount.
   */
  label?: string
  /** What screen readers read; defaults to `label`, then "Checkbox" (the box draws no text). */
  accessibilityLabel?: string
  /**
   * `accessibilityHint` on the control: what activating it does, or why an
   * `error` box is invalid; omitted there it announces "Invalid".
   */
  accessibilityHint?: string
  /** On the press host (40dp circle, web 48dp border box, or the row when `label` is set). */
  testID?: string
  /** Extra classes for the press host, merged after the component's own. */
  class?: string
  /** Style passthrough for the press host. */
  style?: any
}

/** The interaction a color row resolves for (hover/focus/pressed swap the outline). */
export type CheckboxInteraction = 'rest' | 'hover' | 'focus' | 'pressed'

export interface CheckboxColorState {
  checked?: boolean | 'mixed'
  disabled?: boolean
  error?: boolean
  /** The interaction rows to resolve (ignored while disabled). Defaults to "rest". */
  interaction?: CheckboxInteraction
}

export interface CheckboxColors {
  /** The 18dp box fill (null = transparent — no unselected container token). */
  box: AnimatedColor | null
  /** The box outline color (null = no outline — selected width is 0). */
  outline: AnimatedColor | null
  outlineWidth: number
  /** The check/dash color (a static Canvas color and JS `strokeStyle`). */
  mark: string
  /** The current interaction row's state-layer color, `withAlpha`d on the host. */
  stateLayer: string
  stateLayerOpacity: number
  /** The pressed/ripple row (the hub's swapped pressed rows). */
  pressedLayer: string
  pressedLayerOpacity: number
}

/** The indeterminate dash: a centered 9×2dp bar (androidx `drawCheck` gravitation). */
const MIXED = { dashWidth: 9, dashHeight: 2 }
/** The labelled row's height (the hub's 48dp target) and the gap after the circle. */
const ROW_HEIGHT = 48
const LABEL_GAP = 8

/** The androidx `CheckboxDefaults.StrokeWidth` (2dp) along `drawCheck`'s fractions. */
export const CHECKBOX_ROUNDED_STROKES = {
  strokeWidth: 2,
  cap: 'round',
  join: 'round',
  path: {
    leftX: 0.25,
    leftY: 0.5,
    crossX: 0.4,
    crossY: 0.65,
    rightX: 0.75,
    rightY: 0.3,
  },
} as const

/**
 * The androidx `drawCheck` polyline for a box size with the indeterminate
 * gravitation applied on Y (0 = check, 1 = dash). Exported pure for the headless
 * probes: the Canvas marks render no text.
 */
export function checkmarkPath(size: number, gravitation: number): Array<{ x: number, y: number }> {
  const p = CHECKBOX_ROUNDED_STROKES.path
  const gravitate = (value: number): number => value + (0.5 - value) * gravitation
  return [
    { x: size * p.leftX, y: size * gravitate(p.leftY) },
    { x: size * gravitate(p.crossX), y: size * gravitate(p.crossY) },
    { x: size * p.rightX, y: size * gravitate(p.rightY) },
  ]
}

/** Android's pressed feedback is the native ripple; other platforms render the ink. */
const IS_ANDROID = platform.os === 'android'
const IS_WEB = platform.os === 'web'

/** specs.md Focused › Focus indicator; the pinned `md.sys.state` rows are null. */
const FOCUS_RING_THICKNESS = 3
const FOCUS_RING_OFFSET = 2

/**
 * NOTE: web hit-tests the border box, so the press host grows to the 48dp target
 * with equal negative margins (native keeps `hitSlop`). Undefined off web or when
 * the circle is already the target.
 */
function checkboxWebTouchFrame(visual: number): {
  width: number
  height: number
  marginTop: number
  marginRight: number
  marginBottom: number
  marginLeft: number
} | undefined {
  if (!IS_WEB || visual >= SYS_A11Y.minTouchTarget)
    return undefined
  const inset = (visual - SYS_A11Y.minTouchTarget) / 2
  return {
    width: SYS_A11Y.minTouchTarget,
    height: SYS_A11Y.minTouchTarget,
    marginTop: inset,
    marginRight: inset,
    marginBottom: inset,
    marginLeft: inset,
  }
}

/**
 * The `focus.indicator.*` ring as an outline outside the 40dp state layer; the
 * 3dp / 2dp fallbacks apply while the sys rows are null.
 */
function checkboxFocusIndicator(
  tokens: ComponentTokenTree<CheckboxTokenContract>,
): ViewStyle {
  const thickness = tokens.focus.indicator.thickness() ?? FOCUS_RING_THICKNESS
  const offset = tokens.focus.indicator.outline.offset() ?? FOCUS_RING_OFFSET
  if (thickness <= 0)
    return { outlineStyle: 'none', outlineWidth: 0 }
  return {
    outlineWidth: thickness,
    outlineColor: tokens.focus.indicator.color(),
    outlineOffset: offset,
    outlineStyle: 'solid',
  }
}

/**
 * The colors of a Checkbox for a selection/error/disabled/interaction state,
 * read from `md.comp.checkbox.*` (null = transparent / no border). Exported for
 * the headless probes, which can only read text spans; the CDP probe is the
 * visual cross-check.
 */
export function checkboxColors(
  state: CheckboxColorState,
  tokens: ComponentTokenTree<CheckboxTokenContract>,
): CheckboxColors {
  // Mixed resolves through the SELECTED rows (androidx shares the enabled checked
  // rows for Indeterminate; the hub publishes no mixed group).
  const checked = state.checked === true || state.checked === 'mixed'
  const interaction: CheckboxInteraction = state.interaction ?? 'rest'
  if (state.disabled) {
    // Disabled wins over error: no disabled+error rows exist in either source.
    const row = checked ? tokens.selected.disabled : tokens.unselected.disabled
    const boxColor = row.container.color()
    const enabled = checked ? tokens.selected : tokens.unselected
    return {
      box: boxColor === null
        ? null
        : withAlpha(boxColor, row.container.opacity()),
      outline: row.outline.color(),
      outlineWidth: row.outline.width(),
      mark: row.icon.color(),
      // Unused while disabled (the engine skips hover/focus/active).
      stateLayer: enabled.hover.stateLayer.color(),
      stateLayerOpacity: enabled.hover.stateLayer.opacity(),
      pressedLayer: enabled.pressed.stateLayer.color(),
      pressedLayerOpacity: enabled.pressed.stateLayer.opacity(),
    }
  }
  // Error wins over the plain selection set (`checked` already folds `"mixed"` in).
  if (state.error) {
    const set = checked ? tokens.error.selected : tokens.error.unselected
    const row = interaction === 'rest'
      ? set
      : set[interaction]
    const layerRow = tokens.error[interaction === 'rest'
      ? 'hover'
      : interaction].stateLayer
    return {
      box: row.container.color(),
      outline: row.outline.color(),
      outlineWidth: row.outline.width(),
      mark: row.icon.color(),
      stateLayer: layerRow.color(),
      stateLayerOpacity: layerRow.opacity(),
      pressedLayer: tokens.error.pressed.stateLayer.color(),
      pressedLayerOpacity: tokens.error.pressed.stateLayer.opacity(),
    }
  }
  const set = checked ? tokens.selected : tokens.unselected
  const row = interaction === 'rest'
    ? set
    : set[interaction]
  const layerRow = set[interaction === 'rest'
    ? 'hover'
    : interaction].stateLayer
  return {
    box: row.container.color(),
    outline: row.outline.color(),
    outlineWidth: row.outline.width(),
    mark: row.icon.color(),
    stateLayer: layerRow.color(),
    stateLayerOpacity: layerRow.opacity(),
    pressedLayer: set.pressed.stateLayer.color(),
    pressedLayerOpacity: set.pressed.stateLayer.opacity(),
  }
}

/** The motion specs in the reading theme scope: entrance (fastEffects), pop (fastSpatial). */
export function checkboxMotion(md: BaseTheme): { check: SpringPreset, pop: SpringPreset } {
  return {
    check: springPresetFrom(md, 'fastEffects'),
    pop: springPresetFrom(md, 'fastSpatial'),
  }
}

/** The MD3 tri-state checkbox (see the header). */
export function Checkbox(props: CheckboxProps) {
  const ripple = createRipple()
  const pop = createMotion()
  /** The Checkbox's own tokens; the defaults live in the definition (unregistered works). */
  const tokens = useCompTokens<CheckboxTokenContract>('checkbox', CHECKBOX_TOKENS)
  const label = props.label
  const md = useMaterialTheme()

  // Signals for the box's outline rows: a child view cannot carry the host's state
  // styles (the host's state LAYERS stay on StateStyleProps).
  const hovered = signal(false)
  const focused = signal(false)
  const pressed = signal(false)

  // The mark is resident (radio.tsx dot precedent), started from the mount state
  // so mounting checked plays no entrance.
  const markShown = () =>
    props.roundedStrokes
      ? props.checked === true || props.checked === 'mixed'
      : props.checked === true
  const checkScale = createAnimatedValue(markShown()
    ? 1
    : 0)
  const checkOpacity = createAnimatedValue(markShown()
    ? 1
    : 0)
  effect(() => {
    if (markShown()) {
      const motion = checkboxMotion(md)
      void springTo(checkScale, 1, motion.check)
      checkOpacity.spring(1, motion.check)
    }
    else {
      void timingTo(checkScale, 0, exitOverlayFrom(md))
      checkOpacity.timing(0, exitOverlayFrom(md))
    }
  })

  const toggle = () => {
    if (props.disabled)
      return
    // Expressive pop: quick squash to 85%, then a springy return (no hub or
    // androidx token defines it). Both halves are spatial.
    if (reduceMotion()) {
      pop.scale.set(1)
    }
    else {
      void pop.scale
        .keyframes([1, 0.85], {
          duration: durationFrom(md, 'short2'),
          easing: easingFrom(md, 'standard'),
        })
        .then((finished) => {
          if (finished)
            void springTo(pop.scale, 1, checkboxMotion(md).pop)
        })
    }
    // Tri-state rule: mixed → select all; boolean → flip.
    props.onChange?.(props.checked === 'mixed'
      ? true
      : !(props.checked ?? false))
  }

  // Every color the renderer touches, in one reactive read (props and signals).
  const colors = computed(() =>
    checkboxColors(
      {
        checked: props.checked,
        disabled: props.disabled,
        error: props.error,
        interaction: pressed()
          ? 'pressed'
          : focused()
            ? 'focus'
            : hovered()
              ? 'hover'
              : 'rest',
      },
      tokens,
    ),
  )

  /** The 18dp box and its resident check/dash layers, shared by both layouts. */
  const boxFrame = () => (
    <View
      style={[
        {
          width: tokens.container.size(),
          height: tokens.container.size(),
          borderRadius: tokens.container.shape(),
          borderWidth: colors().outline
            ? colors().outlineWidth
            : 0,
          borderColor: colors().outline ?? undefined,
          backgroundColor: colors().box ?? undefined,
          alignItems: 'center',
          justifyContent: 'center',
          // NOTE: androidx transitions FastEffects out / DefaultEffects in; a CSS
          // transition cannot branch per direction, so both ways are FastEffects.
          transitionProperty: 'backgroundColor, borderColor',
          ...springTransition(springFrom(md, 'fastEffects'), bezierFrom(md, 'standard')),
        },
        pop.style,
      ]}
    >
      {/* Resident, absolute so it takes no layout space and the dash stays centered. */}
      <View
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: checkOpacity,
          transform: [
            { scale: checkScale },
          ],
        }}
      >
        {/* NOTE: the default mark is ./icon's procedural 1.5dp round check, not
          androidx's 2dp square-cap stroke — icon.tsx is another family's. The
          rounded-strokes branch owns its stroke. Distinct mark testIDs let the
          headless tests pin which branch is mounted. */}
        {props.roundedStrokes
          ? (
              <Canvas
                testID={props.testID
                  ? `${props.testID}-mark-canvas`
                  : undefined}
                style={{
                  width: tokens.icon.size(),
                  height: tokens.icon.size(),
                }}
                draw={(cx: CanvasRenderingContext2D) => {
                  const points = checkmarkPath(tokens.icon.size(), props.checked === 'mixed'
                    ? 1
                    : 0)
                  cx.strokeStyle = colors().mark
                  cx.lineWidth = CHECKBOX_ROUNDED_STROKES.strokeWidth
                  cx.lineCap = CHECKBOX_ROUNDED_STROKES.cap
                  cx.lineJoin = CHECKBOX_ROUNDED_STROKES.join
                  cx.beginPath()
                  cx.moveTo(points[0].x, points[0].y)
                  cx.lineTo(points[1].x, points[1].y)
                  cx.lineTo(points[2].x, points[2].y)
                  cx.stroke()
                }}
              />
            )
          : (
              <Icon
                name="check"
                size={tokens.icon.size()}
                color={colors().mark}
                testID={props.testID
                  ? `${props.testID}-mark-icon`
                  : undefined}
              />
            )}
      </View>
      <If when={props.checked === 'mixed' && !props.roundedStrokes}>
        {/* The indeterminate bar; under rounded strokes the Canvas draws it round-ended. */}
        <View
          style={{
            width: MIXED.dashWidth,
            height: MIXED.dashHeight,
            backgroundColor: colors().mark,
          }}
        />
      </If>
    </View>
  )

  /** An explicit `accessibilityLabel` wins, else the visible label, else "Checkbox". */
  const controlName = () => props.accessibilityLabel ?? props.label ?? 'Checkbox'
  /** Error is ignored while disabled (no disabled+error rows), so the flag follows. */
  const invalid = () => props.error === true && props.disabled !== true
  const controlState = () => ({
    checked: props.checked ?? false,
    disabled: props.disabled,
    invalid: invalid(),
  })
  const controlHint = () => props.accessibilityHint ?? (invalid()
    ? 'Invalid'
    : undefined)

  /** The 40dp corner-full circle: the press host, or the glyph's frame in the row. */
  const circleStyle = () => ({
    width: tokens.stateLayer.size(),
    height: tokens.stateLayer.size(),
    borderRadius: tokens.stateLayer.shape(),
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  })

  /** The non-Android ink, clipped to the 40dp circle the ripple measured. */
  const ink = (color: string) => IS_ANDROID
    ? null
    : (
        <View
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            borderRadius: tokens.stateLayer.shape(),
            overflow: 'hidden',
            pointerEvents: 'none',
          }}
        >
          {ripple.ink(color)}
        </View>
      )

  /** The row's circle feedback: the ROW owns hover/focus, so the box paints from signals. */
  const rowLayer = () => hovered() || focused() || pressed()
    ? withAlpha(colors().stateLayer, colors().stateLayerOpacity)
    : undefined

  const trackHoverFocus = {
    onMouseEnter: () => {
      if (!props.disabled)
        hovered.set(true)
    },
    onMouseLeave: () => {
      hovered.set(false)
    },
    onFocus: () => {
      if (!props.disabled)
        focused.set(true)
    },
    onBlur: () => {
      focused.set(false)
    },
  }

  // ── The Material checkbox ROW (`label` given) ────────────────────────
  // The hub makes the label part of the target, so the row is ONE control.
  if (label) {
    return (
      <View
        role="checkbox"
        // The label inside is part of the control, not a second stop.
        accessible
        disabled={props.disabled}
        accessibilityState={controlState()}
        accessibilityLabel={controlName()}
        accessibilityHint={controlHint()}
        testID={props.testID}
        onPress={props.disabled ? undefined : toggle}
        {...trackHoverFocus}
        onPressDown={() => {
          if (!props.disabled)
            pressed.set(true)
        }}
        onPressUp={() => {
          pressed.set(false)
        }}
        class={props.class}
        style={[
          {
            minHeight: ROW_HEIGHT,
            flexDirection: 'row',
            alignItems: 'center',
            // The circle supplies the leading inset; the ring sits on it.
            columnGap: LABEL_GAP,
            outlineStyle: 'none',
          },
          props.style,
        ]}
      >
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={[
            circleStyle(),
            {
              backgroundColor: rowLayer(),
              // A projected frame, not a stop: it cannot carry
              // `focusVisibleStyle`, so the control's `focused` gate stands in.
              ...(focused() && !props.disabled
                ? checkboxFocusIndicator(tokens)
                : { outlineStyle: 'none' as const }),
            },
          ]}
        >
          {boxFrame()}
        </View>
        <Text style={[
          typeStyleFrom(md, 'bodyLarge'),
          // The hub fixes the adjacent label at on-surface in every state.
          {
            color: md.sys.color.onSurface(),
          },
        ]}
        >
          {/* Through `props`, so a label change stays a live binding. */}
          {props.label ?? ''}
        </Text>
      </View>
    )
  }

  const webFrame = checkboxWebTouchFrame(tokens.stateLayer.size())
  const layerColor = withAlpha(colors().stateLayer, colors().stateLayerOpacity)
  const onTouchStart = (e: GestureResponderEvent) => {
    if (props.disabled)
      return
    const visual = tokens.stateLayer.size()
    const frame = checkboxWebTouchFrame(visual)
    if (!frame) {
      ripple.touchProps.onTouchStart(e)
      return
    }
    const dx = (frame.width - visual) / 2
    const dy = (frame.height - visual) / 2
    ripple.touchProps.onTouchStart({
      ...e,
      locationX: e.locationX - dx,
      locationY: e.locationY - dy,
    })
  }
  const onPressDown = (e: PressEvent) => {
    if (props.disabled)
      return
    pressed.set(true)
    const visual = tokens.stateLayer.size()
    const frame = checkboxWebTouchFrame(visual)
    if (!frame) {
      ripple.touchProps.onPressDown(e)
      return
    }
    const dx = (frame.width - visual) / 2
    const dy = (frame.height - visual) / 2
    ripple.touchProps.onPressDown({
      ...e,
      position: e.position
        ? { x: e.position.x - dx, y: e.position.y - dy }
        : e.position,
    })
  }
  const onPressUp = () => {
    pressed.set(false)
    ripple.touchProps.onPressUp()
  }

  return (
    <View
      role="checkbox"
      disabled={props.disabled}
      accessibilityState={controlState()}
      accessibilityLabel={controlName()}
      accessibilityHint={controlHint()}
      hitSlop={webFrame
        ? undefined
        : hitSlopForTarget(tokens.stateLayer.size(), tokens.stateLayer.size())}
      testID={props.testID}
      onPress={props.disabled ? undefined : toggle}
      onTouchStart={onTouchStart}
      {...trackHoverFocus}
      onPressDown={onPressDown}
      onPressUp={onPressUp}
      onLayout={webFrame
        ? undefined
        : ripple.touchProps.onLayout}
      android={{
        ripple: {
          color: withAlpha(colors().pressedLayer, colors().pressedLayerOpacity),
          foreground: true,
        },
      }}
      class={props.class}
      style={[
        webFrame
          ? {
              width: webFrame.width,
              height: webFrame.height,
              marginTop: webFrame.marginTop,
              marginRight: webFrame.marginRight,
              marginBottom: webFrame.marginBottom,
              marginLeft: webFrame.marginLeft,
              alignItems: 'center' as const,
              justifyContent: 'center' as const,
              // The ring belongs on the 40dp circle, not this hit box.
              outlineStyle: 'none' as const,
            }
          : {
              ...circleStyle(),
              // Clips the native ripple; the ring is an outline outside this border.
              overflow: 'hidden' as const,
            },
        props.style,
      ]}
      hoverStyle={webFrame
        ? undefined
        : { backgroundColor: layerColor }}
      focusStyle={webFrame
        ? undefined
        : { backgroundColor: layerColor }}
      // Under the web frame the root is only the hit box; the circle inside carries it.
      focusVisibleStyle={webFrame
        ? undefined
        : checkboxFocusIndicator(tokens)}
    >
      {webFrame
        ? (
            <View
              onLayout={ripple.touchProps.onLayout}
              style={{
                width: tokens.stateLayer.size(),
                height: tokens.stateLayer.size(),
                borderRadius: tokens.stateLayer.shape(),
                alignItems: 'center',
                justifyContent: 'center',
                pointerEvents: 'none',
                backgroundColor: focused() || hovered()
                  ? layerColor
                  : undefined,
                // A projected frame, not a stop: the `focused` gate stands in.
                ...(focused() && !props.disabled
                  ? checkboxFocusIndicator(tokens)
                  : { outlineStyle: 'none' as const }),
              }}
            >
              {ink(colors().pressedLayer)}
              {boxFrame()}
            </View>
          )
        : (
            <>
              {ink(colors().pressedLayer)}
              {boxFrame()}
            </>
          )}
    </View>
  )
}
