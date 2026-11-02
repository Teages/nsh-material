/**
 * MD3 tri-state checkbox for nsh, rebuilt on the token-data architecture
 * (L1 component tokens ./tokens.ts + ./tokens.json's
 * non-color columns + sys.json → L2 ../../foundation/theme.ts → this renderer;
 * ../button/index.tsx is the reference implementation this follows).
 *
 * ── Where every value comes from (sources cited in the JSON/token file) ──
 * - Geometry: the hub ships ONE size — an 18dp container at a 2dp corner
 *   with an 18dp icon, a 40dp corner-full state layer and a 48dp target
 *   (measurements table). The 40dp press host lifts to the target with
 *   hitSlopForTarget (4pt).
 * - Colors: COMPONENT TOKENS (md.comp.checkbox.*) in ./tokens.ts —
 *   the hub's per-state rows as references/derivations: unselected outline
 *   on-surface-variant at rest SWAPPING to on-surface in
 *   hover/focus/pressed; selected container primary with the on-primary
 *   check; the error set on error; disabled = on-surface @38%
 *   (outline unchecked, box checked) with a SURFACE mark (hub + androidx
 *   agree). The source deltas live in the token file's header.
 * - State layers: selection-aware — unselected layers tint on-surface,
 *   selected primary, error error, at the md.sys.state opacities. The
 *   PRESSED rows are genuinely different data (unselected pressed =
 *   primary, selected pressed = on-surface — the hub swaps them vs
 *   hover; androidx colors the ripple with the box color instead: the
 *   hub wins, the delta is recorded in ./tokens.ts).
 * - Mixed/indeterminate: the hub defines no indeterminate rows; androidx
 *   draws it with the SELECTED rows and gravitates the check path into a
 *   centered 9dp dash (drawCheck, 25%→75% of the width, 2dp stroke) —
 *   mixed resolves through the selected token rows and renders that
 *   9×2dp bar (its size is the JSON's `mixed` block).
 *
 * ── Single press-feedback strategy (Button precedent) ──────────────────
 * The 40dp state-layer CIRCLE is the press host: Android draws the
 * native `android.ripple` (the pressed row color at the pressed alpha),
 * every other platform renders the ported ./ripple ink clipped by the
 * circle itself (overflow hidden). Hover/focus are flat state-layer
 * blends on the host (no overlay children). The box's per-state OUTLINE
 * color rows (on-surface in hover/focus/pressed) are container data —
 * not the state layer — so they ride interaction signals on the host
 * (onHoverIn/onFocus/onPressDown) folded into the same resolver read;
 * a child view cannot carry the host's state styles.
 *
 * ── Tri-state press rule (unchanged, hub guidelines) ───────────────────
 * Pressing a boolean checkbox flips it; pressing a MIXED one selects all
 * (onChange(true) — "checking an indeterminate checkbox checks all child
 * items"). The component stays controlled: parents derive `checked` from
 * their children and fan the resolved boolean out, which yields the
 * familiar mixed → all → none → mixed cycle.
 *
 * ── Rounded strokes (androidx Expressive; the catalog's gap) ────────────
 * The hub ships one 2dp-corner box shape and no stroke rows, so the
 * Expressive rounded-stroke treatment lives in the androidx source, which
 * adds `checkmarkStroke`/`outlineStroke` Stroke overloads to Checkbox and
 * TriStateCheckbox ("greater flexibility in visual customization") with
 * rounded StrokeCap/StrokeJoin samples. `roundedStrokes` maps that
 * treatment: the mark becomes the androidx `drawCheck` polyline (styling-
 * fix fractions 0.25/0.5 → 0.4/0.65 → 0.75/0.3 of the icon size, drawn on
 * a component-owned Canvas) stroked at CheckboxDefaults.StrokeWidth (2dp)
 * with ROUND cap/join. The default keeps the shared icon check. The
 * indeterminate dash follows the stroke: androidx draws it as the check
 * path gravitated to the center line (cross point lerp'd to (0.5, 0.5),
 * end Ys to 0.5, Xs pinned — "gravitate only Y for end"), so a rounded
 * stroke renders it as a round-ended 9dp dash (the default dash stays the
 * JSON's square 9×2dp View bar). The outline is NOT exposed: androidx
 * applies `outlineStroke` when stroking a closed round rect and its joins
 * are ignored there, so the token border (2dp at the 2dp corner) already
 * is the rounded outline. Recorded in CHECKBOX_ROUNDED_STROKES (the
 * tokens JSON is frozen; this block is the component's own row for it).
 *
 * ── Check motion (recorded in the JSON's motion block) ─────────────────
 * The check is resident (radio.tsx dot precedent): it springs in (scale +
 * opacity, SPRING_FAST_EFFECTS, ./motion's "selection pops") and fades
 * out over EXIT_OVERLAY (200ms emphasized-accelerate, the §338 exit
 * pairing); the values start from the mount state, so a checkbox mounted
 * checked doesn't play the entrance. The mixed dash swaps with the check
 * (androidx morphs the path; Icon+View marks approximate it) — under
 * rounded strokes ONE Canvas draws both (the gravitated path), so the
 * mixed state counts as "shown" for the entrance values. The toggle
 * pop (squash → springy return) is the legacy Expressive character, kept.
 *
 * Reactivity note: nsh re-evaluates JSX EXPRESSIONS, not component bodies
 * (the body runs once per mount) — every token/props/signal read sits
 * inside a JSX expression or behind a `computed`, so theme, appearance,
 * state and interaction switches all re-resolve the colors.
 *
 * Deviations from the token data are listed in ./tokens.json
 * (motion block + notExposed) and ./tokens.ts — headline: the DEFAULT check mark renders
 * through ./icon's procedural stroke (1.5dp round at 18) vs androidx's 2dp
 * square-cap stroke, because icon.tsx is not owned by this component; the
 * `roundedStrokes` branch owns its stroke instead (the block above).
 */

