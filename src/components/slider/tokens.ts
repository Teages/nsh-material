/**
 * The Slider's component tokens — the hub's `md.comp.slider` common set
 * (96 rows) plus the five Expressive size sets
 * `md.comp.slider.{xsmall,small,medium,large,xlarge}` (5–7 rows each),
 * namespace `comp.slider.*`.
 *
 * The six hub sets compose into ONE tree: `md.comp.slider` →
 * `comp.slider.*`, and the size sets are CHILDREN (`comp.slider.medium.*`,
 * never a synthetic `comp.sliderMedium`). Multi-word segments camelCase
 * exactly like `nav-bar`/`list-item`: `stop-indicator` → `stopIndicator`,
 * `label-text` → `labelText`, `leading-space` → `leadingSpace`,
 * `outer-corner.corner-size` → `outerCorner.cornerSize`,
 * `value-indicator` → `valueIndicator`, `line-height` → `lineHeight`.
 *
 * ## Rows (the hub's tables, row names verbatim)
 *
 *   stopIndicator.{size,shape,trailingSpace,color,colorSelected}
 *   active.stopIndicator.container.{color,opacity}
 *   inactive.stopIndicator.container.{color,opacity}
 *   active.track.{height,shape,color}
 *   active.track.outerCorner.cornerSize
 *   active.track.innerCorner.cornerSize
 *   inactive.track.{height,shape,color}
 *   handle.{height,width,shape,color}
 *   active.handle.{height,width,shape,leadingSpace,trailingSpace,padding}
 *   disabled.active.track.{color,opacity}
 *   disabled.inactive.track.{color,opacity}
 *   disabled.handle.{color,opacity,width}
 *   disabled.active.stopIndicator.container.color
 *   disabled.inactive.stopIndicator.container.color
 *   hover.handle.width
 *   focus.{active.track.color,inactive.track.color,handle.width}
 *   pressed.{handle.color,handle.width,active.track.color,inactive.track.color}
 *   valueIndicator.container.color
 *   valueIndicator.label.labelText.{font,size,lineHeight,tracking,weight,type,color}
 *   valueIndicator.active.bottomSpace
 *
 *   large|medium|small|xlarge|xsmall.active.track.{height,shape.leading}
 *   large|medium|small|xlarge|xsmall.inactive.track.{height,shape.trailing}
 *   large|medium|small|xlarge|xsmall.active.handle.height
 *   medium|large|xlarge.icon.{padding,size}   (xs/s publish NO icon rows)
 *
 * Every row listed above is a live leaf here. The rows the hub marks
 * [Deprecated]/[Deprecating]/[No longer needed] are transcribed with values
 * and reasons in ./tokens.json (`deprecated`), never applied here: the
 * tick-mark generation, the label container/label-medium generation, the
 * state-layer generation, `track.elevation`, `handle.elevation`/
 * `shadow-color`, `with-overlap.handle.outline.*`, the deprecated stop
 * aliases, the deprecated disabled-container opacity and
 * `hover.handle.color` / `focus.handle.color`.
 *
 * The set-root `stopIndicator.color` colors the trailing/leading END stops;
 * `stopIndicator.colorSelected` is a same-role duplicate of
 * `active.stopIndicator.container.color` with no separate rendered element.
 * The rows with no renderer channel — `active.handle.padding` (androidx
 * never reads `ActiveHandlePadding` either), `stopIndicator.trailingSpace`
 * (the end stop is inset by the track CORNER per androidx `drawTrack`),
 * `stopIndicator.colorSelected`, and the baseline geometry rows that every
 * size set overrides — are recorded under `unconsumed` in ./tokens.json
 * with the reason.
 *
 * ## Value channels
 *
 * Colors are references (`(md) => md.sys.color.primary`) or explicit
 * derivations (`derive((md) => withAlpha(...))` for an opacity row composed
 * over its color row). Typography is the hub's five COLUMN rows over
 * `md.sys.typescale.*` plus the `type` aggregate DERIVED from exactly those
 * columns (`textStyleFromColumns`) — the value indicator mixes scales
 * verbatim (size/line-height/font from label-large, weight/tracking from
 * body-large). Shape rows are `md.sys.shape.corner.*` `CornerToken`s (the
 * per-size LENGTH rows are the numeric corner radii); elevations are the
 * nsh `ElevationRow` where a current row still publishes one.
 *
 * ## Where the tables come from
 *
 * Hub `components/sliders/specs.md` snapshot 2026-05-21 (TOKEN_TABLE: the 96
 * common rows + the five size sets), cross-checked against androidx
 * material3 `tokens/SliderTokens.kt` (v2_3_5) and `Slider.kt`
 * (`defaultSliderColors`, `ThumbContent`, `drawTrack`,
 * `VerticalThumbSize`). The hub wins on conflicts; the deltas (the swapped
 * androidx tick colors, the androidx 2dp inner corner, the M-set 44dp handle
 * vs the Measurements table's 52dp) are recorded in ./tokens.json.
 */

