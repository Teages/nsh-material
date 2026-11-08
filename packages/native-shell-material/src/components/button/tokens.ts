/**
 * The Button family's component tokens (`md.comp.button.*`): the five variant
 * color tables (with their toggle sets) and the five Expressive size rows.
 *
 * References:
 * - .agents/skills/material-design/references/components/buttons/specs.md
 * - .agents/skills/material-3/references/androidx-material3/tokens/BaselineButtonTokens.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   {Filled,FilledTonal,Elevated,Outlined,Text}ButtonTokens.kt
 * - .agents/skills/material-3/references/androidx-material3/ToggleButton.kt
 *
 * The hub wins on conflicts with androidx: the disabled content is on-surface
 * @0.38 (androidx uses on-surface-variant), the text label is primary (androidx
 * uses on-surface-variant), and the outlined border is outline-variant. A
 * selected outlined toggle fills inverse-surface and drops its border. There is
 * no toggle text button (the hub states it), so `toggle.on` is false for text.
 * The hub marks the filled/tonal/elevated hover elevations "no longer part of
 * the design spec", so they are not applied.
 *
 * Override paths:
 *
 *   md.comp.button.<variant>.{container,labelText,icon,outline}.…
 *   md.comp.button.<variant>.disabled.{container,labelText,icon,outline}.…
 *   md.comp.button.<variant>.{hovered,focused,pressed}.stateLayer.{color,opacity}
 *   md.comp.button.<variant>.{hovered,focused,pressed}.{container,labelText,icon}
 *   md.comp.button.<variant>.{selected,unselected}.{container,labelText,icon,
 *                               outline,disabled,…}
 *   md.comp.button.<variant>.toggle.on                       (library switch)
 *   md.comp.button.<size>.container.{height,shape.round,shape.square}
 *   md.comp.button.<size>.selected.container.shape.{round,square}
 *   md.comp.button.<size>.pressed.container.{shape,cornerSize.motion.spring.*}
 *   md.comp.button.<size>.{leadingSpace,trailingSpace,iconLabelSpace,labelText}
 *   md.comp.button.<size>.icon.size / outlined.outline.width
 */

import type { TextStyle } from 'nsh'

import type { ButtonSize, ButtonVariant } from '.'
import type {
  AnimatedColor,
  ComponentDefaults,
  StaticColor,
} from '../../foundation/token/component-tokens'
import type { CornerToken, ElevationLevel, RoleName, SpringToken, TypeRole } from '../../foundation/token/keys'
import type { BaseTheme, ElevationRow, TokenNode } from '../../foundation/token/material-theme'
import { colorRef, elevationRef } from '../../foundation/token/component-refs'
import { derive } from '../../foundation/token/component-tokens'
import { typeStyleFrom } from '../../foundation/token/read'

/** One variant's non-color rows: its elevation set and whether it has a toggle. */
export interface VariantData {
  elevation: {
    rest: ElevationLevel
    focus: ElevationLevel
    pressed: ElevationLevel
    disabled?: ElevationLevel
  }
  /** The hub's hover row, marked "no longer part of the design spec". */
  hoverElevation?: { level: ElevationLevel, status: string }
  hasToggle: boolean
}

/** `md.comp.button.<variant>` — the elevation sets and the toggle switch. */
export const BUTTON_VARIANTS: Record<ButtonVariant, VariantData> = {
  filled: {
    elevation: { rest: 'level0', focus: 'level0', pressed: 'level0' },
    hoverElevation: { level: 'level1', status: 'not applied (hub: no longer part of the spec)' },
    hasToggle: true,
  },
  tonal: {
    elevation: { rest: 'level0', focus: 'level0', pressed: 'level0' },
    hoverElevation: { level: 'level1', status: 'not applied (hub: no longer part of the spec)' },
    hasToggle: true,
  },
  elevated: {
    elevation: {
      rest: 'level1',
      focus: 'level1',
      pressed: 'level1',
      disabled: 'level0',
    },
    hoverElevation: { level: 'level2', status: 'not applied (hub: no longer part of the spec)' },
    hasToggle: true,
  },
  outlined: {
    elevation: { rest: 'level0', focus: 'level0', pressed: 'level0' },
    hasToggle: true,
  },
  // There is no toggle text button (hub specs.md).
  text: {
    elevation: { rest: 'level0', focus: 'level0', pressed: 'level0' },
    hasToggle: false,
  },
}

