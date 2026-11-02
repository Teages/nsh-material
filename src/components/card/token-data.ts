/**
 * Card design data (L1), moved here from ./tokens.json — every key,
 * value and provenance record is preserved, including `$comment` and `source`.
 * The schema below is the data contract: a value edit changes one field, a
 * structural edit fails `nsh check` until the schema says which rows the
 * renderer and its tests may rely on.
 *
 * COLOR tables now live in ./tokens.ts (md.comp.card.* + md.comp.divider.* definitions; geometry/elevation/shapes/behavior stay here). md.comp.filled-card.* + md.comp.elevated-card.* + md.comp.outlined-card.* + md.comp.divider.* — the official M3 token sets, transcribed from the hub components/cards/specs.md snapshot (2026-05-18) + components/divider/specs.md (2026-02-11) and cross-checked against androidx material3 Card.kt (CardDefaults colors/elevation/border composition) + tokens/FilledCardTokens.kt (VERSION v0_210) + ElevatedCardTokens.kt (v0_210) + OutlinedCardTokens.kt (v0_192) + Divider.kt + DividerTokens.kt (VERSION v0_117). Source conflicts resolve per the token provenance notes: the hub sets requirements; androidx deltas are recorded, never silently merged. The hub snapshot carries NO Expressive card forms beyond the classic trio (guidelines.md names only the container-transform motion pattern) and the divider set is its minimal two-token self.
 *
 * Data only: type-only imports, no theme reads, no functions — the resolver
 * layer (./tokens.ts, ./index.tsx) projects these rows into `md.comp.*`
 * nodes. Plain objects, arrays and scalars keep the file JSON-exportable for
 * the future Rust data migration.
 */

import type { CornerToken, ElevationLevel } from '../../foundation/theme'

/** The shape every row of this family's design data must keep. */
interface CardTokenData {
  $comment: string
  version: number
  source: {
    hub: string
    androidx: string
  }
  apiMapping: {
    $comment: string
    variant: string
    onPress: string
    disabled: string
    children: string
    noIconProp: string
  }
  geometry: {
    corner: {
      source: string
      shape: CornerToken | 'full'
      dp: number
    }
    paddingH: {
      source: string
      dp: number
    }
    paddingV: {
      source: string
      dp: number
    }
    gapBetweenCards: {
      source: string
      dpMax: number
    }
  }
  variant: {
    elevated: {
      elevation: {
        rest: ElevationLevel
        hover: ElevationLevel
        focus: ElevationLevel
        pressed: ElevationLevel
        disabled: ElevationLevel
        source: string
      }
      outlineWidth: number
    }
    filled: {
      elevation: {
        rest: ElevationLevel
        hover: ElevationLevel
        focus: ElevationLevel
        pressed: ElevationLevel
        disabled: ElevationLevel
        source: string
      }
      outlineWidth: number
    }
    outlined: {
      elevation: {
        rest: ElevationLevel
        hover: ElevationLevel
        focus: ElevationLevel
        pressed: ElevationLevel
        disabled: ElevationLevel
        source: string
      }
      outline: {
        width: number
        widthSource: string
      }
      outlineWidth: number
    }
  }
  behavior: {
    pressHost: string
    ripple: string
    elevationLift: string
    disabledElevationSnap: string
    elevationTransition: string
    keyboard: string
    minTouchTarget: string
    labelAlignment: string
  }
  notExposed: {
    $comment: string
    iconRows: {
      source: string
      whyNotExposed: string
    }
    draggedStates: {
      source: string
      whyNotExposed: string
    }
    surfaceTintRows: {
      source: string
      whyNotExposed: string
    }
    focusIndicator: {
      source: string
      whyNotExposed: string
    }
    shadowColor: {
      source: string
      whyNotExposed: string
    }
    contentColor: {
      source: string
      whyNotExposed: string
    }
  }
}

