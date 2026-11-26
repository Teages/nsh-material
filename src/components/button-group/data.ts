/**
 * Button Group's pure resolvers over `md.comp.buttonGroup.*`: one segment's per-state colours and
 * one size set's geometry (the hub's token rows plus the button sets' content metrics).
 *
 * References:
 * - .agents/skills/material-design/references/components/button-groups/specs.md
 * - .agents/skills/material-design/references/components/buttons/specs.md
 * - .agents/skills/material-design/references/components/segmented-buttons/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/ButtonGroup.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {ButtonGroupSmall,ConnectedButtonGroupSmall,OutlinedSegmentedButton}Tokens.kt
 */

import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { CornerToken, TypeRole } from '../../foundation/token/keys'
import type { ButtonGroupTokenContract } from './tokens'
import type { ButtonGroupSize } from './types'
import { BUTTON_GROUP_SIZE_TOKENS } from './tokens'

/** One size set's segment content metrics. */
export interface ButtonGroupContentMetrics {
  leadingSpace: number
  trailingSpace: number
  iconLabelSpace: number
  iconSize: number
  typeRole: TypeRole
  minSegmentWidth: number
  /** The square form's `md.sys.shape.corner.*` role. */
  squareCorner: CornerToken
}

/**
 * The segment content metrics, from the button sets the page defers to
 * (`md.comp.button.<size>` — cross-set values, so renderer constants). The XS/S
 * rows keep the button sets' larger inner padding and 48dp minimum.
 */
const CONTENT = {
  xs: {
    leadingSpace: 12,
    trailingSpace: 12,
    iconLabelSpace: 4,
    iconSize: 20,
    typeRole: 'labelLarge',
    minSegmentWidth: 48,
    squareCorner: 'medium',
  },
  sm: {
    leadingSpace: 16,
    trailingSpace: 16,
    iconLabelSpace: 8,
    iconSize: 20,
    typeRole: 'labelLarge',
    minSegmentWidth: 48,
    squareCorner: 'medium',
  },
  md: {
    leadingSpace: 24,
    trailingSpace: 24,
    iconLabelSpace: 8,
    iconSize: 24,
    typeRole: 'titleMedium',
    // The hub names a 48dp minimum for XS/S only; md takes androidx's
    // ButtonDefaults.MinWidth (58dp).
    minSegmentWidth: 58,
    squareCorner: 'large',
  },
  lg: {
    leadingSpace: 48,
    trailingSpace: 48,
    iconLabelSpace: 12,
    iconSize: 32,
    typeRole: 'headlineSmall',
    minSegmentWidth: 58,
    squareCorner: 'extraLarge',
  },
  xl: {
    leadingSpace: 64,
    trailingSpace: 64,
    iconLabelSpace: 16,
    iconSize: 40,
    typeRole: 'headlineLarge',
    minSegmentWidth: 58,
    squareCorner: 'extraLarge',
  },
} as const satisfies Record<ButtonGroupSize, ButtonGroupContentMetrics>

/** One size set's resolved geometry: the token rows plus the content metrics. */
export interface ButtonGroupSizeGeometry extends ButtonGroupContentMetrics {
  /** `container.height` of the variant's set. */
  height: number
  /** `betweenSpace` of the variant's set. */
  betweenSpace: number
  /** `container.shape` (round = `corner.full` pre-resolved to height / 2). */
  outerCorner: number
  /** `inner-corner.corner-size`. */
  innerCorner: number
  /** `pressed.inner-corner.corner-size`. */
  pressedInnerCorner: number
  /** `selected.inner-corner.corner-size`. */
  selectedInnerCorner: number
  /** `pressed.item.width.multiplier` (the spec's 15%, as a ratio). */
  widthMultiplier: number
  /** `pressed.item.width.motion.spring`. */
  pressSpring: { stiffness: number, damping: number }
}

/**
 * The geometry of one size set: the connected rows always (the silhouette's
 * corners), the standard ones for the press model, and the content metrics.
 */
export function buttonGroupSize(
  size: ButtonGroupSize,
  isStandard: boolean,
  tokens: ComponentTokenTree<ButtonGroupTokenContract>,
): ButtonGroupSizeGeometry {
  const key = BUTTON_GROUP_SIZE_TOKENS[size]
  const connected = tokens.connected[key]
  const standard = tokens.standard[key]
  return {
    height: isStandard
      ? standard.container.height()
      : connected.container.height(),
    betweenSpace: isStandard
      ? standard.betweenSpace()
      : connected.betweenSpace(),
    outerCorner: connected.container.shape(),
    innerCorner: connected.innerCorner.cornerSize(),
    pressedInnerCorner: connected.pressed.innerCorner.cornerSize(),
    selectedInnerCorner: connected.selected.innerCorner.cornerSize(),
    widthMultiplier: standard.pressed.item.width.multiplier(),
    pressSpring: {
      stiffness: standard.pressed.item.width.motion.spring.stiffness(),
      damping: standard.pressed.item.width.motion.spring.damping(),
    },
    ...CONTENT[size],
  }
}

/**
 * The colors of one segment for a selection/disabled state, read from
 * `md.comp.buttonGroup.*` — null = transparent.
 */
export function buttonGroupColors(
  state: {
    selected?: boolean
    disabled?: boolean
  },
  tokens: ComponentTokenTree<ButtonGroupTokenContract>,
): {
  container: string | null
  outline: string | null
  labelText: string
  icon: string
  stateLayer: string
} {
  const enabled = state.selected ? tokens.selected : tokens.unselected
  if (state.disabled) {
    return {
      container: enabled.disabled.container(),
      outline: enabled.disabled.outline(),
      labelText: enabled.disabled.labelText.color(),
      icon: enabled.disabled.icon.color(),
      // Unused while disabled; reported for completeness.
      stateLayer: enabled.stateLayer(),
    }
  }
  return {
    container: enabled.container(),
    outline: enabled.outline(),
    labelText: enabled.labelText.color(),
    icon: enabled.icon.color(),
    stateLayer: enabled.stateLayer(),
  }
}
