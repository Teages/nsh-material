/**
 * `md.comp.chips.*`: the M3 Expressive chips set's token contract — the rows the expressive
 * filter and input chips share ("Two expressive variants: filter and input", overview.md).
 *
 * References:
 * - .agents/skills/material-design/references/components/chips/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-design/tokens/data/chips.json (`md.comp.chips`, 58 rows)
 * - .agents/skills/material-implementation/source/androidx-material3/Chip.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Assist,Filter,Input,Suggestion}ChipTokens.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/ChipsTokens.kt
 *
 * NOTE: the set is NOT self-sufficient, and that is by design. It publishes the rows the
 * expressive update changed plus the shared selection rows; where it has none (the focus outline
 * colour, the elevated selected container, every focus/pressed elevation, the per-state label
 * and icon colours), an expressive chip keeps reading its own baseline set (`filterChip` /
 * `inputChip`). Which rows the renderer reads today is `./tokens-expressive-values.ts`'s NOTE.
 * NOTE (nsh adaptation), two row names: a token node is either a value or a group, and
 * `pressed.container.shape` IS the corner, so the hub's composite `pressed.container.shape.motion`
 * is spelled `pressed.container.shapeMotion` here (its `stiffness`/`damping` fields keep the
 * hub's own); and `focused.indicator.offset` nests as `outline.offset`, the shape the four
 * baseline sets' shared focus-indicator contract already gives the same sys row.
 */

import type { StaticColor } from '../../foundation/token/component-tokens'
import type { CornerToken, SpringSpec } from '../../foundation/token/keys'
import type { ElevationRow } from '../../foundation/token/material-theme'
import type {
  ChipDisabledColorTokenContract,
  ChipFocusIndicatorTokenContract,
  ChipLabelTextTokenContract,
  ChipOutlineTokenContract,
} from './tokens-common'

/** `md.comp.chips.*` — the M3 Expressive chips set's PUBLIC value contract. */
export interface ExpressiveChipTokenContract {
  /** `container.{height,elevation}`: the 32dp frame and its rest elevation. */
  readonly container: {
    readonly height: number
    readonly elevation: ElevationRow
  }
  /** `padding.vertical` (with the label's 20dp line: the 32dp default height). */
  readonly padding: { readonly vertical: number }
  /** `gap.horizontal`: the space between the chip's elements (4dp; the baseline sets' 8dp). */
  readonly gap: { readonly horizontal: number }
  /** The filter chip's own rows: its bare edge paddings and its elevated form. */
  readonly filter: {
    readonly padding: { readonly leading: number, readonly trailing: number }
    readonly elevated: {
      readonly container: { readonly elevation: ElevationRow }
      readonly unselected: {
        readonly container: { readonly color: StaticColor }
        readonly outline: { readonly width: number }
      }
      readonly hovered: { readonly container: { readonly elevation: ElevationRow } }
    }
  }
  /** The input chip's own rows: its bare edge paddings and the avatar (people chip) form. */
  readonly input: {
    readonly padding: { readonly leading: number, readonly trailing: number }
    readonly withAvatar: {
      readonly padding: { readonly leading: number }
      /** `input.with-avatar.unselected.container.shape`: the people chip rests fully rounded. */
      readonly unselected: { readonly container: { readonly shape: CornerToken | 'full' } }
    }
  }
  readonly withLeadingIcon: { readonly padding: { readonly leading: number } }
  readonly withTrailingIcon: { readonly padding: { readonly trailing: number } }
  readonly leadingIcon: { readonly size: number }
  readonly trailingIcon: { readonly size: number }
  /** `avatar.{shape,size}`: the 24dp circular slot itself. */
  readonly avatar: {
    readonly shape: CornerToken | 'full'
    readonly size: number
  }
  /** `label-text.type` (label-large). */
  readonly labelText: ChipLabelTextTokenContract
  /** The unselected chip: its corner, outline, content colours and state layer. */
  readonly unselected: {
    /** `unselected.container.shape`: 12dp. */
    readonly container: { readonly shape: CornerToken | 'full' }
    /** `unselected.outline.{color,width}`. */
    readonly outline: ChipOutlineTokenContract
    readonly labelText: { readonly color: StaticColor }
    /** `unselected.leading-icon.color`: on surface variant, where the baseline says primary. */
    readonly leadingIcon: { readonly color: StaticColor }
    readonly trailingIcon: { readonly color: StaticColor }
    readonly stateLayer: { readonly color: StaticColor }
    /** `unselected.disabled.outline.{color,opacity}`. */
    readonly disabled: { readonly outline: ChipDisabledColorTokenContract }
  }
  /** The selected chip: fully rounded, the secondary container. */
  readonly selected: {
    /** `selected.container.shape`: fully rounded. */
    readonly container: {
      readonly shape: CornerToken | 'full'
      readonly color: StaticColor
    }
    readonly outline: { readonly width: number }
    readonly labelText: { readonly color: StaticColor }
    readonly leadingIcon: { readonly color: StaticColor }
    readonly trailingIcon: { readonly color: StaticColor }
    readonly stateLayer: { readonly color: StaticColor }
    /** `selected.disabled.container.{color,opacity}`. */
    readonly disabled: { readonly container: ChipDisabledColorTokenContract }
  }
  /** `state-layer.opacity`: the REST row (0 — no layer at rest). */
  readonly stateLayer: { readonly opacity: number }
  readonly disabled: {
    readonly labelText: ChipDisabledColorTokenContract
    readonly leadingIcon: ChipDisabledColorTokenContract
    readonly trailingIcon: ChipDisabledColorTokenContract
    readonly avatar: { readonly opacity: number }
  }
  readonly hovered: {
    readonly stateLayer: { readonly opacity: number }
    readonly container: { readonly elevation: ElevationRow }
  }
  /** `focused.{state-layer.opacity,indicator.*}`: the 3dp ring 2dp outside the container. */
  readonly focused: {
    readonly stateLayer: { readonly opacity: number }
    readonly indicator: ChipFocusIndicatorTokenContract
  }
  readonly pressed: {
    readonly container: {
      /** `pressed.container.shape`: 8dp. */
      readonly shape: CornerToken | 'full'
      /**
       * `pressed.container.shape.motion` (see the nsh adaptation in the header): the STANDARD
       * scheme's fast spatial spring (damping 0.9, stiffness 1400).
       */
      readonly shapeMotion: SpringSpec
    }
    readonly stateLayer: { readonly opacity: number }
  }
  readonly dragged: {
    readonly stateLayer: { readonly opacity: number }
    readonly container: { readonly elevation: ElevationRow }
  }
}

/** The registration key IS the override address: `md.comp.chips.*`. */
export const EXPRESSIVE_CHIP_TOKEN_NAME = 'chips'