/** `card` design data — values transcribed with their sources in the records below. */
export const CARD_TOKEN_DATA = {
  $comment: 'COLOR tables now live in ./tokens.ts (md.comp.card.* + md.comp.divider.* definitions; geometry/elevation/shapes/behavior stay here). md.comp.filled-card.* + md.comp.elevated-card.* + md.comp.outlined-card.* + md.comp.divider.* — the official M3 token sets, transcribed from the hub components/cards/specs.md snapshot (2026-05-18) + components/divider/specs.md (2026-02-11) and cross-checked against androidx material3 Card.kt (CardDefaults colors/elevation/border composition) + tokens/FilledCardTokens.kt (VERSION v0_210) + ElevatedCardTokens.kt (v0_210) + OutlinedCardTokens.kt (v0_192) + Divider.kt + DividerTokens.kt (VERSION v0_117). Source conflicts resolve per the token provenance notes: the hub sets requirements; androidx deltas are recorded, never silently merged. The hub snapshot carries NO Expressive card forms beyond the classic trio (guidelines.md names only the container-transform motion pattern) and the divider set is its minimal two-token self.',
  version: 1,
  source: {
    hub: 'md3-reference-hub docs/components/cards/specs.md — md.comp.filled-card (25 tokens) + md.comp.elevated-card (25) + md.comp.outlined-card (31) + the measurements table; cards/accessibility.md (\'a touch ripple appears across the card\' / \'Non-actionable cards don\'t ripple\', keyboard); docs/components/divider/specs.md — md.comp.divider (2 tokens) + the measurements table',
    androidx: 'androidx-material3 Card.kt (defaultCardColors/defaultElevatedCardColors/defaultOutlinedCardColors composites, outlinedCardBorder, CardElevation.shadowElevation disabled snap) + tokens/FilledCardTokens.kt (v0_210) + tokens/ElevatedCardTokens.kt (v0_210) + tokens/OutlinedCardTokens.kt (v0_192) + Divider.kt (HorizontalDivider/VerticalDivider/DividerDefaults) + tokens/DividerTokens.kt (v0_117)',
  },
  apiMapping: {
    $comment: 'the pre-rebuild APIs (Card: variant/onPress/disabled/children/class/style/testID; Divider: inset union/class/style/testID) stay; the geometry/values move onto the hub rows.',
    variant: '"elevated" | "filled" (default) | "outlined" — one hub token set each; the pre-rebuild default (filled) is kept',
    onPress: 'optional press host — accessibility.md: a DIRECTLY actionable card ripples on tap, \'Non-actionable cards don\'t ripple\'. Without onPress the card is a static surface: no role, no state styles, no ripple',
    disabled: 'gates presses (role=button + disabled) and applies the variant\'s disabled color rows — the color tables live in ./tokens.ts (md.comp.card.<variant>.disabled.*)',
    children: 'caller content — cards are containers; androidx renders Card content as a plain Column (no slots, no own padding in either source; the hub measurements\' 16dp paddings apply to the CONTAINER)',
    noIconProp: 'md.comp.*-card.icon.color/size (primary, 24dp) style the typical leading icon the CALLER renders — the card API has no icon slot (androidx: content is a Column); recorded under notExposed.iconRows',
  },
  geometry: {
    corner: {
      source: 'md.comp.(filled|elevated|outlined)-card.container.shape = md.sys.shape.corner.medium (all three sets); androidx Filled/Elevated/OutlinedCardTokens.ContainerShape = CornerMedium — agree',
      shape: 'medium',
      dp: 12,
    },
    paddingH: {
      source: 'hub cards measurements table \'Left/right padding 16dp\'',
      dp: 16,
    },
    paddingV: {
      source: 'NOT in the hub table (it lists left/right only) — the legacy uniform p-4 kept, recorded so the delta is explicit',
      dp: 16,
    },
    gapBetweenCards: {
      source: 'hub cards measurements \'Padding between cards 8dp max\' — parent-layout guidance, not component geometry',
      dpMax: 8,
    },
  },
  variant: {
    elevated: {
      elevation: {
        rest: 'level1',
        hover: 'level2',
        focus: 'level1',
        pressed: 'level1',
        disabled: 'level1',
        source: 'md.comp.elevated-card.container.elevation = level1; hover = level2; focus/pressed/disabled = level1 (ElevatedCardTokens v0_210 agrees row-for-row). Only HOVER lifts; disabled keeps its shadow',
      },
      outlineWidth: 0,
    },
    filled: {
      elevation: {
        rest: 'level0',
        hover: 'level1',
        focus: 'level0',
        pressed: 'level0',
        disabled: 'level0',
        source: 'md.comp.filled-card.container.elevation = level0; hover = level1; focus/pressed/disabled = level0 (FilledCardTokens v0_210 agrees)',
      },
      outlineWidth: 0,
    },
    outlined: {
      elevation: {
        rest: 'level0',
        hover: 'level1',
        focus: 'level0',
        pressed: 'level0',
        disabled: 'level0',
        source: 'md.comp.outlined-card.container.elevation = level0; hover = level1; focus/pressed/disabled = level0 (OutlinedCardTokens v0_192 agrees)',
      },
      outline: {
        width: 1,
        widthSource: 'md.comp.outlined-card.outline.width = 1dp; OutlinedCardTokens.OutlineWidth = 1.dp — agree',
      },
      outlineWidth: 1,
    },
  },
  behavior: {
    pressHost: 'a card with onPress carries role=button and is the press host; without it the card renders NO interaction states (accessibility.md: \'Non-actionable cards don\'t ripple\')',
    ripple: 'single press-feedback strategy (./ripple header): Android native android.ripple at on-surface @ the pressed state-layer alpha (foreground, clipped by the card\'s own rounded frame — accessibility.md: the ripple appears \'across the card\'), the ported ink everywhere else; hover/focus are flat on-surface blends on the element on every platform',
    elevationLift: 'only HOVER changes elevation (filled L0→L1, elevated L1→L2, outlined L0→L1); focus/pressed rows equal rest in every set; disabled = rest in all three sets',
    disabledElevationSnap: 'androidx CardElevation.shadowElevation: \'No transition when moving to a disabled state\' (animatable.snapTo) — the disabled level equals rest here, so there is nothing to animate',
    elevationTransition: 'the hover box-shadow lift transitions as a CSS transition approximating the fast.effects spring (springTransition, ../../foundation/theme.ts; fab.tsx hover-elevation precedent) — androidx animates elevation with a spring (internal animateElevation; its spec is not vendored). Documented approximation, not a transcribed token',
    keyboard: 'accessibility.md: actionable cards receive keyboard focus and activate (Space/Enter) — delivered by nsh\'s role=button press machinery; guidelines: \'Cards can be one large touch target\'',
    minTouchTarget: 'cards exceed the 48dp minimum target (sys.json a11y) — no hitSlop',
    labelAlignment: 'hub measurements \'Label text alignment: Start-aligned\' — content-layout guidance for callers, not enforced by the container',
  },
  notExposed: {
    $comment: 'official rows transcribed for completeness with no slot in the renderer — exposing them is a separate API decision.',
    iconRows: {
      source: 'md.comp.(filled|elevated|outlined)-card.icon.color = md.sys.color.primary + icon.size = 24dp (all three sets); androidx Filled/Elevated/OutlinedCardTokens.IconColor = Primary, IconSize = 24dp — agree',
      whyNotExposed: 'the card API has no icon slot — cards are containers and children are caller elements (androidx renders content as a plain Column)',
    },
    draggedStates: {
      source: 'md.comp.*-card.dragged.container.elevation (filled level3 / elevated level4 / outlined level3) + dragged.state-layer.color = on-surface @ md.sys.state.dragged.state-layer-opacity (0.16); androidx DraggedContainerElevation rows agree',
      whyNotExposed: 'no drag gesture in the API',
    },
    surfaceTintRows: {
      source: 'md.comp.*-card.container.surface-tint-layer.color = md.sys.color.surface-tint',
      whyNotExposed: 'hub-deprecated: filled set \'Bug fix. Removing surface-tint token…\', elevated/outlined \'Deprecated as part of the update from opacity based surfaces to tonal surfaces\' — surfaces use the container role directly',
    },
    focusIndicator: {
      source: 'md.comp.*-card.focus.indicator.color = md.sys.color.secondary; focus.indicator.thickness = md.sys.state.focus-indicator.thickness; focus.indicator.outline.offset = md.sys.state.focus-indicator.outer-offset; androidx FocusIndicatorColor = Secondary',
      whyNotExposed: 'the numeric thickness/offset values are in NEITHER snapshot (sys.json focusIndicator note); nsh renders the focus STATE LAYER only (checkbox.json precedent)',
    },
    shadowColor: {
      source: 'md.comp.*-card.container.shadow-color = md.sys.color.shadow',
      whyNotExposed: 'the card does not expose a separate shadow-color leaf; its shadow follows md.sys.elevation, whose rows are tinted by the reading scope\'s md.sys.color.shadow (neutral tone 0 by default — byte-identical to the baked black strings)',
    },
    contentColor: {
      source: 'androidx CardColors: contentColor = contentColorFor(container) (on-surface for all three card containers); disabledContentColor = contentColor.copy(DisabledAlpha = 0.38)',
      whyNotExposed: 'nsh children own their colors — there is no content-color propagation through the card; the content color is already reported by the state-layer rule (the layer uses it). The disabled dim rides the filled fallback opacity and the disabled container rows',
    },
  },
} satisfies CardTokenData
