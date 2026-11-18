/**
 * The Card family's component tokens: one namespace per hub set
 * (`md.comp.filled-card` → `filledCard`, see CARD_TOKEN_NAMES).
 *
 * References:
 * - .agents/skills/material-design/references/components/cards/specs.md
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   {Filled,Elevated,Outlined}CardTokens.kt
 *
 * Override paths:
 *
 *   md.comp.<variant>Card.container.{color,elevation,shape}
 *   md.comp.<variant>Card.outline.{color,width}
 *   md.comp.<variant>Card.{hover,focus,pressed}.stateLayer.{color,opacity}
 *   md.comp.<variant>Card.{hover,focus,pressed}.container.elevation
 *   md.comp.<variant>Card.{hover,focus,pressed}.outline.color
 *   md.comp.<variant>Card.focus.indicator.{color,thickness,outline.offset}
 *   md.comp.<variant>Card.disabled.container.{color,elevation,opacity}
 *   md.comp.<variant>Card.disabled.outline.{color,opacity}
 */

import type { AnimatedColor, ComponentDefaults, StaticColor } from '../../foundation/token/component-tokens'
import type { RoleName } from '../../foundation/token/keys'
import type { ElevationRow } from '../../foundation/token/material-theme'
import { colorRef, elevationRef } from '../../foundation/token/component-refs'

/** One interaction row of a card set (`hover` / `focus` / `pressed`). */
export interface CardStateTokenContract {
  stateLayer: { color: StaticColor, opacity: number }
  container: { elevation: ElevationRow }
  outline: { color: AnimatedColor | null }
}

/**
 * `md.comp.<variant>Card.focus.indicator.*` — the keyboard ring outside the
 * container. Thickness and offset reference the sys rows (null until a theme
 * assigns them); the renderer falls back to the specs.md 3dp / 2dp values.
 */
export interface CardFocusIndicatorTokenContract {
  /** Static: the native outline color slot. */
  readonly color: StaticColor
  readonly thickness: number | null
  readonly outline: { readonly offset: number | null }
}

/**
 * One card set's public contract (`md.comp.<variant>Card.*`).
 *
 * `container.color`/`stateLayer.color` stay `StaticColor` because the card
 * composes them with `blend`/`withAlpha`; `outline.color` only lands in View
 * `borderColor`, so it may be animated. `disabled.container.color: null`
 * keeps the enabled container.
 */
export interface CardVariantTokenContract {
  container: { color: StaticColor, elevation: ElevationRow, shape: number }
  outline: { color: AnimatedColor | null, width: number }
  hover: CardStateTokenContract
  focus: CardStateTokenContract & { indicator: CardFocusIndicatorTokenContract }
  pressed: CardStateTokenContract
  disabled: {
    container: { color: StaticColor | null, elevation: ElevationRow, opacity: number }
    outline: { color: AnimatedColor | null, opacity: number }
  }
}

/** `md.comp.{filled,elevated,outlined}Card.*` — one contract per hub set. */
export interface CardTokenContract {
  elevated: CardVariantTokenContract
  filled: CardVariantTokenContract
  outlined: CardVariantTokenContract
}

const VARIANTS = {
  elevated: {
    elevation: {
      rest: 'level1',
      hover: 'level2',
      focus: 'level1',
      pressed: 'level1',
      disabled: 'level1',
    },
    outlineWidth: 0,
  },
  filled: {
    elevation: {
      rest: 'level0',
      hover: 'level1',
      focus: 'level0',
      pressed: 'level0',
      disabled: 'level0',
    },
    outlineWidth: 0,
  },
  outlined: {
    elevation: {
      rest: 'level0',
      hover: 'level1',
      focus: 'level0',
      pressed: 'level0',
      disabled: 'level0',
    },
    outlineWidth: 1,
  },
} as const

export const CARD_TOKEN_NAMES = {
  elevated: 'elevatedCard',
  filled: 'filledCard',
  outlined: 'outlinedCard',
} as const

function variantTokens(
  variant: keyof CardTokenContract,
  containerRole: RoleName,
  disabled: { color: RoleName | null, outline: RoleName | null },
): ComponentDefaults<CardVariantTokenContract> {
  const v = VARIANTS[variant]
  const state = (
    kind: 'hover' | 'focus' | 'pressed',
    outline: RoleName | null,
  ): ComponentDefaults<CardStateTokenContract> => ({
    stateLayer: {
      color: colorRef('onSurface'),
      opacity: md => md.sys.state[kind].stateLayerOpacity,
    },
    container: {
      elevation: elevationRef(v.elevation[kind]),
    },
    outline: {
      color: outline === null
        ? null
        : colorRef(outline),
    },
  })
  return {
    container: {
      color: colorRef(containerRole),
      elevation: elevationRef(v.elevation.rest),
      shape: md => md.sys.shape.corner.medium,
    },
    outline: {
      color: variant === 'outlined'
        ? colorRef('outlineVariant')
        : null,
      width: v.outlineWidth,
    },
    hover: state('hover', variant === 'outlined'
      ? 'outlineVariant'
      : null),
    focus: {
      ...state('focus', variant === 'outlined'
        ? 'onSurface'
        : null),
      indicator: {
        color: colorRef('secondary'),
        thickness: md => md.sys.state.focusIndicator.thickness,
        outline: {
          offset: md => md.sys.state.focusIndicator.outerOffset,
        },
      },
    },
    pressed: state('pressed', variant === 'outlined'
      ? 'outlineVariant'
      : null),
    disabled: {
      container: {
        color: disabled.color === null
          ? null
          : colorRef(disabled.color),
        elevation: elevationRef(v.elevation.disabled),
        opacity: 0.38,
      },
      outline: {
        color: disabled.outline === null
          ? null
          : colorRef(disabled.outline),
        opacity: disabled.outline === null
          ? 0
          : 0.12,
      },
    },
  }
}

export const CARD_TOKENS: ComponentDefaults<CardTokenContract> = {
  elevated: variantTokens('elevated', 'surfaceContainerLow', {
    color: 'surface',
    outline: null,
  }),
  filled: variantTokens('filled', 'surfaceContainerHighest', {
    color: 'surfaceVariant',
    outline: null,
  }),
  outlined: variantTokens('outlined', 'surface', {
    color: null,
    outline: 'outline',
  }),
}