import type { TextStyle } from 'nsh'
import type {
  AnimatedColor,
  ComponentDefaults,
  ComponentTokenNode,
  StaticColor,
  TypeColumnNodes,
} from '../../foundation/component-tokens'
import type { BaseTheme } from '../../foundation/material-theme'
import type { CornerToken } from '../../foundation/theme'
import { typescaleRowFrom } from '../../foundation/component-refs'
import { derive, textStyleFromColumns } from '../../foundation/component-tokens'
import { typeStyleFrom } from '../../foundation/theme'

/**
 * The hub's namespace `md.comp.slider`; the registration key IS the
 * override address (`md.comp.slider.*`).
 */
export const SLIDER_TOKEN_NAME = 'slider'

function valueLabelColumns(comp: ComponentTokenNode): TypeColumnNodes {
  return (comp as unknown as { valueIndicator: { label: { labelText: TypeColumnNodes } } })
    .valueIndicator
    .label
    .labelText
}

/**
 * One hub typography row (the five columns plus the derived `type`). The
 * hub mixes scales VERBATIM: size/line-height/font from label-large,
 * weight/tracking from body-large.
 */
function valueIndicatorTypography() {
  return {
    font: (md: BaseTheme) => typescaleRowFrom(md, 'labelLarge').font,
    size: (md: BaseTheme) => typescaleRowFrom(md, 'labelLarge').size,
    lineHeight: (md: BaseTheme) => typescaleRowFrom(md, 'labelLarge').lineHeight,
    tracking: (md: BaseTheme) => typescaleRowFrom(md, 'bodyLarge').tracking,
    weight: (md: BaseTheme) => typescaleRowFrom(md, 'bodyLarge').weight,
    // The aggregate is composed from EXACTLY the columns above, so a column
    // override and the composed style can never disagree; a direct `type`
    // assignment still wins (it replaces the derived leaf).
    type: derive((md, comp) =>
      textStyleFromColumns(typeStyleFrom(md, 'labelLarge'), valueLabelColumns(comp)),
    ),
  }
}

/**
 * One hub TYPOGRAPHY row: its five columns plus the `type` aggregate the
 * renderer hands the Text.
 */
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
 * The enabled/disabled stop-indicator rows (`stop-indicator.*`, the
 * `.container.*` per-side rows).
 */
export interface SliderStopIndicatorTokenContract {
  readonly size: number
  /** `corner.full` is container-relative (`cornerRadius`). */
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

/** One track segment's row group. */
export interface SliderTrackTokenContract {
  readonly height: number
  readonly shape: CornerToken | 'full'
  readonly color: AnimatedColor
}

/**
 * The enabled track rows (`active.track.*` / `inactive.track.*`); the
 * active side adds the two corner-size rows.
 */
export interface SliderActiveTrackTokenContract extends SliderTrackTokenContract {
  readonly outerCorner: { readonly cornerSize: CornerToken | 'full' }
  /**
   * The hub's literal "rounded corners 0" (a SHAPE row with a numeric
   * value): the edge facing the handle is square.
   */
  readonly innerCorner: { readonly cornerSize: number }
}

/** One handle row group. */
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
 * A disabled row group: the color is the hub's own role, the opacity its
 * own row — the renderer composes them (`withAlpha`, which takes the color
 * as a static string).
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
 * The CURRENT hover rows — only the width (hover.handle.color is
 * [Deprecate per NTC update], transcribed in ./tokens.json).
 */
export interface SliderHoverTokenContract {
  readonly handle: { readonly width: number }
}

/** The CURRENT focus rows (focus.handle.color is [Deprecating]). */
export interface SliderFocusTokenContract {
  readonly active: { readonly track: { readonly color: AnimatedColor } }
  readonly inactive: { readonly track: { readonly color: AnimatedColor } }
  readonly handle: { readonly width: number }
}

/** The CURRENT pressed rows. */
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

/**
 * `md.comp.slider.*` — the Slider's PUBLIC value contract, declared BEFORE
 * the defaults.
 */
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

/**
 * Values that are the hub's own literals (LENGTH/OPACITY rows), collected
 * here so the defaults below read as the spec's table.
 */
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
  innerCorner: 0,
} as const

