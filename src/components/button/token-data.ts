/**
 * Button design data (L1), moved here from ./tokens.json — every key,
 * value and provenance record is preserved, including `$comment` and `source`.
 * The schema below is the data contract: a value edit changes one field, a
 * structural edit fails `nsh check` until the schema says which rows the
 * renderer and its tests may rely on.
 *
 * md.comp.button.* — the NON-COLOR columns (sizes, shapes, elevation, springs) plus the toggle shape rules. The COLOR tables (md.comp.button.<variant>.{container,content,stateLayer,outline} and their disabled/toggle rows) are component TOKENS now: they live as references and derivations in ./tokens.ts, transcribed from the hub components/buttons/specs.md snapshot (2026-05-21) and cross-checked against androidx material3 tokens v0_11_0. Source conflicts resolve per the token provenance notes: the hub sets requirements; androidx deltas are recorded there and in the definition's header, never silently merged.
 *
 * Data only: type-only imports, no theme reads, no functions — the resolver
 * layer (./tokens.ts, ./index.tsx) projects these rows into `md.comp.*`
 * nodes. Plain objects, arrays and scalars keep the file JSON-exportable for
 * the future Rust data migration.
 */

import type { CornerToken, ElevationLevel, SpringToken, TypeRole } from '../../foundation/theme'

/** The shape every row of this family's design data must keep. */
interface ButtonTokenData {
  $comment: string
  version: number
  source: {
    hub: string
    androidx: string
  }
  toggle: {
    selectedShapeRule: string
    textNote: string
    filledUnselectedNote: string
    outlinedSelectedNote: string
  }
  size: {
    xs: {
      height: number
      outlineWidth: number
      typeRole: TypeRole
      iconSize: number
      shapeRound: CornerToken | 'full'
      shapeSquare: CornerToken | 'full'
      leadingSpace: number
      trailingSpace: number
      iconLabelSpace: number
      pressedShape: CornerToken | 'full'
      pressSpring: SpringToken
      selectedShapeRound: CornerToken | 'full'
      selectedShapeSquare: CornerToken | 'full'
    }
    sm: {
      height: number
      outlineWidth: number
      typeRole: TypeRole
      iconSize: number
      shapeRound: CornerToken | 'full'
      shapeSquare: CornerToken | 'full'
      leadingSpace: number
      trailingSpace: number
      iconLabelSpace: number
      pressedShape: CornerToken | 'full'
      pressSpring: SpringToken
      selectedShapeRound: CornerToken | 'full'
      selectedShapeSquare: CornerToken | 'full'
    }
    md: {
      height: number
      outlineWidth: number
      typeRole: TypeRole
      iconSize: number
      shapeRound: CornerToken | 'full'
      shapeSquare: CornerToken | 'full'
      leadingSpace: number
      trailingSpace: number
      iconLabelSpace: number
      pressedShape: CornerToken | 'full'
      pressSpring: SpringToken
      selectedShapeRound: CornerToken | 'full'
      selectedShapeSquare: CornerToken | 'full'
    }
    lg: {
      height: number
      outlineWidth: number
      typeRole: TypeRole
      iconSize: number
      shapeRound: CornerToken | 'full'
      shapeSquare: CornerToken | 'full'
      leadingSpace: number
      trailingSpace: number
      iconLabelSpace: number
      pressedShape: CornerToken | 'full'
      pressSpring: SpringToken
      selectedShapeRound: CornerToken | 'full'
      selectedShapeSquare: CornerToken | 'full'
    }
    xl: {
      height: number
      outlineWidth: number
      typeRole: TypeRole
      iconSize: number
      shapeRound: CornerToken | 'full'
      shapeSquare: CornerToken | 'full'
      leadingSpace: number
      trailingSpace: number
      iconLabelSpace: number
      pressedShape: CornerToken | 'full'
      pressSpring: SpringToken
      selectedShapeRound: CornerToken | 'full'
      selectedShapeSquare: CornerToken | 'full'
    }
  }
  variant: {
    filled: {
      elevation: {
        rest: ElevationLevel
        focus: ElevationLevel
        pressed: ElevationLevel
      }
      hoverElevation: {
        level: ElevationLevel
        status: string
      }
      hasToggle: boolean
    }
    tonal: {
      elevation: {
        rest: ElevationLevel
        focus: ElevationLevel
        pressed: ElevationLevel
      }
      hoverElevation: {
        level: ElevationLevel
        status: string
      }
      hasToggle: boolean
    }
    elevated: {
      elevation: {
        rest: ElevationLevel
        focus: ElevationLevel
        pressed: ElevationLevel
        disabled: ElevationLevel
      }
      hoverElevation: {
        level: ElevationLevel
        status: string
      }
      hasToggle: boolean
    }
    outlined: {
      elevation: {
        rest: ElevationLevel
        focus: ElevationLevel
        pressed: ElevationLevel
      }
      hasToggle: boolean
    }
    text: {
      elevation: {
        rest: ElevationLevel
        focus: ElevationLevel
        pressed: ElevationLevel
      }
      hasToggle: boolean
    }
  }
  behavior: {
    minWidth: number
    minWidthSource: string
    withIconStartPadding: string
    contentVerticalPadding: string
  }
}

