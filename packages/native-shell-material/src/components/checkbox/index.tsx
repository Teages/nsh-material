/**
 * MD3 tri-state checkbox: an 18dp box at a 2dp corner inside the 40dp
 * corner-full state-layer circle. Native lifts the press host to the 48dp
 * target with hitSlop; web grows the border box to 48dp (hit-testing ignores
 * hitSlop) and keeps the 40dp circle, with its 3dp secondary focus ring,
 * inside. Boolean and `"mixed"` states, an optional error set, and the
 * androidx Expressive `roundedStrokes` check. Given `label`, the same box
 * renders as the Material checkbox row: the 48dp row — label included — is
 * the one control, the box inside it presenting only (the hub's "select
 * either the text label or the checkbox").
 *
 * References:
 * - .agents/skills/material-design/references/components/checkbox/{specs,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/Checkbox.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/CheckboxTokens.kt
 * - .agents/skills/material-3/references/androidx-material3/InteractiveComponentSize.kt
 * - .agents/skills/material-3/references/androidx-material3/ListItem.kt
 *
 * The default mark renders through ./icon's procedural check (1.5dp round at
 * 18) instead of androidx's 2dp square-cap stroke — icon.tsx is not owned by
 * this component; the `roundedStrokes` branch owns its stroke.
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
  /**
   * Whether the box is checked; `"mixed"` renders the indeterminate dash
   * (resolves through the selected color rows — androidx evidence).
   */
  checked?: boolean | 'mixed'
  /**
   * Called with the next state when pressed: `!checked` for boolean
   * states, `true` when mixed (pressing a mixed box selects all).
   */
  onChange?: (next: boolean) => void
  /**
   * Takes no presses and shows the disabled colors (on-surface @38% rows;
   * error is ignored while disabled — no disabled+error rows exist).
   */
  disabled?: boolean
  /**
   * The hub error set: an error-colored outline (unchecked), container and
   * mark (checked) and error state layers. A `"mixed"` box renders through
   * the checked rows (androidx Indeterminate), so with `error` it takes the
   * error.selected rows too — the hub publishes no separate error+mixed
   * group (overview.md:41's "error states for unselected, selected, and
   * indeterminate" is this rule, not a missing set).
   */
  error?: boolean
  /**
   * The androidx Expressive rounded-strokes check (CheckboxRoundedStrokes
   * sample): draws the `drawCheck` path at md 2dp with ROUND cap/join on a
   * component-owned Canvas instead of the shared icon check. The mixed dash
   * follows the stroke (the gravitated path — round ends); the default dash
   * stays the square 9×2dp bar. The outline keeps its token border (androidx
   * ignores StrokeJoin on a closed round-rect outline).
   */
  roundedStrokes?: boolean
  /**
   * The visible label. Given, the checkbox becomes the Material checkbox
   * ROW: a 48dp-high press host — label included, so tapping the text
   * toggles — that is the ONE accessibility element (role, state and name on
   * the row, the 18dp box hidden from assistive tech). Omit it for the bare
   * box the caller composes into its own row (the hub's "select either the
   * text label or the checkbox" is then the caller's). Config-level: the
   * layout follows the first mount, not a runtime swap.
   */
  label?: string
  /**
   * What screen readers read for the control. Defaults to `label`, then
   * "Checkbox": the box draws no text, so with neither the control would be
   * unnamed in the accessibility tree — pass the visible row's label
   * ("Sync", …) when composing a row yourself.
   */
  accessibilityLabel?: string
  /**
   * `accessibilityHint` on the control: what activating it does, or why an
   * `error` box is invalid. `error` already sets `accessibilityState.invalid`
   * (aria-invalid); when that flag is set and this hint is omitted, the
   * control announces "Invalid".
   */
  accessibilityHint?: string
  /** On the press host (40dp circle, web 48dp border box, or the row when `label` is set). */
  testID?: string
  /** Extra classes for the press host, merged after the component's own. */
  class?: string
  /** Style passthrough for the press host. */
  style?: any
}

/**
 * The interaction a color row resolves for (the hub has per-state outline
 * rows; hover/focus/pressed swap the unselected outline to on-surface).
 */
export type CheckboxInteraction = 'rest' | 'hover' | 'focus' | 'pressed'

export interface CheckboxColorState {
  checked?: boolean | 'mixed'
  disabled?: boolean
  error?: boolean
  /**
   * The interaction rows to resolve (ignored while disabled — the engine
   * skips hover/focus/active there). Defaults to "rest".
   */
  interaction?: CheckboxInteraction
}