/**
 * `md.comp.slider.*` — the Slider's token definitions, checked against the
 * contract above.
 */
export const SLIDER_TOKENS: ComponentDefaults<SliderTokenContract> = {
  stopIndicator: {
    size: LENGTH.stopIndicatorSize,
    shape: 'full',
    trailingSpace: LENGTH.stopIndicatorTrailingSpace,
    // stop-indicator.color = on-secondary-container
    color: md => md.sys.color.onSecondaryContainer,
    // stop-indicator.color-selected = on-primary
    colorSelected: md => md.sys.color.onPrimary,
  },
  active: {
    track: {
      height: LENGTH.trackHeight,
      // active.track.shape = md.sys.shape.corner.full
      shape: 'full',
      // active.track.outer-corner.corner-size = corner.full
      outerCorner: { cornerSize: 'full' },
      // active.track.inner-corner.corner-size = rounded corners 0
      innerCorner: { cornerSize: LENGTH.innerCorner },
      // active.track.color = primary
      color: md => md.sys.color.primary,
    },
    handle: {
      height: LENGTH.handleHeight,
      width: LENGTH.handleWidth,
      // active.handle.shape = corner.full
      shape: 'full',
      // active.handle.leading-space / trailing-space / padding = 6dp
      leadingSpace: LENGTH.handleSpace,
      trailingSpace: LENGTH.handleSpace,
      padding: LENGTH.handlePadding,
      // active handle color: the hub's `handle.color` row (primary) — the
      // active side has no separate current color row.
      color: md => md.sys.color.primary,
    },
    stopIndicator: {
      container: {
        // active.stop-indicator.container.color = on-primary
        color: md => md.sys.color.onPrimary,
        // active.stop-indicator.container.opacity = 1
        opacity: LENGTH.activeStopOpacity,
      },
    },
  },
  inactive: {
    track: {
      height: LENGTH.trackHeight,
      // inactive.track.shape = corner.full
      shape: 'full',
      // inactive.track.color = secondary-container
      color: md => md.sys.color.secondaryContainer,
    },
    stopIndicator: {
      container: {
        // inactive.stop-indicator.container.color = on-secondary-container
        color: md => md.sys.color.onSecondaryContainer,
        // inactive.stop-indicator.container.opacity = 1
        opacity: LENGTH.activeStopOpacity,
      },
    },
  },
  handle: {
    height: LENGTH.handleHeight,
    width: LENGTH.handleWidth,
    // handle.shape = corner.full
    shape: 'full',
    // handle.color = primary
    color: md => md.sys.color.primary,
  },
  disabled: {
    active: {
      track: {
        // disabled.active.track.color = on-surface @ disabled.active.track.opacity
        color: md => md.sys.color.onSurface,
        opacity: LENGTH.disabledActiveTrackOpacity,
      },
      stopIndicator: {
        container: {
          // disabled.active.stop-indicator.container.color = inverse-on-surface
          color: md => md.sys.color.inverseOnSurface,
        },
      },
    },
    inactive: {
      track: {
        // disabled.inactive.track.color = on-surface @ disabled.inactive.track.opacity
        color: md => md.sys.color.onSurface,
        opacity: LENGTH.disabledInactiveTrackOpacity,
      },
      stopIndicator: {
        container: {
          // disabled.inactive.stop-indicator.container.color = on-surface
          color: md => md.sys.color.onSurface,
        },
      },
    },
    handle: {
      // disabled.handle.color / opacity = on-surface @ 0.38
      color: md => md.sys.color.onSurface,
      opacity: LENGTH.disabledHandleOpacity,
      // disabled.handle.width = 4dp (the narrowing is an interaction cue)
      width: LENGTH.disabledHandleWidth,
    },
  },
  // The CURRENT hover row: only the width (hover.handle.color is
  // [Deprecate per NTC update], transcribed in ./tokens.json).
  hover: {
    handle: { width: LENGTH.hoverHandleWidth },
  },
  // The CURRENT focus rows (focus.handle.color is [Deprecating]).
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
  // The CURRENT pressed rows.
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
      // value-indicator.container.color = inverse-surface
      color: md => md.sys.color.inverseSurface,
    },
    label: {
      labelText: {
        ...valueIndicatorTypography(),
        // value-indicator.label.label-text.color = inverse-on-surface
        color: md => md.sys.color.inverseOnSurface,
      },
    },
    active: {
      // value-indicator.active.bottom-space = 12dp
      bottomSpace: LENGTH.valueIndicatorBottomSpace,
    },
  },
  // The five Expressive size sets — the hub's LENGTH rows verbatim.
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