/** `button` design data — values transcribed with their sources in the records below. */
export const BUTTON_TOKEN_DATA = {
  $comment: 'md.comp.button.* — the NON-COLOR columns (sizes, shapes, elevation, springs) plus the toggle shape rules. The COLOR tables (md.comp.button.<variant>.{container,content,stateLayer,outline} and their disabled/toggle rows) are component TOKENS now: they live as references and derivations in ./tokens.ts, transcribed from the hub components/buttons/specs.md snapshot (2026-05-21) and cross-checked against androidx material3 tokens v0_11_0. Source conflicts resolve per the token provenance notes: the hub sets requirements; androidx deltas are recorded there and in the definition\'s header, never silently merged.',
  version: 1,
  source: {
    hub: 'md3-reference-hub docs/components/buttons/specs.md — md.comp.button.(xsmall|small|medium|large|xlarge) and md.comp.button.(filled|tonal|elevated|outlined|text)',
    androidx: 'androidx-material3 tokens v0_11_0 (selected/toggle rows cross-checked against ButtonTokens.kt + ToggleButton.kt defaults)',
  },
  toggle: {
    selectedShapeRule: 'hub specs.md \'When selected\': a toggle\'s resting shape inverts — a round-config button rests on the per-size selected.container.shape.round (medium/medium/large/extra-large/extra-large) and a square-config one on corner.full; the pressed shape still wins while pressed',
    textNote: 'there is no toggle text button (hub specs.md states: \'There is no toggle text button\'; the text token set has no selected rows — text.toggle is null by data)',
    filledUnselectedNote: 'the hub color table gives the toggle-filled UNSELECTED state different colors from the default filled button (surface-container/on-surface-variant vs primary/on-primary); androidx ToggleButtonDefaults.colors uses FilledButtonTokens.UnselectedContainerColor (surface-container) — sources agree',
    outlinedSelectedNote: 'the selected outlined toggle has a filled inverse-surface container and no outline rows (the fill replaces the border — androidx OutlinedToggleButtonDefaults.border returns null when checked); its selected disabled container is on-surface@0.1 (md.comp.button.outlined.selected.disabled.container.color, shared 0.1 opacity)',
  },
  size: {
    xs: {
      height: 32,
      outlineWidth: 1,
      typeRole: 'labelLarge',
      iconSize: 20,
      shapeRound: 'full',
      shapeSquare: 'medium',
      leadingSpace: 12,
      trailingSpace: 12,
      iconLabelSpace: 8,
      pressedShape: 'small',
      pressSpring: 'fastSpatial',
      selectedShapeRound: 'medium',
      selectedShapeSquare: 'full',
    },
    sm: {
      height: 40,
      outlineWidth: 1,
      typeRole: 'labelLarge',
      iconSize: 20,
      shapeRound: 'full',
      shapeSquare: 'medium',
      leadingSpace: 16,
      trailingSpace: 16,
      iconLabelSpace: 8,
      pressedShape: 'small',
      pressSpring: 'fastSpatial',
      selectedShapeRound: 'medium',
      selectedShapeSquare: 'full',
    },
    md: {
      height: 56,
      outlineWidth: 1,
      typeRole: 'titleMedium',
      iconSize: 24,
      shapeRound: 'full',
      shapeSquare: 'large',
      leadingSpace: 24,
      trailingSpace: 24,
      iconLabelSpace: 8,
      pressedShape: 'medium',
      pressSpring: 'fastSpatial',
      selectedShapeRound: 'large',
      selectedShapeSquare: 'full',
    },
    lg: {
      height: 96,
      outlineWidth: 2,
      typeRole: 'headlineSmall',
      iconSize: 32,
      shapeRound: 'full',
      shapeSquare: 'extraLarge',
      leadingSpace: 48,
      trailingSpace: 48,
      iconLabelSpace: 12,
      pressedShape: 'large',
      pressSpring: 'fastSpatial',
      selectedShapeRound: 'extraLarge',
      selectedShapeSquare: 'full',
    },
    xl: {
      height: 136,
      outlineWidth: 3,
      typeRole: 'headlineLarge',
      iconSize: 40,
      shapeRound: 'full',
      shapeSquare: 'extraLarge',
      leadingSpace: 64,
      trailingSpace: 64,
      iconLabelSpace: 16,
      pressedShape: 'large',
      pressSpring: 'fastSpatial',
      selectedShapeRound: 'extraLarge',
      selectedShapeSquare: 'full',
    },
  },
  variant: {
    filled: {
      elevation: {
        rest: 'level0',
        focus: 'level0',
        pressed: 'level0',
      },
      hoverElevation: {
        level: 'level1',
        status: 'hub marks this token \'No longer part of the design spec\' — not applied',
      },
      hasToggle: true,
    },
    tonal: {
      elevation: {
        rest: 'level0',
        focus: 'level0',
        pressed: 'level0',
      },
      hoverElevation: {
        level: 'level1',
        status: 'hub marks this token \'No longer part of the design spec\' — not applied',
      },
      hasToggle: true,
    },
    elevated: {
      elevation: {
        rest: 'level1',
        focus: 'level1',
        pressed: 'level1',
        disabled: 'level0',
      },
      hoverElevation: {
        level: 'level2',
        status: 'hub marks this token \'No longer part of the design spec\' — not applied',
      },
      hasToggle: true,
    },
    outlined: {
      elevation: {
        rest: 'level0',
        focus: 'level0',
        pressed: 'level0',
      },
      hasToggle: true,
    },
    text: {
      elevation: {
        rest: 'level0',
        focus: 'level0',
        pressed: 'level0',
      },
      hasToggle: false,
    },
  },
  behavior: {
    minWidth: 58,
    minWidthSource: 'androidx ButtonDefaults.MinWidth (not in the hub token tables)',
    withIconStartPadding: 'androidx reduces the baseline (40dp) start padding to 16dp when a leading icon is present (ButtonDefaults.ButtonWithIconStartpadding); the per-size leading-space tokens already encode this value for sm, so the token value is used uniformly — recorded in the token provenance notes',
    contentVerticalPadding: 'irrelevant with fixed container heights (content is centered)',
  },
} satisfies ButtonTokenData