/** One size row's non-color columns (`md.comp.button.<size>.*`). */
export interface ButtonSizeData {
  height: number
  outlineWidth: number
  typeRole: TypeRole
  iconSize: number
  shapeRound: CornerToken | 'full'
  shapeSquare: CornerToken | 'full'
  leadingSpace: number
  trailingSpace: number
  iconLabelSpace: number
  pressedShape: CornerToken | 'full'
  pressSpring: SpringToken
  selectedShapeRound: CornerToken | 'full'
  selectedShapeSquare: CornerToken | 'full'
}

/** `md.comp.button.<size>` — the five Expressive sizes. */
export const BUTTON_SIZES: Record<ButtonSize, ButtonSizeData> = {
  xs: {
    height: 32,
    outlineWidth: 1,
    typeRole: 'labelLarge',
    iconSize: 20,
    shapeRound: 'full',
    shapeSquare: 'medium',
    leadingSpace: 12,
    trailingSpace: 12,
    iconLabelSpace: 8,
    pressedShape: 'small',
    pressSpring: 'fastSpatial',
    selectedShapeRound: 'medium',
    selectedShapeSquare: 'full',
  },
  sm: {
    height: 40,
    outlineWidth: 1,
    typeRole: 'labelLarge',
    iconSize: 20,
    shapeRound: 'full',
    shapeSquare: 'medium',
    leadingSpace: 16,
    trailingSpace: 16,
    iconLabelSpace: 8,
    pressedShape: 'small',
    pressSpring: 'fastSpatial',
    selectedShapeRound: 'medium',
    selectedShapeSquare: 'full',
  },
  md: {
    height: 56,
    outlineWidth: 1,
    typeRole: 'titleMedium',
    iconSize: 24,
    shapeRound: 'full',
    shapeSquare: 'large',
    leadingSpace: 24,
    trailingSpace: 24,
    iconLabelSpace: 8,
    pressedShape: 'medium',
    pressSpring: 'fastSpatial',
    selectedShapeRound: 'large',
    selectedShapeSquare: 'full',
  },
  lg: {
    height: 96,
    outlineWidth: 2,
    typeRole: 'headlineSmall',
    iconSize: 32,
    shapeRound: 'full',
    shapeSquare: 'extraLarge',
    leadingSpace: 48,
    trailingSpace: 48,
    iconLabelSpace: 12,
    pressedShape: 'large',
    pressSpring: 'fastSpatial',
    selectedShapeRound: 'extraLarge',
    selectedShapeSquare: 'full',
  },
  xl: {
    height: 136,
    outlineWidth: 3,
    typeRole: 'headlineLarge',
    iconSize: 40,
    shapeRound: 'full',
    shapeSquare: 'extraLarge',
    leadingSpace: 64,
    trailingSpace: 64,
    iconLabelSpace: 16,
    pressedShape: 'large',
    pressSpring: 'fastSpatial',
    selectedShapeRound: 'extraLarge',
    selectedShapeSquare: 'full',
  },
}

/**
 * The spec's size row names (`md.comp.button.small`), keyed by the library's
 * public `size` prop. The prop spelling stays (`xs`…`xl`); the TOKEN path
 * follows the hub.
 */
export type ButtonSizeToken = 'xsmall' | 'small' | 'medium' | 'large' | 'xlarge'

/** `size` prop → `md.comp.button.<size>` address. */
export const BUTTON_SIZE_TOKENS: Readonly<Record<ButtonSize, ButtonSizeToken>> = {
  xs: 'xsmall',
  sm: 'small',
  md: 'medium',
  lg: 'large',
  xl: 'xlarge',
}

