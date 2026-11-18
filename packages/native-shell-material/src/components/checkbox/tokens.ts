/**
 * The Checkbox's component tokens (`md.comp.checkbox.*`): the hub's per-state
 * rows as references/derivations, plus the box/icon/state-layer geometry.
 *
 * References:
 * - .agents/skills/material-design/references/components/checkbox/specs.md
 * - .agents/skills/material-3/references/androidx-material3/Checkbox.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/CheckboxTokens.kt
 *
 * The pressed state layers are SWAPPED vs hover/focus (an unchecked press
 * layers primary — the color the box becomes — a checked press on-surface):
 * the hub rows win over androidx, which colors the ripple with the box color.
 * One hub row is normalized: `selected.disabled.container.outline.width` is
 * published as `selected.disabled.outline.width` (same 0dp value).
 *
 * Override paths:
 *
 *   md.comp.checkbox.container.{width,height,size,shape}
 *   md.comp.checkbox.icon.size
 *   md.comp.checkbox.state-layer.{size,shape}
 *   md.comp.checkbox.focus.indicator.{color,thickness,outline.offset}
 *   md.comp.checkbox.<unselected|selected>.{container.color,outline.{color,width},icon.color}
 *   md.comp.checkbox.<unselected|selected>.<hover|focus|pressed>.
 *       {container.color,outline.{color,width},icon.color,stateLayer.{color,opacity}}
 *   md.comp.checkbox.<unselected|selected>.disabled.
 *       {container.{color,opacity},outline.{color,width},icon.{color,opacity}}
 *   md.comp.checkbox.error.<unselected|selected>.{…same enabled shape…}
 *   md.comp.checkbox.error.<hover|focus|pressed>.stateLayer.{color,opacity}
 */

import type {
  AnimatedColor,
  ComponentDefaults,
  StaticColor,
} from '../../foundation/token/component-tokens'
import { withAlpha } from '../../foundation/style'
import { colorRef as sharedColorRef } from '../../foundation/token/component-refs'
import { derive } from '../../foundation/token/component-tokens'
/** One enabled row's shared slots (`container`, `outline`, `icon`). */
export interface CheckboxRowTokenContract {
  container: { color: AnimatedColor | null }
  outline: { color: AnimatedColor | null, width: number }
  icon: { color: StaticColor }
}

/**
 * One interaction row: the enabled slots plus the state layer's color and
 * opacity as separate tokens.
 */
export interface CheckboxStateTokenContract extends CheckboxRowTokenContract {
  stateLayer: { color: StaticColor, opacity: number }
}

/**
 * A disabled row: both channels the hub splits into color + opacity, plus
 * the border and the (never-drawn) mark row.
 */
export interface CheckboxDisabledTokenContract {
  /**
   * Static: the resolver composes it with `.opacity` via `withAlpha` before
   * it reaches the box's `backgroundColor` (a native node cannot pass through
   * that composite).
   */
  container: { color: StaticColor | null, opacity: number }
  outline: { color: AnimatedColor | null, width: number }
  icon: { color: StaticColor, opacity: number }
}

/**
 * The `unselected` / `selected` sets: the rest row, the three interaction
 * rows and the disabled row (the disabled value follows `selected`).
 */
export interface CheckboxSetTokenContract extends CheckboxRowTokenContract {
  hover: CheckboxStateTokenContract
  focus: CheckboxStateTokenContract
  pressed: CheckboxStateTokenContract
  disabled: CheckboxDisabledTokenContract
}

/**
 * The `error.unselected` / `error.selected` sets: the same enabled shape. The
 * disabled rows live at the top level of the selection sets (disabled wins
 * over error), so the error sets carry no disabled row.
 */
export type CheckboxErrorSetTokenContract = Omit<CheckboxSetTokenContract, 'disabled'>

/**
 * specs.md Focused › Focus indicator. Thickness and offset read the sys rows
 * (both null in the pinned snapshot); the renderer falls back to 3dp / 2dp.
 */
