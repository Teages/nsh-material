/**
 * The Checkbox's component tokens (`md.comp.checkbox.*`).
 *
 * These are the token DEFINITIONS, named after the hub's own rows:
 *
 *   md.comp.checkbox.container.{width,height,size,shape}
 *   md.comp.checkbox.icon.size
 *   md.comp.checkbox.state-layer.{size,shape}
 *   md.comp.checkbox.<unselected|selected>.{container.color,outline.{color,width},icon.color}
 *   md.comp.checkbox.<unselected|selected>.{hover,focus,pressed}.
 *       {container.color,outline.{color,width},icon.color,stateLayer.{color,opacity}}
 *   md.comp.checkbox.<unselected|selected>.disabled.
 *       {container.{color,opacity},outline.{color,width},icon.{color,opacity}}
 *   md.comp.checkbox.error.<unselected|selected>.{…same enabled shape…}
 *   md.comp.checkbox.error.{hover,focus,pressed}.stateLayer.{color,opacity}
 *
 * Multi-word hub ids are camelCased (`state-layer` → `stateLayer`). One hub
 * row is NORMALIZED and recorded in ./tokens.json's `naming.normalized`:
 * `selected.disabled.container.outline.width` is published as
 * `selected.disabled.outline.width` (the redundant `container` segment
 * dropped; the value is the same 0dp). The hub's deprecated top-level
 * `disabled.{unselected,selected}.icon.*` rows are not published: the hub
 * itself says rendering no longer draws them ("if these are needed, copy to
 * your own tokens"), and the drawn disabled marks live on
 * `unselected.disabled` / `selected.disabled`.
 *
 * Geometry is token data now too: the 18dp container (square token with a 2dp
 * corner), the 18dp icon and the 40dp corner-full state layer come from
 * ./tokens.json (the single numeric source) and land in the container/icon/
 * stateLayer groups above.
 *
 * ## Where the tables come from
 *
 * Hub `components/checkbox/specs.md` snapshot 2026-05-18, cross-checked
 * against androidx material3 `tokens/CheckboxTokens.kt` VERSION 14_1_0 +
 * `Checkbox.kt`. The hub wins on conflicts; deltas are recorded:
 *
 * - **unselected outline**: on-surface-variant at rest, SWAPPING to
 *   on-surface in hover/focus/pressed. androidx agrees on every outline row.
 * - **pressed state layers are SWAPPED vs hover/focus**: an unchecked press
 *   layers primary (the color the box becomes), a checked press layers
 *   on-surface. androidx colors the ripple with the box color instead
 *   (`CheckboxColors.indicatorColor(state)`); the hub rows win.
 * - **error set**: error outline/container + on-error mark, with the shared
 *   `error.{hover,focus,pressed}.state-layer` rows coloring both sides. No
 *   error+mixed rows exist in either source; mixed resolves through the
 *   SELECTED rows (androidx shares boxColor/borderColor/checkmarkColor with
 *   Indeterminate), so there is no `mixed` group.
 * - **disabled**: on-surface @0.38 (outline unchecked, box checked) with a
 *   SURFACE mark on the checked box. Disabled wins over error — no
 *   disabled+error rows exist; the resolver reads `unselected.disabled` /
 *   `selected.disabled` regardless of `error`.
 *
 * ## Leaf contracts
 *
 * `container.color` and `outline.color` land only in the box View's
 * `backgroundColor`/`borderColor` (nsh animates both), so they are
 * `AnimatedColor`; the mark paints through a Canvas/Icon static color, and
 * the state layers go through `withAlpha`/the ripple, so those stay
 * `StaticColor`. Disabled rows keep `.color` and `.opacity` as separate
 * leaves; the resolver composes them with `withAlpha` at read time.
 */

import type {
  AnimatedColor,
  ComponentDefaults,
  StaticColor,
} from '../../foundation/component-tokens'
import { colorRef as sharedColorRef } from '../../foundation/component-refs'
import { derive } from '../../foundation/component-tokens'
import { withAlpha } from '../../foundation/theme'
import data from './tokens.json'

/** The non-color geometry data in ./tokens.json (the single numeric source). */
interface CheckboxGeometryData {
  container: { size: number, corner: number }
  icon: { size: number }
  stateLayer: { size: number, shape: string }
}

const GEOMETRY = data.geometry as unknown as CheckboxGeometryData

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

/** `md.comp.checkbox.*` — the Checkbox's PUBLIC value contract. */
export interface CheckboxTokenContract {
  container: { width: number, height: number, size: number, shape: number }
  icon: { size: number }
  stateLayer: { size: number, shape: number }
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
 * A reference to one system color role. The shared helper is the
 * implementation; the parameter keeps this family's own role set.
 */
function colorRef(role:
  | 'onSurface'
  | 'onSurfaceVariant'
  | 'primary'
  | 'onPrimary'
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
 * colors per the hub rows (pressed swaps to primary for the plain set; both
 * error rows are error).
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
      // 0.38 dim rides the disabled-container opacity (the pre-migration
      // composite, kept pixel-equal and now built from the same 0.38).
      outline: {
        color: derive(md => withAlpha(md.sys.color.onSurface(), 0.38)),
        width: 2,
      },
      // The disabled mark keeps the enabled icon's primary color at the
      // disabled opacity (painted through the disabled container opacity).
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
      opacity: (md: import('../../foundation/material-theme').BaseTheme) =>
        md.sys.state[STATE_KEY[state]].stateLayerOpacity,
    },
  }
}

/**
 * `md.comp.checkbox.*` — the Checkbox's token definitions, CHECKED against
 * the contract above.
 */
export const CHECKBOX_TOKENS: ComponentDefaults<CheckboxTokenContract> = {
  container: {
    width: GEOMETRY.container.size,
    height: GEOMETRY.container.size,
    size: GEOMETRY.container.size,
    shape: GEOMETRY.container.corner,
  },
  icon: { size: GEOMETRY.icon.size },
  stateLayer: {
    size: GEOMETRY.stateLayer.size,
    // md.comp.checkbox.state-layer.shape = md.sys.shape.corner.full: the
    // circle radius is half the 40dp layer.
    shape: GEOMETRY.stateLayer.size / 2,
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