export interface CheckboxColors {
  /**
   * The 18dp box fill (null = transparent — no unselected container
   * token). Consumed only by the box View's `backgroundColor`, so a theme
   * may override it with an `AnimatedNode`.
   */
  box: AnimatedColor | null
  /**
   * The box outline color (null = no outline — selected width is 0).
   * Consumed only by the box View's `borderColor` (`AnimatedColor`).
   */
  outline: AnimatedColor | null
  outlineWidth: number
  /**
   * The check/dash color — paints through the Icon's static Canvas color
   * and the rounded-stroke Canvas's JS `strokeStyle`.
   */
  mark: string
  /**
   * The current interaction row's state-layer color/opacity (the
   * `withAlpha` hover/focus host layers).
   */
  stateLayer: string
  stateLayerOpacity: number
  /**
   * The pressed/ripple row — color + opacity for the `withAlpha` Android
   * ripple and the non-Android ink input (the hub's swapped pressed rows).
   */
  pressedLayer: string
  pressedLayerOpacity: number
}

/**
 * The indeterminate dash: a centered 9dp bar (androidx `drawCheck` gravitates
 * the check path from 25% to 75% of the box) at the 2dp stroke, square-ended.
 */
const MIXED = { dashWidth: 9, dashHeight: 2 }
/**
 * The labelled row's height (the hub's 48dp target, so the row itself is the
 * target) and the gap between the 40dp state-layer circle and the label.
 */
const ROW_HEIGHT = 48
const LABEL_GAP = 8

/**
 * The androidx Expressive rounded-strokes check: `CheckboxDefaults.StrokeWidth`
 * (2dp) stroked with ROUND cap/join along `drawCheck`'s styling-fix fractions
 * (the numbers the indeterminate gravitation lerps from).
 */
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
 * The androidx drawCheck polyline for a box size, with the indeterminate
 * center gravitation applied (0 = the check; 1 = the dash: the cross point
 * lerps to the exact center and both end Ys to the vertical center while
 * the end Xs stay pinned — "gravitate only Y for end to achieve center
 * line"). Exported pure because the Canvas marks render no text (the
 * evidence boundary) — the headless tests pin these points field-wise.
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

/**
 * Android gets its pressed feedback from the native ripple (see the
 * header); other platforms render the ink.
 */
const IS_ANDROID = platform.os === 'android'
/** Web hit-tests the border box, so `hitSlop` never grows `elementFromPoint`. */
const IS_WEB = platform.os === 'web'

/**
 * specs.md Focused › Focus indicator. The pinned
 * `md.sys.state.focusIndicator` rows are null, so these are the fallback
 * when a theme has not assigned the token.
 */
const FOCUS_RING_THICKNESS = 3
const FOCUS_RING_OFFSET = 2

/**
 * Web's hit test is the border box, and the 40dp state layer is under the
 * 48dp target. The press host grows to that target; equal negative margins
 * keep the margin box on the visual circle. Native keeps `hitSlop`.
 * Undefined when the circle already meets the target, or off web.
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
 * The hub's `focus.indicator.*` ring as an nsh outline — a line outside the
 * 40dp state layer, never a `borderWidth` on the 18dp box. Thickness and
 * offset fall back to the specs.md 3dp / 2dp rows while the pinned sys
 * values are null; a theme that assigns the tokens wins.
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
 * The colors of a Checkbox for a selection/error/disabled/interaction
 * state, read from the component token tree (md.comp.checkbox.*) — null =
 * transparent / no border.
 *
 * This is the SAME resolver the component runs and the same paths a theme's
 * `useTheme().comp.checkbox.*` reads, so a caller cannot observe a different
 * value than the one painted. `tokens` is REQUIRED (a context read belongs
 * in a component body, not a parameter default); the component passes the
 * tree it bound in its body. Pure data: call it inside JSX/computed when it
 * must be reactive (each token read is tracked).
 *
 * Exported because the headless tests can only read TEXT spans (spanStyle)
 * and a checkbox's content is a Canvas icon + Views — the fixture binds
 * probe Texts to this same resolver; the CDP probe is the visual
 * cross-check.
 */