export interface CheckboxFocusIndicatorTokenContract {
  /** Static: the native outline color slot. */
  color: StaticColor
  thickness: number | null
  outline: { offset: number | null }
}

/** `md.comp.checkbox.*` — the Checkbox's PUBLIC value contract. */
export interface CheckboxTokenContract {
  container: { width: number, height: number, size: number, shape: number }
  icon: { size: number }
  stateLayer: { size: number, shape: number }
  focus: { indicator: CheckboxFocusIndicatorTokenContract }
  unselected: CheckboxSetTokenContract
  selected: CheckboxSetTokenContract
  error: {
    unselected: CheckboxErrorSetTokenContract
    selected: CheckboxErrorSetTokenContract
    hover: { stateLayer: { color: StaticColor, opacity: number } }
    focus: { stateLayer: { color: StaticColor, opacity: number } }
    pressed: { stateLayer: { color: StaticColor, opacity: number } }
  }
}

/**
 * A reference to one system color role (the parameter narrows the family's own
 * role set; the shared helper does the work).
 */
function colorRef(role:
  | 'onSurface'
  | 'onSurfaceVariant'
  | 'primary'
  | 'onPrimary'
  | 'secondary'
  | 'error'
  | 'onError'
  | 'surface') {
  return sharedColorRef(role)
}

const STATE_KEY = { hover: 'hover', focus: 'focus', pressed: 'pressed' } as const

/** One enabled row (rest or interaction) from its roles. */
function row(roles: {
  container: 'onSurface' | 'primary' | 'error' | null
  outline: 'onSurface' | 'onSurfaceVariant' | 'error' | null
  outlineWidth: number
  icon: 'onSurface' | 'onPrimary' | 'onError'
}): ComponentDefaults<CheckboxRowTokenContract> {
  return {
    container: {
      color: roles.container === null
        ? null
        : colorRef(roles.container),
    },
    outline: {
      color: roles.outline === null
        ? null
        : colorRef(roles.outline),
      width: roles.outlineWidth,
    },
    icon: {
      color: colorRef(roles.icon),
    },
  }
}

/** One interaction row: the enabled row plus the layer color + sys opacity. */
function interaction(
  roles: Parameters<typeof row>[0],
  state: keyof typeof STATE_KEY,
  layer: 'onSurface' | 'primary' | 'error',
): ComponentDefaults<CheckboxStateTokenContract> {
  return {
    ...row(roles),
    stateLayer: {
      color: colorRef(layer),
      opacity: md => md.sys.state[STATE_KEY[state]].stateLayerOpacity,
    },
  }
}

/**
 * The unselected set (plain or error): transparent box, 2dp outline, layer
 * colors per the hub rows (pressed swaps to primary for the plain set).
 */
function unselectedSet(
  outline: 'onSurfaceVariant' | 'error',
  hoverOutline: 'onSurface' | 'error',
  pressedLayer: 'primary' | 'error',
): ComponentDefaults<CheckboxSetTokenContract> {
  const rest = {
    container: null,
    outline,
    outlineWidth: 2,
    icon: 'onSurface',
  } as const
  const state = {
    container: null,
    outline: hoverOutline,
    outlineWidth: 2,
    icon: 'onSurface',
  } as const
  return {
    ...row(rest),
    hover: interaction(state, 'hover', rest.icon),
    focus: interaction(state, 'focus', rest.icon),
    pressed: interaction(state, 'pressed', pressedLayer),
    disabled: {
      container: { color: null, opacity: 0.38 },
      // The hub prints on-surface WITHOUT an outline-opacity row at 2dp; the
      // 0.38 dim rides the disabled-container opacity (kept pixel-equal).
      outline: {
        color: derive(md => withAlpha(md.sys.color.onSurface(), 0.38)),
        width: 2,
      },
      // The disabled mark keeps the enabled icon's primary color at the
      // disabled opacity.
      icon: {
        color: colorRef('primary'),
        opacity: 0.38,
      },
    },
  }
}

