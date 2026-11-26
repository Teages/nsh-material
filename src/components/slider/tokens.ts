/**
 * The Slider's component tokens: `md.comp.slider` plus the five Expressive size sets as children.
 *
 * References:
 * - .agents/skills/material-design/references/components/sliders/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Slider.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/SliderTokens.kt
 *
 * NOTE: the rows the hub marks deprecated are never applied — the tick-mark and label-container
 * generations, the state-layer generation, `track.elevation`, `handle.elevation`/`shadow-color`,
 * `with-overlap.handle.outline.*`, the deprecated stop aliases and `hover`/`focus.handle.color`.
 * NOTE: `stopIndicator.colorSelected` duplicates `active.stopIndicator.container.color`, and
 * `active.handle.padding` / `stopIndicator.trailingSpace` reach no renderer — published for
 * override completeness only.
 */

/** The registration key IS the override address (`md.comp.slider.*`). */
export const SLIDER_TOKEN_NAME = 'slider'

export * from './tokens-contract'
export { SLIDER_TOKENS } from './tokens-tree'
