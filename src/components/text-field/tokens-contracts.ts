/**
 * The TextField family's token contracts: one hub typography row, the label/input/supporting/icon
 * rows, the density pair and both `md.comp.*` namespace trees.
 *
 * References:
 * - .agents/skills/material-design/references/components/text-fields/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {TextField,OutlinedTextField}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Filled,Outlined}TextFieldTokens.kt
 */

import type { TextStyle } from 'nsh'
import type { AnimatedColor, StaticColor } from '../../foundation/token/component-tokens'
import type { CornerToken } from '../../foundation/token/keys'

/** One hub typography row: the five columns plus the derived `type` aggregate. */
export interface TextFieldTypeTokenContract {
  /** `null` = no published family (host default face). */
  readonly font: string | null
  readonly size: number
  readonly lineHeight: number
  readonly tracking: number
  readonly weight: NonNullable<TextStyle['fontWeight']>
  readonly type: TextStyle
}

/** The hub's `label-text.*` row plus the `populated` size/line-height pair. */
export interface TextFieldLabelTextTokenContract extends TextFieldTypeTokenContract {
  readonly color: AnimatedColor
  readonly populated: { readonly lineHeight: number, readonly size: number }
}

/** The hub's `input-text.*` row plus the prefix/suffix/placeholder sub-rows. */
export interface TextFieldInputTextTokenContract extends TextFieldTypeTokenContract {
  readonly color: AnimatedColor
  readonly prefix: { readonly color: AnimatedColor }
  readonly suffix: { readonly color: AnimatedColor }
  readonly placeholder: { readonly color: StaticColor }
}

/** The hub's `supporting-text.*` row. */
export interface TextFieldSupportingTextTokenContract extends TextFieldTypeTokenContract {
  readonly color: AnimatedColor
}

export interface TextFieldIconTokenContract {
  readonly color: StaticColor
  readonly size: number
}

/**
 * NOTE: guidelines.md §Density publishes no numeric row; androidx's sample documents it as a
 * smaller content padding (TextField.kt:133-135) — 48dp target, 4dp vertical padding.
 */
export interface TextFieldDensityTokenContract {
  readonly dense: {
    readonly containerHeight: number
    readonly verticalPadding: number
  }
}

/** One disabled color + opacity pair; the renderer composes them with `withAlpha`. */
export interface TextFieldDisabledColorTokenContract {
  readonly color: StaticColor
  readonly opacity: number
}

export interface FilledActiveIndicatorTokenContract {
  readonly height: number
  readonly color: AnimatedColor
}

/** `md.comp.filledTextField.*` — the Filled text field's public value contract. */
export interface FilledTextFieldTokenContract {
  readonly container: {
    readonly color: StaticColor
    readonly height: number
    readonly shape: CornerToken
  }
  readonly density: TextFieldDensityTokenContract
  readonly labelText: TextFieldLabelTextTokenContract
  readonly leadingIcon: TextFieldIconTokenContract
  readonly trailingIcon: TextFieldIconTokenContract
  readonly activeIndicator: FilledActiveIndicatorTokenContract
  readonly supportingText: TextFieldSupportingTextTokenContract
  readonly inputText: TextFieldInputTextTokenContract
  readonly caret: { readonly color: StaticColor }
  readonly disabled: {
    readonly container: TextFieldDisabledColorTokenContract
    readonly labelText: TextFieldDisabledColorTokenContract
    readonly leadingIcon: TextFieldDisabledColorTokenContract
    readonly trailingIcon: TextFieldDisabledColorTokenContract
    readonly supportingText: TextFieldDisabledColorTokenContract
    readonly inputText: TextFieldDisabledColorTokenContract
    readonly activeIndicator: {
      readonly height: number
      readonly color: StaticColor
      readonly opacity: number
    }
  }
  readonly hover: {
    readonly labelText: { readonly color: AnimatedColor }
    readonly stateLayer: { readonly color: StaticColor, readonly opacity: number }
    readonly leadingIcon: { readonly color: StaticColor }
    readonly trailingIcon: { readonly color: StaticColor }
    readonly inputText: { readonly color: AnimatedColor }
    readonly supportingText: { readonly color: AnimatedColor }
    readonly activeIndicator: FilledActiveIndicatorTokenContract
  }
  readonly focus: {
    readonly labelText: { readonly color: AnimatedColor }
    readonly leadingIcon: { readonly color: StaticColor }
    readonly trailingIcon: { readonly color: StaticColor }
    readonly inputText: { readonly color: AnimatedColor }
    readonly supportingText: { readonly color: AnimatedColor }
    readonly activeIndicator: FilledActiveIndicatorTokenContract & {
      /**
       * The hub's alias of the focus ring's thickness. `null` by default, so the 2dp height row
       * draws the focused underline; an assigned leaf wins over it.
       */
      readonly thickness: number | null
    }
  }
  readonly error: {
    readonly activeIndicator: { readonly color: AnimatedColor }
    readonly labelText: { readonly color: AnimatedColor }
    readonly inputText: { readonly color: AnimatedColor }
    readonly supportingText: { readonly color: AnimatedColor }
    readonly leadingIcon: { readonly color: StaticColor }
    readonly trailingIcon: { readonly color: StaticColor }
    readonly focus: {
      readonly activeIndicator: { readonly color: AnimatedColor }
      readonly labelText: { readonly color: AnimatedColor }
      readonly inputText: { readonly color: AnimatedColor }
      readonly supportingText: { readonly color: AnimatedColor }
      readonly leadingIcon: { readonly color: StaticColor }
      readonly trailingIcon: { readonly color: StaticColor }
      readonly caret: { readonly color: StaticColor }
    }
    readonly hover: {
      readonly activeIndicator: { readonly color: AnimatedColor }
      readonly labelText: { readonly color: AnimatedColor }
      readonly inputText: { readonly color: AnimatedColor }
      readonly supportingText: { readonly color: AnimatedColor }
      readonly leadingIcon: { readonly color: StaticColor }
      readonly trailingIcon: { readonly color: StaticColor }
      readonly stateLayer: { readonly color: StaticColor, readonly opacity: number }
    }
  }
}