import type { CanvasRenderingContext2D } from 'nsh'
import type { AnimatedColor, ComponentTokenTree } from '../../foundation/component-tokens'

import type { BaseTheme } from '../../foundation/material-theme'
import type { SpringPreset } from '../../foundation/motion'
import type { CheckboxTokenContract } from './tokens'
import {
  Canvas,
  computed,
  createAnimatedValue,
  createMotion,
  effect,
  platform,
  signal,
  View,
} from 'nsh'
import { useCompTokens } from '../../foundation/component-tokens'
import { Icon } from '../../foundation/icon'
import { useMaterialTheme } from '../../foundation/material-theme'
import {
  DURATION,
  EASING_STANDARD,
  EXIT_OVERLAY,

  springPresetFrom,
} from '../../foundation/motion'
import { createRipple } from '../../foundation/ripple'
import {
  hitSlopForTarget,
  springFrom,
  springTransition,
  withAlpha,
} from '../../foundation/theme'
import { CHECKBOX_TOKENS } from './tokens'
import data from './tokens.json'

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
   * mark (checked) and error state layers. No error+mixed rows exist in
   * either source, so an error mixed box renders plain mixed colors.
   */
  error?: boolean
  /**
   * The androidx Expressive rounded-strokes check (CheckboxRoundedStrokes
   * sample): draws the `drawCheck` path at md 2dp with ROUND cap/join on a
   * component-owned Canvas instead of the shared icon check. The mixed dash
   * follows the stroke (the gravitated path — round ends); the default dash
   * stays the JSON's square 9×2dp bar. The outline keeps its token border
   * (androidx ignores StrokeJoin on the closed round-rect outline, so there
   * is nothing further to round).
   */
  roundedStrokes?: boolean
  /**
   * What screen readers read for the control. Defaults to "Checkbox": the
   * box draws no text, so with no label at all the control would be unnamed
   * in the accessibility tree — pass the visible row's label ("Sync", …).
   */
  accessibilityLabel?: string
  /** On the 40×40 press host. */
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

const MIXED = data.mixed as unknown as { dashWidth: number, dashHeight: number }

