/**
 * `md.comp.checkbox.*`'s contract: one row per state, the four selection sets and the error set.
 *
 * References:
 * - .agents/skills/material-design/references/components/checkbox/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/Checkbox.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/CheckboxTokens.kt
 */

import type {
  AnimatedColor,
  StaticColor,
} from '../../foundation/token/component-tokens'

export interface CheckboxRowTokenContract {
  container: { color: AnimatedColor | null }
  outline: { color: AnimatedColor | null, width: number }
  icon: { color: StaticColor }
}

/** One interaction row: the enabled slots plus the split state-layer color/opacity. */
export interface CheckboxStateTokenContract extends CheckboxRowTokenContract {
  stateLayer: { color: StaticColor, opacity: number }
}

/** A disabled row: both channels the hub splits into color + opacity. */
export interface CheckboxDisabledTokenContract {
  /**
   * Static: the resolver composes it with `.opacity` via `withAlpha`, since a
   * native box node cannot pass the composite through.
   */
  container: { color: StaticColor | null, opacity: number }
  outline: { color: AnimatedColor | null, width: number }
  icon: { color: StaticColor, opacity: number }
}

/** A selection set: the rest row, the three interaction rows and the disabled row. */
export interface CheckboxSetTokenContract extends CheckboxRowTokenContract {
  hover: CheckboxStateTokenContract
  focus: CheckboxStateTokenContract
  pressed: CheckboxStateTokenContract
  disabled: CheckboxDisabledTokenContract
}

/**
 * The error sets: the enabled shape only — the disabled rows live in the
 * selection sets (disabled wins over error).
 */
export type CheckboxErrorSetTokenContract = Omit<CheckboxSetTokenContract, 'disabled'>

/** specs.md Focused › Focus indicator; a `null` thickness/offset draws no ring. */
export interface CheckboxFocusIndicatorTokenContract {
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