/** `md.comp.outlinedTextField.*` — the Outlined text field's public value contract. */
export interface OutlinedTextFieldTokenContract {
  readonly container: {
    readonly height: number
    readonly shape: CornerToken
  }
  readonly density: TextFieldDensityTokenContract
  readonly outline: {
    readonly width: number
    /** Static: the Canvas `strokeStyle` (and the disabled `withAlpha` input). */
    readonly color: StaticColor
  }
  readonly labelText: TextFieldLabelTextTokenContract
  readonly leadingIcon: TextFieldIconTokenContract
  readonly trailingIcon: TextFieldIconTokenContract
  readonly supportingText: TextFieldSupportingTextTokenContract
  readonly inputText: TextFieldInputTextTokenContract
  readonly caret: { readonly color: StaticColor }
  readonly disabled: {
    readonly labelText: TextFieldDisabledColorTokenContract
    readonly leadingIcon: TextFieldDisabledColorTokenContract
    readonly trailingIcon: TextFieldDisabledColorTokenContract
    readonly outline: {
      readonly width: number
      readonly color: StaticColor
      readonly opacity: number
    }
    readonly supportingText: TextFieldDisabledColorTokenContract
    readonly inputText: TextFieldDisabledColorTokenContract
  }
  readonly hover: {
    readonly labelText: { readonly color: AnimatedColor }
    readonly leadingIcon: { readonly color: StaticColor }
    readonly trailingIcon: { readonly color: StaticColor }
    readonly outline: { readonly width: number, readonly color: StaticColor }
    readonly inputText: { readonly color: AnimatedColor }
    readonly supportingText: { readonly color: AnimatedColor }
  }
  readonly focus: {
    readonly labelText: { readonly color: AnimatedColor }
    readonly leadingIcon: { readonly color: StaticColor }
    readonly trailingIcon: { readonly color: StaticColor }
    readonly outline: { readonly width: number, readonly color: StaticColor }
    readonly inputText: { readonly color: AnimatedColor }
    readonly supportingText: { readonly color: AnimatedColor }
  }
  readonly error: {
    readonly outline: { readonly color: StaticColor }
    readonly labelText: { readonly color: AnimatedColor }
    readonly inputText: { readonly color: AnimatedColor }
    readonly supportingText: { readonly color: AnimatedColor }
    readonly leadingIcon: { readonly color: StaticColor }
    readonly trailingIcon: { readonly color: StaticColor }
    readonly focus: {
      readonly outline: { readonly color: StaticColor }
      readonly labelText: { readonly color: AnimatedColor }
      readonly inputText: { readonly color: AnimatedColor }
      readonly supportingText: { readonly color: AnimatedColor }
      readonly leadingIcon: { readonly color: StaticColor }
      readonly trailingIcon: { readonly color: StaticColor }
      readonly caret: { readonly color: StaticColor }
    }
    readonly hover: {
      readonly outline: { readonly color: StaticColor }
      readonly labelText: { readonly color: AnimatedColor }
      readonly inputText: { readonly color: AnimatedColor }
      readonly supportingText: { readonly color: AnimatedColor }
      readonly leadingIcon: { readonly color: StaticColor }
      readonly trailingIcon: { readonly color: StaticColor }
    }
  }
}