export function checkboxColors(
  state: CheckboxColorState,
  tokens: ComponentTokenTree<CheckboxTokenContract>,
): CheckboxColors {
  // Mixed renders the indeterminate dash through the SELECTED rows —
  // androidx boxColor/borderColor/checkmarkColor share the enabled checked
  // rows for ToggleableState.Indeterminate (Checkbox.kt:945-1003; no mixed
  // group exists in the hub's table or CheckboxTokens.kt). `error` then
  // picks error.selected for a mixed box exactly as for a checked one:
  // error wins over the selection's plain set, and the hub publishes only
  // the unselected.error/selected.error groups (specs.md:44-115), so the
  // combined state IS the selected error rows — not a missing row group.
  const checked = state.checked === true || state.checked === 'mixed'
  const interaction: CheckboxInteraction = state.interaction ?? 'rest'
  if (state.disabled) {
    // Disabled wins over error: no disabled+error rows exist in either
    // source (both color every disabled state from on-surface).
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
      // Unused while disabled (the engine skips hover/focus/active);
      // the enabled same-selection rows, reported for completeness.
      stateLayer: enabled.hover.stateLayer.color(),
      stateLayerOpacity: enabled.hover.stateLayer.opacity(),
      pressedLayer: enabled.pressed.stateLayer.color(),
      pressedLayerOpacity: enabled.pressed.stateLayer.opacity(),
    }
  }
  // Error wins over the plain selection set; `checked` already folds
  // `"mixed"` into it, so error+mixed resolves error.selected (the rule
  // cited at the `checked` const above — the hub and androidx have no
  // separate error+mixed group to read).
  if (state.error) {
    // The error sets carry their own container/outline/icon rows; the shared
    // `error.{hover,focus,pressed}.state-layer` rows color both sides.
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

/**
 * The MD3 tri-state checkbox: an 18dp box at a 2dp corner centered in the
 * 40dp corner-full state-layer circle. Native lifts the press host to the
 * 48dp target with hitSlop; web grows the border box instead.
 */
/**
 * The Checkbox's motion specs in the reading theme scope: the check
 * entrance (fast effects) and the press pop return (fast spatial). Read at
 * each animation setup, so sys.motion.spring overrides reach the real
 * springs; exported so the scope contract is testable.
 */
export function checkboxMotion(md: BaseTheme): { check: SpringPreset, pop: SpringPreset } {
  return {
    check: springPresetFrom(md, 'fastEffects'),
    pop: springPresetFrom(md, 'fastSpatial'),
  }
}

export function Checkbox(props: CheckboxProps) {
  const ripple = createRipple()
  const pop = createMotion()
  /**
   * The Checkbox's own component tokens (md.comp.checkbox.*), bound to the
   * nearest theme. Bound here, in the body, because a context lookup happens
   * once; this is also why an UNREGISTERED checkbox still renders: the
   * defaults live in the component's definition, not in the app's theme.
   */
  const tokens = useCompTokens<CheckboxTokenContract>('checkbox', CHECKBOX_TOKENS)
  /** The row layout's label (a local so the branch below narrows it). */
  const label = props.label
  // The reading scope, read at each animation setup (sys.motion.spring.*
  // overrides reach the real check/pop springs).
  const md = useMaterialTheme()

  // Interaction signals feeding the box's per-state OUTLINE rows (a child
  // view cannot carry the host's state styles — see the header). The state
  // LAYERS on the host stay on StateStyleProps (native, no JS).
  const hovered = signal(false)
  const focused = signal(false)
  const pressed = signal(false)

  // The check is resident (radio.tsx dot precedent): two animated values
  // started from the mount state, so mounting checked doesn't play the
  // entrance. Under rounded strokes ONE Canvas draws both marks, so mixed
  // counts as shown; the default branch's dash swaps unanimated.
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
    // Expressive pop: quick squash to 85%, then a springy return (the legacy
    // character; no hub or androidx token defines it). Both halves are
    // spatial, so reduced motion rests the mark at 1 without the squash.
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
    // Tri-state rule: mixed → select all; boolean → flip. (Reads
    // `props.checked` at press time, so it is always current.)
    props.onChange?.(props.checked === 'mixed'
      ? true
      : !(props.checked ?? false))
  }

  // Every color the renderer touches, folded into one reactive read —
  // props (selection/error/disabled) AND the interaction signals (the
  // box's per-state outline rows) track through it.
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

  /**
   * The 18dp box and its resident check/dash layers: the visual half both
   * layouts share (a closure, not a child component, so every token and
   * interaction read inside it stays a binding of THIS body).
   */
  const boxFrame = () => (
    <View
      style={[
        {
          width: tokens.container.size(),
          height: tokens.container.size(),
          // md.comp.checkbox.container.shape = rounded corners 2dp.
          borderRadius: tokens.container.shape(),
          borderWidth: colors().outline
            ? colors().outlineWidth
            : 0,
          borderColor: colors().outline ?? undefined,
          backgroundColor: colors().box ?? undefined,
          alignItems: 'center',
          justifyContent: 'center',
          // The box color/border transition (androidx FastEffects out /
          // DefaultEffects in; a CSS transition can't branch per
          // direction — FastEffects for both, recorded delta).
          transitionProperty: 'backgroundColor, borderColor',
          ...springTransition(springFrom(md, 'fastEffects'), bezierFrom(md, 'standard')),
        },
        pop.style,
      ]}
    >
      {/* The check is always in the tree (values above — no <If> hard
          cut, radio.tsx dot precedent); absolute so it takes no layout
          space and the mixed dash below stays centered. */}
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
        {/* icon.size = 18dp: the mark fills the container. The default
          branch draws ./icon's procedural check; the rounded-strokes branch
          owns its 2dp round-cap stroke (CHECKBOX_ROUNDED_STROKES). Distinct
          mark testIDs let the headless tests pin WHICH branch is mounted. */}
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
        {/* The androidx-derived indeterminate mark: a centered 9×2dp bar
            (drawCheck gravitation). Under rounded strokes the Canvas above
            draws it round-ended through the same gravitated path. */}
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

  /**
   * What the control is announced as: an explicit `accessibilityLabel` wins
   * (the hub's clarification case — a visible "Photo album" announced as
   * "Photo album access"), else the visible label, else "Checkbox".
   */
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

  /**
   * The 40dp corner-full state-layer circle (the hub's state-layer size and
   * shape): the press host in the bare layout, the glyph's frame in the row.
   * The ink clips itself; this frame stays overflow-visible so the focus
   * ring (drawn outside the circle) is not cut off.
   */
  const circleStyle = () => ({
    width: tokens.stateLayer.size(),
    height: tokens.stateLayer.size(),
    borderRadius: tokens.stateLayer.shape(),
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  })

  /**
   * The non-Android ink, clipped to the 40dp circle. `color` is the hub's
   * pressed row. Rendered inside the view whose layout the ripple measured.
   */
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

  /**
   * The row layout's circle feedback: the ROW is the hovered/focused element,
   * so the box is not the one wearing the host's native hover/focus styles —
   * it paints the interaction row from the shared signals (the pressed row
   * included: the hub's pressed checkbox IS this state layer, so the row
   * needs no ripple of its own).
   */
  const rowLayer = () => hovered() || focused() || pressed()
    ? withAlpha(colors().stateLayer, colors().stateLayerOpacity)
    : undefined

  /**
   * Hover/focus tracking, shared by the bare box and the row: both swap the
   *  box's per-state outline rows (the row also paints the circle).
   */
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
  // The hub requires the text label to be part of the target ("Users should
  // be able to select either the text label or the checkbox"), so the row is
  // ONE control: role/state/name on the row, the 18dp box hidden from
  // assistive tech — androidx's MinimumInteractiveComponentSizeCheckboxRow
  // sample and its toggleable ListItem (Role.Checkbox on the row, the
  // checkbox itself visual). Config-level: swapping `label` at runtime swaps
  // the layout on the next mount, not in place.
  if (label) {
    return (
      <View
        role="checkbox"
        // ONE element on both platforms: the label inside is part of the
        // control, not a second stop (nsh `accessible`).
        accessible
        disabled={props.disabled}
        accessibilityState={controlState()}
        accessibilityLabel={controlName()}
        accessibilityHint={controlHint()}
        testID={props.testID}
        // The row is 48dp tall, so it IS the target (no hitSlop needed).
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
            // The box's 40dp circle supplies the leading inset; the label
            // follows one 8dp gap after it. The ring sits on that circle,
            // not as a rectangle around the row.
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
              // The ring sits on the circle (the row's own box is the target,
              // not the visual). A projected frame, not a stop: it cannot carry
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
          // The hub fixes the adjacent label at on-surface in every state
          // (specs "Adjacent text label color").
          {
            color: md.sys.color.onSurface(),
          },
        ]}
        >
          {/* Read through `props` so a label change stays a live binding
              (the layout branch above is the mount-time part). */}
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
    // The ink is laid out in the 40dp circle, inside the 48dp host.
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
      // Native: 40dp circle + hitSlop = 48dp. Web hit-tests the border box,
      // so the host itself is 48dp and hitSlop stays off.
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
          // The hub's swapped PRESSED row (unselected primary / selected
          // on-surface) at the pressed state-layer alpha.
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
              // Clips the native ripple to the circle. The focus ring is an
              // outline, drawn outside this border.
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
      // The ring is the KEYBOARD cue (`focus-visible:`, the menu row's rule);
      // the state layer above stays on `focus:`. Under the web frame the root
      // is only the hit box, so the circle inside carries the ring itself.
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
                // A projected frame, not a stop: it cannot carry
                // `focusVisibleStyle`, so the control's `focused` gate stands in
                // for it (on the web `onFocus` IS the keyboard's focus).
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