/**
 * One size row's PUBLIC contract: the spec's LENGTH / SHAPE / TYPOGRAPHY
 * tokens for a button size, as nsh-native values.
 *
 * - `container.height`, the spaces, `icon.size` and `outlined.outline.width`
 *   are point lengths (`LengthValue` → a number in a style).
 * - `container.shape.*` and `pressed.container.shape` are the resolved
 *   `borderRadius` numbers in pt, so the nsh style channel consumes them
 *   directly (a named `md.sys.shape.corner.*` default stays a reference, so a
 *   theme override of the sys corner still reaches the button).
 * - `labelText` is the full nsh `TextStyle` aggregate (`typeStyleFrom(md, role)`).
 * - `pressed.container.cornerSize.motion.spring.*` keeps the SPEC's damping
 *   FRACTION (androidx convention); `springTransition`/`springConfig` convert
 *   it to the channel nsh needs.
 */
export interface ButtonSizeTokenContract {
  readonly container: {
    readonly height: number
    readonly shape: { readonly round: number, readonly square: number }
  }
  readonly selected: {
    readonly container: {
      readonly shape: { readonly round: number, readonly square: number }
    }
  }
  readonly pressed: {
    readonly container: {
      readonly shape: number
      readonly cornerSize: {
        readonly motion: {
          readonly spring: { readonly stiffness: number, readonly damping: number }
        }
      }
    }
  }
  readonly outlined: { readonly outline: { readonly width: number } }
  readonly icon: { readonly size: number }
  readonly iconLabelSpace: number
  readonly leadingSpace: number
  readonly trailingSpace: number
  readonly labelText: TextStyle
}

/**
 * A corner default: `full` is half the row's own container height (the
 * renderer's clamp target), a named corner stays a live `md.sys.shape.corner`
 * reference.
 */
function cornerDefault(
  shape: CornerToken | 'full',
  height: number,
): number | ((md: BaseTheme) => TokenNode<number>) {
  if (shape === 'full')
    return height / 2
  return md => md.sys.shape.corner[shape]
}

/** The `md.comp.button.<size>.*` definition of one size row. */
function sizeTokens(size: ButtonSize): ComponentDefaults<ButtonSizeTokenContract> {
  const s = BUTTON_SIZES[size]
  return {
    container: {
      height: s.height,
      shape: {
        round: cornerDefault(s.shapeRound, s.height),
        square: cornerDefault(s.shapeSquare, s.height),
      },
    },
    selected: {
      container: {
        shape: {
          round: cornerDefault(s.selectedShapeRound, s.height),
          square: cornerDefault(s.selectedShapeSquare, s.height),
        },
      },
    },
    pressed: {
      container: {
        shape: cornerDefault(s.pressedShape, s.height),
        cornerSize: {
          motion: {
            // The hub's pressed-corner spring rows reference
            // `md.sys.motion.spring.fast.spatial` — one live reference (every
            // size row's `pressSpring`).
            spring: {
              stiffness: md => md.sys.motion.spring.fast.spatial.stiffness,
              damping: md => md.sys.motion.spring.fast.spatial.damping,
            },
          },
        },
      },
    },
    outlined: {
      outline: { width: s.outlineWidth },
    },
    icon: { size: s.iconSize },
    iconLabelSpace: s.iconLabelSpace,
    leadingSpace: s.leadingSpace,
    trailingSpace: s.trailingSpace,
    labelText: derive(md => typeStyleFrom(md, s.typeRole)),
  }
}

/**
 * One ENABLED row's PUBLIC contract: the spec's `container.*`, `label-text.*`,
 * `icon.*` and (variants with a border) `outline.*` leaves.
 *
 * `outline` is the family's only ANIMATED leaf: its sole consumer is the
 * View's `borderColor`, which nsh animates, so a theme override may supply an
 * `AnimatedNode`. Every other leaf is `StaticColor`: the container feeds the
 * pre-composited `blend(...)` state-layer backgrounds, and the label/icon
 * colors are read by the Text and the Canvas Icon.
 *
 * `container.elevation` is the whole `md.sys.elevation.level*` row (dp + the
 * nsh `boxShadow` channel), resolved through a live reference so a sys
 * elevation override reaches every button.
 */
