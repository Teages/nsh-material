/**
 * The Checkbox's public surface types: the props and the colour set a selection/error/interaction
 * state resolves.
 *
 * References:
 * - .agents/skills/material-design/references/components/checkbox/{specs,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Checkbox.kt,ListItem.kt,
 *   InteractiveComponentSize.kt,tokens/CheckboxTokens.kt}
 */

import type { AnimatedColor } from '../../foundation/token/component-tokens'

export interface CheckboxProps {
  /** Whether the box is checked; `"mixed"` renders the indeterminate dash. */
  checked?: boolean | 'mixed'
  /**
   * Called with the next state when pressed: `!checked` for boolean states,
   * `true` when mixed (pressing a mixed box selects all).
   */
  onChange?: (next: boolean) => void
  /** Takes no presses; `error` is ignored while disabled (no disabled+error rows). */
  disabled?: boolean
  /**
   * The hub's error set. A `"mixed"` box resolves through the checked rows, so
   * `error` gives it `error.selected` (no error+mixed group is published).
   */
  error?: boolean
  /**
   * The androidx Expressive rounded-strokes check: `drawCheck` at 2dp with ROUND
   * cap/join on a component-owned Canvas (the mixed dash included). The outline
   * keeps its token border — androidx ignores StrokeJoin on a closed round rect.
   */
  roundedStrokes?: boolean
  /**
   * The visible label: given, the box becomes the 48dp ROW, label included in
   * the press target and in the one accessibility element. Config-level: the
   * layout follows the first mount.
   */
  label?: string
  /** What screen readers read; defaults to `label`, then "Checkbox" (the box draws no text). */
  accessibilityLabel?: string
  /**
   * `accessibilityHint` on the control: what activating it does, or why an
   * `error` box is invalid; omitted there it announces "Invalid".
   */
  accessibilityHint?: string
  /** On the press host (40dp circle, web 48dp border box, or the row when `label` is set). */
  testID?: string
  /** Extra classes for the press host, merged after the component's own. */
  class?: string
  /** Style passthrough for the press host. */
  style?: any
}

/** The interaction a color row resolves for (hover/focus/pressed swap the outline). */
export type CheckboxInteraction = 'rest' | 'hover' | 'focus' | 'pressed'

export interface CheckboxColorState {
  checked?: boolean | 'mixed'
  disabled?: boolean
  error?: boolean
  /** The interaction rows to resolve (ignored while disabled). Defaults to "rest". */
  interaction?: CheckboxInteraction
}

export interface CheckboxColors {
  /** The 18dp box fill (null = transparent — no unselected container token). */
  box: AnimatedColor | null
  /** The box outline color (null = no outline — selected width is 0). */
  outline: AnimatedColor | null
  outlineWidth: number
  /** The check/dash color (a static Canvas color and JS `strokeStyle`). */
  mark: string
  /** The current interaction row's state-layer color, `withAlpha`d on the host. */
  stateLayer: string
  stateLayerOpacity: number
  /** The pressed/ripple row (the hub's swapped pressed rows). */
  pressedLayer: string
  pressedLayerOpacity: number
}