/**
 * The androidx Expressive rounded-strokes check treatment, cited against
 * references/androidx-material3/Checkbox.kt (the tokens JSON is frozen, so
 * this constant is the component's own row for it): CheckboxDefaults
 * .StrokeWidth = 2dp; the rounded samples stroke with StrokeCap.Round +
 * StrokeJoin.Round; the path is drawCheck's styling-fix fractions
 * (leftX 0.25, leftY 0.5, crossX 0.4, crossY 0.65, rightX 0.75, rightY
 * 0.3 — the same numbers the indeterminate gravitation lerps from).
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
  // androidx boxColor/borderColor/checkmarkColor share the checked rows
  // for ToggleableState.Indeterminate (no mixed group exists in the tokens).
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
 * 40dp corner-full state-layer circle (the press host), lifted to the
 * 48dp target with hitSlop.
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
  // The reading scope, read at each animation setup (sys.motion.spring.*
  // overrides reach the real check/pop springs).
  const md = useMaterialTheme()

  // Interaction signals feeding the box's per-state OUTLINE rows (a child
  // view cannot carry the host's state styles — see the header). The state
  // LAYERS on the host stay on StateStyleProps (native, no JS).
  const hovered = signal(false)
  const focused = signal(false)
  const pressed = signal(false)

  // The check's entrance/exit (radio.tsx dot precedent): two animated
  // values bound to the resident check layer below, started from the mount
  // state so mounting checked doesn't play the entrance (animation.md
  // §Animated values; runs on the UI thread — reduced motion is not
  // special-cased, like ./radio and ./segmented-button). Under rounded
  // strokes ONE Canvas draws both marks (check + gravitated dash), so
  // mixed counts as shown; the default branch shows only the boolean
  // check (the mixed View dash swaps unanimated beside it).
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
      checkScale.spring(1, motion.check)
      checkOpacity.spring(1, motion.check)
    }
    else {
      checkScale.timing(0, EXIT_OVERLAY)
      checkOpacity.timing(0, EXIT_OVERLAY)
    }
  })

  const toggle = () => {
    if (props.disabled)
      return
    // Expressive pop: quick squash to 85%, then a springy return (the
    // legacy character, recorded in the JSON's motion.pressPop).
    void pop.scale
      .keyframes([1, 0.85], { duration: DURATION.short2, easing: EASING_STANDARD })
      .then((finished) => {
        if (finished)
          pop.scale.spring(1, checkboxMotion(md).pop)
      })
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

  return (
    <View
      role="checkbox"
      disabled={props.disabled}
      accessibilityState={{ checked: props.checked ?? false, disabled: props.disabled }}
      accessibilityLabel={props.accessibilityLabel ?? 'Checkbox'}
      // The 40dp state-layer circle + hitSlop 4 = the 48dp target (hub
      // measurements "Target size: 48dp"; hitSlopForTarget precedent).
      hitSlop={hitSlopForTarget(tokens.stateLayer.size(), tokens.stateLayer.size())}
      testID={props.testID}
      onPress={props.disabled ? undefined : toggle}
      onHoverIn={() => {
        if (!props.disabled)
          hovered.set(true)
      }}
      onHoverOut={() => {
        hovered.set(false)
        ripple.touchProps.onHoverOut()
      }}
      onHoverMove={ripple.touchProps.onHoverMove}
      onFocus={() => {
        if (!props.disabled)
          focused.set(true)
      }}
      onBlur={() => {
        focused.set(false)
      }}
      onTouchStart={(e) => {
        if (!props.disabled)
          ripple.touchProps.onTouchStart(e)
      }}
      onPressDown={() => {
        if (!props.disabled) {
          pressed.set(true)
          ripple.touchProps.onPressDown()
        }
      }}
      onPressUp={() => {
        pressed.set(false)
        ripple.touchProps.onPressUp()
      }}
      onLayout={ripple.touchProps.onLayout}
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
        {
          width: tokens.stateLayer.size(),
          height: tokens.stateLayer.size(),
          // md.comp.checkbox.state-layer.shape = corner-full: a circle.
          borderRadius: tokens.stateLayer.shape(),
          alignItems: 'center',
          justifyContent: 'center',
          // Clips the non-Android ink to the circle (the ripple contract).
          overflow: 'hidden',
        },
        props.style,
      ]}
      hoverStyle={{
        backgroundColor: withAlpha(colors().stateLayer, colors().stateLayerOpacity),
      }}
      focusStyle={{
        backgroundColor: withAlpha(colors().stateLayer, colors().stateLayerOpacity),
      }}
    >
      {/* The pressed ink (non-Android): clipped by this view's own
          corner-full frame (overflow:hidden above); color = the hub's
          pressed row, selection-aware. */}
      {IS_ANDROID
        ? null
        : ripple.ink(colors().pressedLayer)}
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
            ...springTransition(springFrom(md, 'fastEffects')),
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
          {/* icon.size = 18dp: the mark fills the container. Procedural
            stroke deviation recorded (notExposed.checkStrokeWidth); the
            rounded-strokes branch owns its 2dp round-cap stroke instead
            (CHECKBOX_ROUNDED_STROKES). Distinct mark testIDs let the
            headless tests pin WHICH branch is mounted (Canvas marks render
            no text — the evidence boundary in the test file). */}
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
          {/* The androidx-derived indeterminate mark: a centered line from
              25% to 75% of the container (9dp) with the 2dp stroke, square
              ends (drawCheck gravitation; see the JSON's mixed block).
              Under rounded strokes the Canvas above draws it round-ended
              (the same gravitated path through the caller's stroke). */}
          <View
            style={{
              width: MIXED.dashWidth,
              height: MIXED.dashHeight,
              backgroundColor: colors().mark,
            }}
          />
        </If>
      </View>
    </View>
  )
}