export interface ButtonRowContract {
  readonly container: {
    /** `null` = transparent container (outlined/text). */
    readonly color: StaticColor | null
    readonly elevation: ElevationRow
  }
  readonly labelText: { readonly color: StaticColor }
  readonly icon: { readonly color: StaticColor }
  /** `color: null` = the variant has no border in this row. */
  readonly outline: { readonly color: AnimatedColor | null }
}

/**
 * A DISABLED row: the spec splits the color and its `.opacity` into two
 * leaves (`disabled.container.color` + `.opacity`). Composing them is the
 * renderer's job (`withAlpha`), so the token values stay pure design data.
 */
export interface ButtonDisabledContract extends ButtonRowContract {
  readonly container: {
    readonly color: StaticColor | null
    readonly elevation: ElevationRow
    readonly opacity: number
  }
  readonly labelText: { readonly color: StaticColor, readonly opacity: number }
  readonly icon: { readonly color: StaticColor, readonly opacity: number }
}

/**
 * One interaction row (`hovered` / `focused` / `pressed`): the state layer's
 * color and opacity as separate tokens (the hub's shape), plus the state's
 * container elevation.
 */
export interface ButtonInteractionContract {
  readonly stateLayer: { readonly color: StaticColor, readonly opacity: number }
  readonly container: { readonly elevation: ElevationRow }
  readonly labelText: { readonly color: StaticColor }
  readonly icon: { readonly color: StaticColor }
}

/**
 * The enabled state set: the base row plus its three interaction rows. The
 * `selected` / `unselected` toggle sets use the same shape.
 */
export interface ButtonStateSetContract extends ButtonRowContract {
  readonly hovered: ButtonInteractionContract
  readonly focused: ButtonInteractionContract
  readonly pressed: ButtonInteractionContract
}

/**
 * A toggle state set. Its disabled row is built from the set's own border
 * rule, so the outlined SELECTED toggle fills and drops the border (hub
 * `md.comp.button.outlined.selected.disabled.*`) while the other sets reduce
 * to the variant's own disabled row.
 */
export interface ButtonToggleStateContract extends ButtonStateSetContract {
  readonly disabled: ButtonDisabledContract
}

/**
 * One variant's `md.comp.button.<variant>.*` contract: the enabled row, its
 * interactions, the disabled row and the two toggle sets. `toggle.on` is the
 * library's own switch for "this variant has toggle rows" (the hub states
 * there is no toggle text button) — it is not a spec token.
 */
export interface ButtonVariantContract extends ButtonStateSetContract {
  readonly disabled: ButtonDisabledContract
  readonly selected: ButtonToggleStateContract
  readonly unselected: ButtonToggleStateContract
  readonly toggle: { readonly on: boolean }
}

/**
 * `md.comp.button.*` — the Button family's PUBLIC value contract, the single
 * source for the component read (`useCompTokens<ButtonTokenContract>`), the
 * resolver tree (`ComponentTokenTree<ButtonTokenContract>`), the app's
 * `md.comp.button.*` and its overrides. Never derived from `typeof
 * BUTTON_TOKENS`.
 */
export interface ButtonTokenContract {
  filled: ButtonVariantContract
  tonal: ButtonVariantContract
  elevated: ButtonVariantContract
  outlined: ButtonVariantContract
  text: ButtonVariantContract
  xsmall: ButtonSizeTokenContract
  small: ButtonSizeTokenContract
  medium: ButtonSizeTokenContract
  large: ButtonSizeTokenContract
  xlarge: ButtonSizeTokenContract
}

/**
 * The color roles of one row's definition (the design data is the values;
 * this is only the shape the builders share).
 */
interface RowSpec {
  container: RoleName | null
  labelText: RoleName
  icon: RoleName
  stateLayer: RoleName
  outline: RoleName | null
  elevation: ElevationLevel
}

