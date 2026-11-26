/**
 * MD3 switch: a 52×32 full-round track with a spring-animated handle, icons in
 * both handles, and the hub's per-state track/handle colors.
 *
 * The family is split by layer: `types` (props + resolver state), `geometry` (the value math),
 * `data` (the resolvers over the token tree), `motion` (the two specs), `layout` (pure placement),
 * `model` (signals + the reads they combine with), `gesture` (pointer input) and one file per
 * rendered layer (`state-layer`, `glyph`, `handle`, `track`, `ring`, `host`). This file binds the
 * context, creates the model and is the family's public entry.
 *
 * References:
 * - .agents/skills/material-design/references/components/switch/{specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Switch.kt,tokens/SwitchTokens.kt}
 */

import type { SwitchTokenContract } from './tokens'
import type { SwitchProps } from './types'

import { createRipple } from '../../foundation/ripple'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { SwitchHost } from './host'
import { createSwitchModel } from './model'
import { SWITCH_TOKENS } from './tokens'

export { switchColors } from './data'
export {
  stateLayerCircle,
  switchDragOffset,
  switchDragTarget,
  switchTargetOutset,
  travel,
} from './geometry'
export { switchFocusIndicator } from './layout'
export { switchMotion } from './motion'
export * from './tokens'
export type { SwitchColorState, SwitchProps } from './types'

/** The MD3 switch (see the header). */
export function Switch(props: SwitchProps) {
  const ripple = createRipple()
  /** The Switch's own tokens; the defaults live in the definition (unregistered works). */
  const tokens = useCompTokens<SwitchTokenContract>('switch', SWITCH_TOKENS)
  const md = useMaterialTheme()
  const model = createSwitchModel(props, { tokens, md, ripple })
  return <SwitchHost model={model} />
}
