/**
 * The Slider's component tokens: `md.comp.slider` plus the five Expressive size sets as children.
 *
 * References:
 * - .agents/skills/material-design/references/components/sliders/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/Slider.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/SliderTokens.kt
 *
 * NOTE: the rows the hub marks deprecated are never applied — the tick-mark and label-container
 * generations, the state-layer generation, `track.elevation`, `handle.elevation`/`shadow-color`,
 * `with-overlap.handle.outline.*`, the deprecated stop aliases and `hover`/`focus.handle.color`.
 * NOTE: `stopIndicator.colorSelected` duplicates `active.stopIndicator.container.color`, and
 * `active.handle.padding` / `stopIndicator.trailingSpace` reach no renderer — published for
 * override completeness only.
 */

import type { TextStyle } from 'nsh'
import type {
  AnimatedColor,
  ComponentDefaults,
  StaticColor,
} from '../../foundation/token/component-tokens'
import type { CornerToken } from '../../foundation/token/keys'
import type { BaseTheme } from '../../foundation/token/material-theme'
import { columnsAt, typescaleRowFrom } from '../../foundation/token/component-refs'
import { derive, textStyleFromColumns } from '../../foundation/token/component-tokens'
import { typeStyleFrom } from '../../foundation/token/read'

/** The registration key IS the override address (`md.comp.slider.*`). */
export const SLIDER_TOKEN_NAME = 'slider'

const valueLabelColumns = columnsAt('valueIndicator', 'label', 'labelText')

/**
 * The hub mixes scales VERBATIM: size/line-height/font from label-large, weight/tracking from
 * body-large.
 */
function valueIndicatorTypography() {
  return {
    font: (md: BaseTheme) => typescaleRowFrom(md, 'labelLarge').font,
    size: (md: BaseTheme) => typescaleRowFrom(md, 'labelLarge').size,
    lineHeight: (md: BaseTheme) => typescaleRowFrom(md, 'labelLarge').lineHeight,
    tracking: (md: BaseTheme) => typescaleRowFrom(md, 'bodyLarge').tracking,
    weight: (md: BaseTheme) => typescaleRowFrom(md, 'bodyLarge').weight,
    // Composed from exactly the columns above, so a column override cannot disagree; a direct `type` wins.
    type: derive((md, comp) =>
      textStyleFromColumns(typeStyleFrom(md, 'labelLarge'), valueLabelColumns(comp)),
    ),
  }
}

/** One typography row: the five columns plus the `type` aggregate the renderer hands the Text. */
export interface SliderLabelTextTokenContract {
  /** `null` = no published family (host default face). */
  readonly font: string | null
  readonly size: number
  readonly lineHeight: number
  readonly tracking: number
  readonly weight: NonNullable<TextStyle['fontWeight']>
  /** DERIVED from exactly the five columns above. */
  readonly type: TextStyle
}

/**
 * `stop-indicator.*` (size, shape, the two color rows, trailing space) and the `.container.*`
 * per-side rows.
 */
export interface SliderStopIndicatorTokenContract {
  readonly size: number
  /** `corner.full` is container-relative (`cornerRadiusFrom`). */
  readonly shape: CornerToken | 'full'
  readonly trailingSpace: number
  /** The inactive/mixed side + the end stops. */
  readonly color: AnimatedColor
  /** The active side. */
  readonly colorSelected: AnimatedColor
}

/** `.stop-indicator.container.*` — the per-side color and its opacity row. */
export interface SliderStopContainerTokenContract {
  /** Static: composed with its opacity row through `withAlpha`. */
  readonly color: StaticColor
  readonly opacity: number
}

/** One track segment's row group (`active.track.*` adds the two corner-size rows). */
export interface SliderTrackTokenContract {
  readonly height: number
  readonly shape: CornerToken | 'full'
  readonly color: AnimatedColor
}

/** The enabled track rows; the active side adds the two corner-size rows. */
export interface SliderActiveTrackTokenContract extends SliderTrackTokenContract {
  readonly outerCorner: { readonly cornerSize: CornerToken | 'full' }
  /** The hub's `active.track.inner-corner.corner-size`: 2dp on the edge facing the handle. */
  readonly innerCorner: { readonly cornerSize: number }
}

/** One handle row group (the active side adds the leading/trailing space and padding). */
export interface SliderHandleTokenContract {
  readonly height: number
  readonly width: number
  readonly shape: CornerToken | 'full'
  readonly color: AnimatedColor
}

