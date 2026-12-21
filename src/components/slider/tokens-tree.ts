/**
 * The assembled `md.comp.slider` tree: the shared rows plus the five Expressive size sets.
 *
 * References:
 * - .agents/skills/material-design/references/components/sliders/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Slider.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/SliderTokens.kt
 */

import type { ComponentDefaults } from '../../foundation/token/component-tokens'
import type { SliderTokenContract } from './tokens-contract'
import { LENGTH, valueIndicatorTypography } from './tokens-values'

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
      // `md.comp.slider.medium.active.handle.height` = 52dp (the hub's token row and its
      // Measurements table agree; xs and small stay at the common 44dp).
      handle: { height: 52 },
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
