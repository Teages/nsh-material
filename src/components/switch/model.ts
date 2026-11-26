/**
 * Switch's reactive read model: the hover/focus/press/drag signals, the slide and the two glyph fades
 * they drive, and every read over props and tokens they are combined with. Every member is a closure
 * over the SAME props object — the component body runs once, so a style expression is where a read
 * becomes a dependency. Placement math stays out: each render layer calls `./layout` with these reads.
 *
 * References:
 * - .agents/skills/material-design/references/components/switch/{specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Switch.kt,tokens/SwitchTokens.kt}
 */

import type { PressedLayer, RippleApi } from '../../foundation/ripple'

import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { SwitchTokenContract } from './tokens'
import type { SwitchProps } from './types'

import { computed, createAnimatedValue, effect, signal } from 'nsh'
import { springTo } from '../../foundation/motion'
import { springTransition, withAlpha } from '../../foundation/style'
import { bezierFrom, cornerRadiusFrom, springFrom } from '../../foundation/token/read'
import { restHandleSize, restInset, scaleFor, switchColors, travelWith } from './data'
import { stateLayerCircle, switchWebOutset } from './geometry'
import { switchFocusIndicator } from './layout'
import { switchMotion } from './motion'

export function createSwitchModel(
  props: SwitchProps,
  deps: {
    tokens: ComponentTokenTree<SwitchTokenContract>
    md: BaseTheme
    ripple: RippleApi
  },
) {
  // nsh looks a context up once: the caller binds the tokens and the theme in the component body,
  // so the model takes them as arguments rather than looking anything up itself.
  const { tokens, md, ripple } = deps

  // Signals: the CHILD handle's colors cannot follow the host's native state styles.
  const hovered = signal(false)
  const focused = signal(false)
  const pressed = signal(false)
  const dragging = signal(false)

  const colors = computed(() =>
    switchColors(
      {
        checked: props.checked,
        disabled: props.disabled,
        hovered: hovered(),
        focused: focused(),
        pressed: pressed(),
      },
      tokens,
    ),
  )

  /** The handle's rest diameter for the constant box the slide owns. */
  const restSize = () => restHandleSize(tokens, props.icons, true)
  /** The slot's rest inset in border-box coordinates (the outline width is already subtracted). */
  const handleInset = () => restInset(tokens, restSize()) - tokens.track.outline.width()
  /** The slide's far end: the checked offset minus the rest inset. */
  const maxTravel = () => travelWith(tokens, props.icons)
  /** The rest scale for the CURRENT value (a smaller unselected handle shrinks about the center). */
  const handleRestScale = () =>
    scaleFor(tokens, props.icons, restHandleSize(tokens, props.icons, !!props.checked))
  /** androidx presses with SnapSpec: the pressed diameter lands at once. */
  const pressedScale = () => scaleFor(tokens, props.icons, tokens.pressed.handle.height())

  // Mounted at its rest position, so nothing moves on mount.
  const x = createAnimatedValue(props.checked
    ? maxTravel()
    : 0)
  // The single size owner (see HANDLE_BOX), mounted at its rest scale.
  const handleScale = createAnimatedValue(handleRestScale())
  effect(() => {
    const motion = switchMotion(md)
    const target = props.checked
      ? maxTravel()
      : 0
    if (dragging()) {
      // The pointer owns the offset while dragged.
      return
    }
    if (pressed()) {
      // androidx keeps the pressed geometry while the finger is down: a flip
      // under the finger only re-snaps the slide.
      x.set(target)
      return
    }
    void springTo(x, target, motion.toggle)
    void springTo(handleScale, handleRestScale(), motion.toggle)
  })

  // Config 3 mounts BOTH glyph layers, config 2 only the check layer (observable
  // without reading pixels).
  const showOnIcon = () => props.icons === true || props.icons === 'selected'
  const showOffIcon = () => props.icons === true
  /** The on-handle glyph is lit only on a checked, enabled switch. */
  const onIconShown = () => showOnIcon() && !props.disabled && !!props.checked
  /** The off-handle glyph is lit only on an unchecked, enabled switch. */
  const offIconShown = () => showOffIcon() && !props.disabled && !props.checked
  const onIconOpacity = createAnimatedValue(onIconShown()
    ? 1
    : 0)
  const offIconOpacity = createAnimatedValue(offIconShown()
    ? 1
    : 0)
  effect(() => {
    const motion = switchMotion(md)
    onIconOpacity.spring(onIconShown()
      ? 1
      : 0, motion.icon)
    offIconOpacity.spring(offIconShown()
      ? 1
      : 0, motion.icon)
  })

  const layerCircle = () => stateLayerCircle(tokens.stateLayer.size(), restSize())
  const stateLayerVisible = () =>
    !props.disabled && !pressed() && (hovered() || focused())
  const stateLayerColor = () => focused()
    ? withAlpha(colors().focusLayer, colors().focusLayerOpacity)
    : withAlpha(colors().hoverLayer, colors().hoverLayerOpacity)

  const trackWidth = () => tokens.track.width()
  const trackHeight = () => tokens.track.height()
  const trackRadius = () => cornerRadiusFrom(md, tokens.track.shape(), tokens.track.height())
  const outlineWidth = () => tokens.track.outline.width()
  const layerRadius = () => cornerRadiusFrom(md, tokens.stateLayer.shape(), layerCircle().size)
  const handleRadius = () => cornerRadiusFrom(md, tokens.handle.shape(), restSize())
  /** `transitionDuration` / `transitionTimingFunction`: the fill and the border's fast spatial settle. */
  const spatialTransition = () =>
    springTransition(springFrom(md, 'fastSpatial'), bezierFrom(md, 'standard'))
  const onIconSize = () => tokens.selected.icon.size()
  const offIconSize = () => tokens.unselected.icon.size()
  const focusIndicator = () => switchFocusIndicator(tokens)

  /** The web border box's outset (the 48dp target); native keeps its slop on the host view. */
  const outset = () => switchWebOutset(tokens.track.width(), tokens.track.height())
  /** The press feedback's one layer: the pressed row (the ink no longer borrows the hover row). */
  const inkLayer = (): PressedLayer => ({
    color: colors().pressedLayer,
    opacity: colors().pressedLayerOpacity,
  })

  /** The controlled toggle: a press reports the next state, a drag's release has already decided. */
  const press = () => {
    if (props.disabled)
      return
    // A drag owns the release; a keyboard activation always toggles.
    if (dragging())
      return
    props.onChange?.(!props.checked)
  }

  return {
    props,
    ripple,
    hovered,
    focused,
    pressed,
    dragging,
    colors,
    restSize,
    handleInset,
    maxTravel,
    handleRestScale,
    pressedScale,
    x,
    handleScale,
    showOnIcon,
    showOffIcon,
    onIconOpacity,
    offIconOpacity,
    layerCircle,
    stateLayerVisible,
    stateLayerColor,
    trackWidth,
    trackHeight,
    trackRadius,
    outlineWidth,
    layerRadius,
    handleRadius,
    spatialTransition,
    onIconSize,
    offIconSize,
    focusIndicator,
    outset,
    inkLayer,
    press,
  }
}

export type SwitchModel = ReturnType<typeof createSwitchModel>
