/**
 * Component tokens for the scroll field: the 28 rows of `md.comp.scroll-field` the spec publishes
 * that the wheel renders, plus the androidx rows (`item.height`, the colour set) the page does not.
 *
 * References:
 * - .agents/skills/material-design/references/components/scroll-fields/specs.md
 * - .agents/skills/material-design/tokens/data/scroll-fields.json
 * - .agents/skills/material-implementation/source/androidx-material3/ScrollField.kt
 */

import type {
  AnimatedColor,
  ComponentDefaults,
  StaticColor,
} from '../../foundation/token/component-tokens'
import type { CornerToken, SpringSpec } from '../../foundation/token/keys'

export const SCROLL_FIELD_TOKEN_NAME = 'scrollField'

export interface ScrollFieldTokenContract {
  readonly container: {
    readonly color: StaticColor
    /** `container.height`: 200dp — the selected item with about two more whole items in view. */
    readonly height: number
    /** `container.min-height`: 120dp — the floor of a caller's shorter `height` (androidx's reference height). */
    readonly minHeight: number
    /** `container-{2,3,4}-digits.min-width`: the width a field of that size hugs to. */
    readonly minWidth: {
      readonly twoDigits: number
      readonly threeDigits: number
      readonly fourDigits: number
    }
    readonly shape: CornerToken
  }
  /** `item.height` (androidx `ScrollFieldDefaults.ItemHeight`): a row's slot, and the distance between rows. */
  readonly item: { readonly height: number }
  /**
   * `items.gap`: the visual gap between the default items. NOTE: the 52dp slot already contains
   * it (androidx: "This results in a 16dp visual gap between the default items"), so no geometry
   * reads the row; it is the spec's address for the gap.
   */
  readonly items: { readonly gap: number }
  readonly content: { readonly color: AnimatedColor }
  readonly selectedContent: { readonly color: AnimatedColor }
  /**
   * `selection.transition`: `md.sys.motion.spring.fast.spatial`. The spec's default context is the
   * Standard motion scheme (damping 0.9 · stiffness 1400); its Expressive context (damping 0.6 ·
   * stiffness 800) is the same token's other row, `md.sys.motion.spring.fast.spatial`.
   */
  readonly selection: { readonly transition: SpringSpec }
  /** `focused.indicator.*`: the keyboard's ring around the field. */
  readonly focus: {
    readonly indicator: {
      readonly color: StaticColor
      /** `md.sys.state.focus-indicator.thickness`; `null` paints no ring. */
      readonly thickness: number | null
      /** `focused.indicator.outline.outer-offset`: `md.sys.state.focus-indicator.outer-offset` (2dp). */
      readonly outerOffset: number | null
    }
  }
  /**
   * The `active.*` rows: the field swapped to its paired text entry (the "Selected scroll field
   * container" with its outline, the selected value and the caret in `primary`).
   */
  readonly active: {
    readonly container: {
      readonly outline: { readonly color: StaticColor, readonly width: number }
    }
    readonly item: { readonly selected: { readonly color: StaticColor } }
    readonly caret: { readonly color: StaticColor }
    readonly disabled: {
      readonly container: { readonly outline: { readonly color: StaticColor, readonly opacity: number } }
      readonly item: { readonly selected: { readonly color: StaticColor } }
    }
  }
  readonly disabled: {
    readonly container: { readonly color: StaticColor }
    readonly content: { readonly color: StaticColor }
    readonly selectedContent: { readonly color: StaticColor }
    readonly alpha: number
  }
}

export const SCROLL_FIELD_TOKENS: ComponentDefaults<ScrollFieldTokenContract> = {
  container: {
    color: md => md.sys.color.surfaceContainerLowest,
    height: 200,
    minHeight: 120,
    minWidth: {
      // NOTE: the token table's 3-digit row is 120dp; guidelines §Sizing says 144dp. The table wins.
      twoDigits: 100,
      threeDigits: 120,
      fourDigits: 186,
    },
    shape: 'large',
  },
  item: { height: 52 },
  items: {
    gap: md => md.sys.measurement.space200,
  },
  content: {
    color: md => md.sys.color.outline,
  },
  selectedContent: {
    color: md => md.sys.color.onSurface,
  },
  selection: {
    transition: md => md.sys.motion.spring.standard.fast.spatial,
  },
  focus: {
    indicator: {
      color: md => md.sys.color.secondary,
      thickness: md => md.sys.state.focusIndicator.thickness,
      outerOffset: md => md.sys.state.focusIndicator.outerOffset,
    },
  },
  active: {
    container: {
      outline: {
        color: md => md.sys.color.primary,
        width: 2,
      },
    },
    item: {
      selected: {
        color: md => md.sys.color.primary,
      },
    },
    caret: {
      color: md => md.sys.color.primary,
    },
    disabled: {
      container: {
        outline: {
          color: md => md.sys.color.onSurface,
          // NOTE: the spec references `md.sys.state.disabled.state-layer-opacity`; the baseline
          // carries no disabled state row, so the value is its own (0.38, as `disabled.alpha`).
          opacity: 0.38,
        },
      },
      item: {
        selected: {
          color: md => md.sys.color.onSurface,
        },
      },
    },
  },
  disabled: {
    container: {
      color: md => md.sys.color.surfaceContainerLowest,
    },
    content: {
      color: md => md.sys.color.onSurface,
    },
    // NOTE: keep the equal default colors separately overridable, as in ScrollFieldColors.
    selectedContent: {
      color: md => md.sys.color.onSurface,
    },
    alpha: 0.38,
  },
}