/** The enabled row of an interaction set. */
function row(spec: RowSpec): ComponentDefaults<ButtonRowContract> {
  return {
    container: {
      color: spec.container === null
        ? null
        : colorRef(spec.container),
      elevation: elevationRef(spec.elevation),
    },
    labelText: {
      color: colorRef(spec.labelText),
    },
    icon: {
      color: colorRef(spec.icon),
    },
    outline: {
      color: spec.outline === null
        ? null
        : (md: BaseTheme) => md.sys.color[spec.outline as RoleName],
    },
  }
}

/**
 * The disabled row: on-surface at the spec's 0.10 / 0.38 opacities, keeping
 * the variant's own border and (level0) elevation. `filled` is false for the
 * OUTLINED (unselected) row — the hub lists its `.opacity` 0.1 but no
 * `.container.color`, i.e. the container stays transparent and only the
 * border remains; every other disabled row fills on-surface @0.10.
 */
function disabledRow(
  spec: RowSpec,
  level: ElevationLevel,
  filled = true,
): ComponentDefaults<ButtonDisabledContract> {
  return {
    container: {
      color: filled
        ? colorRef('onSurface')
        : null,
      elevation: elevationRef(level),
      opacity: 0.1,
    },
    labelText: {
      color: colorRef('onSurface'),
      opacity: 0.38,
    },
    icon: {
      color: colorRef('onSurface'),
      opacity: 0.38,
    },
    outline: {
      color: spec.outline === null
        ? null
        : (md: BaseTheme) => md.sys.color[spec.outline as RoleName],
    },
  }
}

/** The hub's state name for an interaction row (`hovered` → `hover`). */
const STATE_KEY = { hovered: 'hover', focused: 'focus', pressed: 'pressed' } as const

/**
 * One interaction row: the state layer is a color + an opacity TOKEN (read
 * from `md.sys.state.<state>.stateLayerOpacity`), so a theme can restyle one
 * state without touching the others.
 */
function interaction(
  spec: RowSpec,
  state: keyof typeof STATE_KEY,
): ComponentDefaults<ButtonInteractionContract> {
  return {
    stateLayer: {
      color: colorRef(spec.stateLayer),
      opacity: md => md.sys.state[STATE_KEY[state]].stateLayerOpacity,
    },
    container: {
      elevation: elevationRef(spec.elevation),
    },
    labelText: {
      color: colorRef(spec.labelText),
    },
    icon: {
      color: colorRef(spec.icon),
    },
  }
}

/**
 * The enabled state set of one row. `hovered` elevation follows the rest
 * level: the hub marks its hovered elevation row "No longer part of the design
 * spec", so the resting depth is used rather than inventing a lift.
 */
function stateSet(
  spec: RowSpec,
  elev: VariantData['elevation'],
): ComponentDefaults<ButtonStateSetContract> {
  return {
    ...row(spec),
    hovered: interaction({ ...spec, elevation: elev.rest }, 'hovered'),
    focused: interaction({ ...spec, elevation: elev.focus }, 'focused'),
    pressed: interaction({ ...spec, elevation: elev.pressed }, 'pressed'),
  }
}

/** The enabled state set of one row for a SPECIFIC variant's elevation set. */
function stateSetFor(
  spec: RowSpec,
  elev: VariantData['elevation'],
): ComponentDefaults<ButtonStateSetContract> {
  return stateSet(spec, elev)
}

/** One variant whose elevation set comes from `BUTTON_VARIANTS[variant]`. */
function variantFor(
  variant: ButtonVariant,
  spec: RowSpec,
  unselected: RowSpec,
  selected: RowSpec,
  outlinedDisabled = true,
): ComponentDefaults<ButtonVariantContract> {
  const elev = BUTTON_VARIANTS[variant].elevation
  return {
    ...stateSetFor(spec, elev),
    disabled: disabledRow(spec, elev.disabled ?? 'level0', outlinedDisabled),
    unselected: toggleSetFor(unselected, elev, outlinedDisabled),
    // A SELECTED outlined toggle fills on-surface when it disables, so its
    // disabled container is always filled.
    selected: toggleSetFor(selected, elev),
    toggle: { on: BUTTON_VARIANTS[variant].hasToggle },
  }
}

/**
 * One toggle set: its enabled/interaction rows plus a disabled row built from
 * the set's own border rule.
 */