/** The enabled handle + the hub's active-handle geometry rows. */
export interface SliderActiveHandleTokenContract extends SliderHandleTokenContract {
  readonly leadingSpace: number
  readonly trailingSpace: number
  readonly padding: number
}

/**
 * A disabled row group: the hub's own role color plus its own opacity row, composed by the
 * renderer through `withAlpha`.
 */
export interface SliderDisabledTrackTokenContract {
  readonly color: StaticColor
  readonly opacity: number
}

/** `disabled.*`. */
export interface SliderDisabledTokenContract {
  readonly active: {
    readonly track: SliderDisabledTrackTokenContract
    readonly stopIndicator: { readonly container: { readonly color: StaticColor } }
  }
  readonly inactive: {
    readonly track: SliderDisabledTrackTokenContract
    readonly stopIndicator: { readonly container: { readonly color: StaticColor } }
  }
  readonly handle: {
    readonly color: StaticColor
    readonly opacity: number
    /** The disabled handle rests at its FULL width. */
    readonly width: number
  }
}

/**
 * Hover: only the width — `hover.handle.color` is [Deprecate per NTC update] and never applied.
 */
export interface SliderHoverTokenContract {
  readonly handle: { readonly width: number }
}

/** Focus: `focus.handle.color` is [Deprecating], so only the width is read. */
export interface SliderFocusTokenContract {
  readonly active: { readonly track: { readonly color: AnimatedColor } }
  readonly inactive: { readonly track: { readonly color: AnimatedColor } }
  readonly handle: { readonly width: number }
}

export interface SliderPressedTokenContract {
  readonly handle: { readonly color: AnimatedColor, readonly width: number }
  readonly active: { readonly track: { readonly color: AnimatedColor } }
  readonly inactive: { readonly track: { readonly color: AnimatedColor } }
}

/** One Expressive size set (`md.comp.slider.<size>`). */
export interface SliderSizeTokenContract {
  readonly active: {
    readonly track: {
      readonly height: number
      readonly shape: { readonly leading: number }
    }
    readonly handle: { readonly height: number }
  }
  readonly inactive: {
    readonly track: {
      readonly height: number
      readonly shape: { readonly trailing: number }
    }
  }
  /** Only medium/large/xlarge publish icon rows (xs/s: absent). */
  readonly icon?: { readonly padding: number, readonly size: number }
}

/** `md.comp.slider.*`: the Slider's public value contract. */
export interface SliderTokenContract {
  readonly stopIndicator: SliderStopIndicatorTokenContract
  readonly active: {
    readonly track: SliderActiveTrackTokenContract
    readonly handle: SliderActiveHandleTokenContract
    readonly stopIndicator: { readonly container: SliderStopContainerTokenContract }
  }
  readonly inactive: {
    readonly track: SliderTrackTokenContract
    readonly stopIndicator: { readonly container: SliderStopContainerTokenContract }
  }
  readonly handle: SliderHandleTokenContract
  readonly disabled: SliderDisabledTokenContract
  readonly hover: SliderHoverTokenContract
  readonly focus: SliderFocusTokenContract
  readonly pressed: SliderPressedTokenContract
  readonly valueIndicator: {
    readonly container: { readonly color: AnimatedColor }
    readonly label: {
      readonly labelText: SliderLabelTextTokenContract & { readonly color: AnimatedColor }
    }
    readonly active: { readonly bottomSpace: number }
  }
  readonly xsmall: SliderSizeTokenContract
  readonly small: SliderSizeTokenContract
  readonly medium: SliderSizeTokenContract
  readonly large: SliderSizeTokenContract
  readonly xlarge: SliderSizeTokenContract
}

/** The hub's own literal rows, collected so the defaults read as the spec's table. */
const LENGTH = {
  stopIndicatorSize: 4,
  stopIndicatorTrailingSpace: 4,
  trackHeight: 16,
  handleHeight: 44,
  handleWidth: 4,
  handleSpace: 6,
  handlePadding: 6,
  activeStopOpacity: 1,
  disabledActiveTrackOpacity: 0.38,
  disabledInactiveTrackOpacity: 0.12,
  disabledHandleOpacity: 0.38,
  disabledHandleWidth: 4,
  interactedHandleWidth: 2,
  hoverHandleWidth: 4,
  valueIndicatorBottomSpace: 12,
  innerCorner: 2,
} as const

