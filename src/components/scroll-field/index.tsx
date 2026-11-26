/**
 * MD3 Expressive wrapping wheel picker.
 *
 * The family is split by layer: `types` (props + the imperative handle), `geometry`/`layout` (pure
 * value and placement math), `data` (resolvers over the token tree), `wheel` (the index machine and
 * its spring), `model` (signals + the reads they combine with), `gesture`/`keys` (pointer and
 * keyboard input), `a11y` (the spoken value text) and one file per rendered layer (`field`, `row`).
 * This file binds the context, composes those layers and owns the imperative handle.
 *
 * References:
 * - .agents/skills/material-implementation/source/androidx-material3/ScrollField.kt
 * - .agents/skills/material-implementation/source/androidx-material3/Ripple.kt
 * NOTE: m3.material.io has no scroll-field page.
 */

import type { ScrollFieldTokenContract } from './tokens'
import type { ScrollFieldHandle, ScrollFieldProps } from './types'

import { cleanup, effect } from 'nsh'
import { createRipple } from '../../foundation/ripple'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { ScrollFieldField } from './field'
import { createScrollFieldGesture } from './gesture'
import { bindScrollFieldKeys, createScrollFieldSteppers } from './keys'
import { createScrollFieldModel } from './model'
import { SCROLL_FIELD_TOKEN_NAME, SCROLL_FIELD_TOKENS } from './tokens'
import { createScrollFieldWheel } from './wheel'

export { scrollFieldValueText } from './a11y'
export { scrollFieldColors } from './data'
export {
  normalizeScrollFieldIndex,
  scrollFieldIndexAfterDrag,
  scrollFieldVisibleOffsets,
} from './geometry'
export { scrollFieldRowTop } from './layout'
export * from './tokens'
export type { ScrollFieldHandle, ScrollFieldProps } from './types'

/** Renders a wrapping wheel of selectable options. */
export function ScrollField(props: ScrollFieldProps) {
  // nsh looks a context up once: bind the tokens and the theme in the body (the defaults keep it rendering).
  const md = useMaterialTheme()
  const tokens = useCompTokens<ScrollFieldTokenContract>(
    SCROLL_FIELD_TOKEN_NAME,
    SCROLL_FIELD_TOKENS,
  )
  const ripple = createRipple()
  const model = createScrollFieldModel(props, { tokens, md, ripple })
  const wheel = createScrollFieldWheel(model, md)
  const gesture = createScrollFieldGesture(model, wheel)
  const steppers = createScrollFieldSteppers(model, wheel)

  bindScrollFieldKeys(model, steppers)

  // The committed option, the row the wheel travels to, and its two requests.
  const handle: ScrollFieldHandle = {
    selectedOption: model.index,
    targetOption: () => model.targetOption(),
    scrollToOption: wheel.scrollToOption,
    animateScrollToOption: wheel.animateScrollToOption,
  }
  effect(() => {
    const ref = props.handleRef
    if (ref === undefined)
      return
    ref(handle)
    cleanup(() => ref(undefined))
  })

  return (
    <ScrollFieldField
      model={model}
      gesture={gesture}
      wheel={wheel}
      steppers={steppers}
    />
  )
}