function toggleSetFor(
  spec: RowSpec,
  elev: VariantData['elevation'],
  disabledFilled = true,
): ComponentDefaults<ButtonToggleStateContract> {
  return {
    ...stateSetFor(spec, elev),
    disabled: disabledRow(spec, elev.disabled ?? 'level0', disabledFilled),
  }
}

/**
 * The role sets of the five variants, transcribed from the hub color tables
 * (see the header for the source rulings on every divergent row).
 */
const FILLED = {
  container: 'primary',
  labelText: 'onPrimary',
  icon: 'onPrimary',
  stateLayer: 'onPrimary',
  outline: null,
} as const
const FILLED_UNSELECTED = {
  container: 'surfaceContainer',
  labelText: 'onSurfaceVariant',
  icon: 'onSurfaceVariant',
  stateLayer: 'onSurfaceVariant',
  outline: null,
} as const
const TONAL = {
  container: 'secondaryContainer',
  labelText: 'onSecondaryContainer',
  icon: 'onSecondaryContainer',
  stateLayer: 'onSecondaryContainer',
  outline: null,
} as const
const TONAL_SELECTED = {
  container: 'secondary',
  labelText: 'onSecondary',
  icon: 'onSecondary',
  stateLayer: 'onSecondary',
  outline: null,
} as const
const ELEVATED = {
  container: 'surfaceContainerLow',
  labelText: 'primary',
  icon: 'primary',
  stateLayer: 'primary',
  outline: null,
} as const
const ELEVATED_SELECTED = {
  container: 'primary',
  labelText: 'onPrimary',
  icon: 'onPrimary',
  stateLayer: 'onPrimary',
  outline: null,
} as const
const OUTLINED = {
  container: null,
  labelText: 'onSurfaceVariant',
  icon: 'onSurfaceVariant',
  stateLayer: 'onSurfaceVariant',
  outline: 'outlineVariant',
} as const
const OUTLINED_SELECTED = {
  container: 'inverseSurface',
  labelText: 'inverseOnSurface',
  icon: 'inverseOnSurface',
  stateLayer: 'inverseOnSurface',
  outline: null,
} as const
const TEXT = {
  container: null,
  labelText: 'primary',
  icon: 'primary',
  stateLayer: 'primary',
  outline: null,
} as const

/**
 * `md.comp.button.*` — the Button family's token definitions, CHECKED
 * against the contract above (a wrong or missing default is a compile
 * error; the public type never comes from `typeof BUTTON_TOKENS`).
 */
export const BUTTON_TOKENS: ComponentDefaults<ButtonTokenContract> = {
  xsmall: sizeTokens('xs'),
  small: sizeTokens('sm'),
  medium: sizeTokens('md'),
  large: sizeTokens('lg'),
  xlarge: sizeTokens('xl'),
  filled: variantFor(
    'filled',
    { ...FILLED, elevation: 'level0' },
    { ...FILLED_UNSELECTED, elevation: 'level0' },
    { ...FILLED, elevation: 'level0' },
  ),
  tonal: variantFor(
    'tonal',
    { ...TONAL, elevation: 'level0' },
    { ...TONAL, elevation: 'level0' },
    { ...TONAL_SELECTED, elevation: 'level0' },
  ),
  elevated: variantFor(
    'elevated',
    { ...ELEVATED, elevation: 'level1' },
    { ...ELEVATED, elevation: 'level1' },
    { ...ELEVATED_SELECTED, elevation: 'level1' },
  ),
  outlined: variantFor(
    'outlined',
    { ...OUTLINED, elevation: 'level0' },
    { ...OUTLINED, elevation: 'level0' },
    { ...OUTLINED_SELECTED, elevation: 'level0' },
    false, // outlined disabled: transparent container, border remains
  ),
  // The hub: "There is no toggle text button". The rows exist so the tree's
  // shape is uniform; `toggle.on` is false, so they are never read.
  text: variantFor(
    'text',
    { ...TEXT, elevation: 'level0' },
    { ...TEXT, elevation: 'level0' },
    { ...TEXT, elevation: 'level0' },
  ),
}
