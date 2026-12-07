/**
 * Checkbox's reactive read model: the hover/focus/press signals, the resident mark's entrance and
 * the press pop they drive, and every read over props and tokens they are combined with. Every
 * member is a closure over the SAME props object — the component body runs once, so a style
 * expression is where a read becomes a dependency. Placement math stays out: each render layer
 * calls `./layout` with these reads.
 *
 * References:
 * - .agents/skills/material-design/references/components/checkbox/{specs,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Checkbox.kt,ListItem.kt,
 *   InteractiveComponentSize.kt,tokens/CheckboxTokens.kt}
 */

import type { Motion } from 'nsh'
import type { PressedLayer, RippleApi } from '../../foundation/ripple'
import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { CheckboxFocusRing } from './data'
import type { CheckboxTokenContract } from './tokens'
import type { CheckboxInteraction, CheckboxProps } from './types'

import { computed, createAnimatedValue, effect, reduceMotion, signal } from 'nsh'
import { exitOverlayFrom, springTo, timingTo } from '../../foundation/motion'
import { springTransition, withAlpha } from '../../foundation/style'
import {
  bezierFrom,
  durationFrom,
  easingFrom,
  springFrom,
  typeStyleFrom,
} from '../../foundation/token/read'
import { checkboxColors, checkboxFocusRing } from './data'
import { checkboxMotion } from './motion'

export function createCheckboxModel(
  props: CheckboxProps,
  deps: {
    tokens: ComponentTokenTree<CheckboxTokenContract>
    md: BaseTheme
    ripple: RippleApi
    pop: Motion
  },
) {
  // nsh looks a context up once: the caller binds the tokens and the theme in the component body,
  // so the model takes them as arguments rather than looking anything up itself.
  const { tokens, md, ripple, pop } = deps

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

  /** The interaction whose colour rows paint: press outranks focus, focus outranks hover. */
  const interaction = (): CheckboxInteraction =>
    pressed()
      ? 'pressed'
      : focused()
        ? 'focus'
        : hovered()
          ? 'hover'
          : 'rest'

  // Every color the renderer touches, in one reactive read (props and signals).
  const colors = computed(() =>
    checkboxColors(
      {
        checked: props.checked,
        disabled: props.disabled,
        error: props.error,
        interaction: interaction(),
      },
      tokens,
    ),
  )

  const boxSize = () => tokens.container.size()
  const boxShape = () => tokens.container.shape()
  const markSize = () => tokens.icon.size()
  const layerSize = () => tokens.stateLayer.size()
  const layerShape = () => tokens.stateLayer.shape()
  const boxTransition = () =>
    springTransition(springFrom(md, 'fastEffects'), bezierFrom(md, 'standard'))

  const layerColor = () => withAlpha(colors().stateLayer, colors().stateLayerOpacity)
  /**
   * The row's circle feedback: the ROW owns hover/press, so the box paints from signals. No focus
   * row: the hub's focus state rings the box without a layer.
   */
  const rowLayer = () => hovered() || pressed()
    ? layerColor()
    : undefined
  const markColor = () => colors().mark
  /** The host's pressed layer: the color and opacity the ink paints. */
  const inkLayer = (): PressedLayer => ({
    color: colors().pressedLayer,
    opacity: colors().pressedLayerOpacity,
  })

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

  const focusRing = (): CheckboxFocusRing | null => checkboxFocusRing(tokens)
  const labelTypeStyle = () => typeStyleFrom(md, 'bodyLarge')
  const labelColor = () => md.sys.color.onSurface()

  return {
    props,
    ripple,
    pop,
    hovered,
    focused,
    pressed,
    checkScale,
    checkOpacity,
    colors,
    toggle,
    boxSize,
    boxShape,
    markSize,
    layerSize,
    layerShape,
    boxTransition,
    layerColor,
    rowLayer,
    markColor,
    inkLayer,
    controlName,
    controlState,
    controlHint,
    focusRing,
    labelTypeStyle,
    labelColor,
  }
}

export type CheckboxModel = ReturnType<typeof createCheckboxModel>