/** The selected set: a filled box, 0dp border, mark per the hub. */
function selectedSet(
  fill: 'primary' | 'error',
  mark: 'onPrimary' | 'onError',
  pressedLayer: 'onSurface' | 'error',
): ComponentDefaults<CheckboxSetTokenContract> {
  const rest = {
    container: fill,
    outline: null,
    outlineWidth: 0,
    icon: mark,
  } as const
  const state = {
    container: fill,
    outline: null,
    outlineWidth: 0,
    icon: mark,
  } as const
  return {
    ...row(rest),
    hover: interaction(state, 'hover', fill),
    focus: interaction(state, 'focus', fill),
    pressed: interaction(state, 'pressed', pressedLayer),
    disabled: {
      // Disabled wins over error: the checked box is always on-surface@0.38
      // with a SURFACE mark (hub + androidx agree).
      container: {
        color: colorRef('onSurface'),
        opacity: 0.38,
      },
      outline: { color: null, width: 0 },
      icon: {
        color: colorRef('surface'),
        opacity: 1,
      },
    },
  }
}

/** One error layer row (the shared `error.{hover,focus,pressed}` rows). */
function errorLayer(state: keyof typeof STATE_KEY) {
  return {
    stateLayer: {
      color: colorRef('error'),
      opacity: (md: import('../../foundation/token/material-theme').BaseTheme) =>
        md.sys.state[STATE_KEY[state]].stateLayerOpacity,
    },
  }
}

/** `md.comp.checkbox.*` — the Checkbox's token definitions. */
export const CHECKBOX_TOKENS: ComponentDefaults<CheckboxTokenContract> = {
  container: {
    width: 18,
    height: 18,
    size: 18,
    // `container.shape` = rounded corners 2dp.
    shape: 2,
  },
  icon: { size: 18 },
  stateLayer: {
    size: 40,
    // `state-layer.shape` = md.sys.shape.corner.full: half the 40dp layer.
    shape: 20,
  },
  // specs.md Focused › Focus indicator: secondary, thickness and outer
  // offset from the sys rows (null here — the renderer supplies 3dp / 2dp).
  focus: {
    indicator: {
      color: colorRef('secondary'),
      thickness: md => md.sys.state.focusIndicator.thickness,
      outline: {
        offset: md => md.sys.state.focusIndicator.outerOffset,
      },
    },
  },
  unselected: unselectedSet('onSurfaceVariant', 'onSurface', 'primary'),
  selected: selectedSet('primary', 'onPrimary', 'onSurface'),
  error: {
    unselected: {
      ...row({
        container: null,
        outline: 'error',
        outlineWidth: 2,
        icon: 'onSurface',
      }),
      hover: interaction({
        container: null,
        outline: 'error',
        outlineWidth: 2,
        icon: 'onSurface',
      }, 'hover', 'error'),
      focus: interaction({
        container: null,
        outline: 'error',
        outlineWidth: 2,
        icon: 'onSurface',
      }, 'focus', 'error'),
      pressed: interaction({
        container: null,
        outline: 'error',
        outlineWidth: 2,
        icon: 'onSurface',
      }, 'pressed', 'error'),
    },
    selected: {
      ...row({
        container: 'error',
        outline: null,
        outlineWidth: 0,
        icon: 'onError',
      }),
      hover: interaction({
        container: 'error',
        outline: null,
        outlineWidth: 0,
        icon: 'onError',
      }, 'hover', 'error'),
      focus: interaction({
        container: 'error',
        outline: null,
        outlineWidth: 0,
        icon: 'onError',
      }, 'focus', 'error'),
      pressed: interaction({
        container: 'error',
        outline: null,
        outlineWidth: 0,
        icon: 'onError',
      }, 'pressed', 'error'),
    },
    hover: errorLayer('hover'),
    focus: errorLayer('focus'),
    pressed: errorLayer('pressed'),
  },
}
