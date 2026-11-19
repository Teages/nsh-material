/**
 * MD3 tri-state Checkbox: an 18dp box in the 40dp state-layer circle, or the
 * 48dp labelled row; boolean and `"mixed"` states, an error set, and the
 * androidx Expressive rounded-strokes check.
 *
 * The family is split by layer: `types` (props + colour types), `geometry` (the check polyline and
 * the web hit frame), `layout` (pure placement math), `data` (the token resolvers), `motion` (the
 * two springs), `model` (signals + the reads they combine with), `gesture` (pointer input), `ink`
 * (the non-Android press ink) and one file per rendered layer (`mark`, `box`, `row`, `host`). This
 * file binds the context, chooses the row or the host, and is the family's public entry.
 *
 * References:
 * - .agents/skills/material-design/references/components/checkbox/{specs,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/{Checkbox.kt,ListItem.kt,
 *   InteractiveComponentSize.kt,tokens/CheckboxTokens.kt}
 */

import type { CheckboxTokenContract } from './tokens'
import type { CheckboxProps } from './types'
import { createMotion } from 'nsh'
import { createRipple } from '../../foundation/ripple'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { CheckboxHost } from './host'
import { createCheckboxModel } from './model'
import { CheckboxRow } from './row'
import { CHECKBOX_TOKENS } from './tokens'

export { checkboxColors } from './data'
export { CHECKBOX_ROUNDED_STROKES, checkmarkPath } from './geometry'
export { checkboxMotion } from './motion'
export * from './tokens'
export type { CheckboxColors, CheckboxColorState, CheckboxInteraction, CheckboxProps } from './types'

/** The MD3 tri-state checkbox (see the header). */
export function Checkbox(props: CheckboxProps) {
  const ripple = createRipple()
  const pop = createMotion()
  /** The Checkbox's own tokens; the defaults live in the definition (unregistered works). */
  const tokens = useCompTokens<CheckboxTokenContract>('checkbox', CHECKBOX_TOKENS)
  const md = useMaterialTheme()
  const model = createCheckboxModel(props, { tokens, md, ripple, pop })

  // ── The Material checkbox ROW (`label` given) ────────────────────────
  // NOTE: the layout is config-level (`props.label`: "the layout follows the first mount"), so the
  // row/host choice is a body-level branch — an `<If>` would let a later label swap the layout.
  if (props.label)
    return <CheckboxRow model={model} />
  return <CheckboxHost model={model} />
}