/** `md.comp.slider.*`: the defaults, checked against the contract above. */
export const SLIDER_TOKENS: ComponentDefaults<SliderTokenContract> = {
  stopIndicator: {
    size: LENGTH.stopIndicatorSize,
    shape: 'full',
    trailingSpace: LENGTH.stopIndicatorTrailingSpace,
    color: md => md.sys.color.onSecondaryContainer,
    colorSelected: md => md.sys.color.onPrimary,
  },
  active: {
    track: {
      height: LENGTH.trackHeight,
      shape: 'full',
      outerCorner: { cornerSize: 'full' },
      innerCorner: { cornerSize: LENGTH.innerCorner },
      color: md => md.sys.color.primary,
    },
    handle: {
      height: LENGTH.handleHeight,
      width: LENGTH.handleWidth,
      shape: 'full',
      leadingSpace: LENGTH.handleSpace,
      trailingSpace: LENGTH.handleSpace,
      padding: LENGTH.handlePadding,
      // The hub's `handle.color` row serves the active side too: it has no separate current row.
      color: md => md.sys.color.primary,
    },
    stopIndicator: {
      container: {
        color: md => md.sys.color.onPrimary,
        opacity: LENGTH.activeStopOpacity,
      },
    },
  },
  inactive: {
    track: {
      height: LENGTH.trackHeight,
      shape: 'full',
      color: md => md.sys.color.secondaryContainer,
    },
    stopIndicator: {
      container: {
        color: md => md.sys.color.onSecondaryContainer,
        opacity: LENGTH.activeStopOpacity,
      },
    },
  },
  handle: {
    height: LENGTH.handleHeight,
    width: LENGTH.handleWidth,
    shape: 'full',
    color: md => md.sys.color.primary,
  },
  disabled: {
    active: {
      track: {
        color: md => md.sys.color.onSurface,
        opacity: LENGTH.disabledActiveTrackOpacity,
      },
      stopIndicator: {
        container: {
          color: md => md.sys.color.inverseOnSurface,
        },
      },
    },
    inactive: {
      track: {
        color: md => md.sys.color.onSurface,
        opacity: LENGTH.disabledInactiveTrackOpacity,
      },
      stopIndicator: {
        container: {
          color: md => md.sys.color.onSurface,
        },
      },
    },
    handle: {
      color: md => md.sys.color.onSurface,
      opacity: LENGTH.disabledHandleOpacity,
      // The narrowing is an interaction cue, so a disabled handle keeps the full width.
      width: LENGTH.disabledHandleWidth,
    },
  },
  hover: {
    handle: { width: LENGTH.hoverHandleWidth },
  },
  focus: {
    active: {
      track: {
        color: md => md.sys.color.primary,
      },
    },
    inactive: {
      track: {
        color: md => md.sys.color.secondaryContainer,
      },
    },
    handle: { width: LENGTH.interactedHandleWidth },
  },
  pressed: {
    handle: {
      color: md => md.sys.color.primary,
      width: LENGTH.interactedHandleWidth,
    },
    active: {
      track: {
        color: md => md.sys.color.primary,
      },
    },
    inactive: {
      track: {
        color: md => md.sys.color.secondaryContainer,
      },
    },
  },
  valueIndicator: {
    container: {
      color: md => md.sys.color.inverseSurface,
    },
    label: {
      labelText: {
        ...valueIndicatorTypography(),
        color: md => md.sys.color.inverseOnSurface,
      },
    },
    active: {
      bottomSpace: LENGTH.valueIndicatorBottomSpace,
    },
  },
  xsmall: {
    active: {
      track: {
        height: 16,
        shape: { leading: 8 },
      },
      handle: { height: 44 },
    },
    inactive: {
      track: {
        height: 16,
        shape: { trailing: 8 },
      },
    },
  },
  small: {
    active: {
      track: {
        height: 24,
        shape: { leading: 8 },
      },
      handle: { height: 44 },
    },
    inactive: {
      track: {
        height: 24,
        shape: { trailing: 8 },
      },
    },
  },
  medium: {
    active: {
      track: {
        height: 40,
        shape: { leading: 12 },
      },
      handle: { height: 44 },
    },
    inactive: {
      track: {
        height: 40,
        shape: { trailing: 12 },
      },
    },
    icon: { padding: 6, size: 24 },
  },
  large: {
    active: {
      track: {
        height: 56,
        shape: { leading: 16 },
      },
      handle: { height: 68 },
    },
    inactive: {
      track: {
        height: 56,
        shape: { trailing: 16 },
      },
    },
    icon: { padding: 6, size: 24 },
  },
  xlarge: {
    active: {
      track: {
        height: 96,
        shape: { leading: 28 },
      },
      handle: { height: 108 },
    },
    inactive: {
      track: {
        height: 96,
        shape: { trailing: 28 },
      },
    },
    icon: { padding: 8, size: 32 },
  },
}
