/**
 * The Card family's component tokens: one namespace per hub set (`md.comp.filled-card` → `filledCard`).
 *
 * References:
 * - .agents/skills/material-design/references/components/cards/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Filled,Elevated,Outlined}CardTokens.kt
 *
 * NOTE: the hub table is authoritative (`material-implementation` SKILL.md §Precedence). The
 * filled card's `disabled.container.color` is `on-surface` @ 0.38 in specs.md, whereas AndroidX
 * `FilledCardTokens.DisabledContainerColor` is `surface-variant`; this table follows the hub.
 * NOTE: AndroidX also lowers card content to `on-surface` @ 0.38 (`CardDefaults.disabledContentColor`);
 * nsh has no content-color inheritance, so Card dims the content subtree itself (`index.tsx`).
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

/** `md.comp.<variant>Card.focus.indicator.*`; a `null` thickness/offset draws no ring. */
export interface CardFocusIndicatorTokenContract {
  /** Static: the native outline color slot. */
  readonly color: StaticColor
  readonly thickness: number | null
  readonly outline: { readonly offset: number | null }
}

/** One card set's public contract (`md.comp.<variant>Card.*`); `null` colors keep the enabled row. */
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
    color: 'onSurface',
    outline: null,
  }),
  outlined: variantTokens('outlined', 'surface', {
    color: null,
    outline: 'outline',
  }),
}
