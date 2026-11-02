/**
 * Checkbox design data (L1), moved here from ./tokens.json — every key,
 * value and provenance record is preserved, including `$comment` and `source`.
 * The schema below is the data contract: a value edit changes one field, a
 * structural edit fails `nsh check` until the schema says which rows the
 * renderer and its tests may rely on.
 *
 * md.comp.checkbox.* — the NON-COLOR columns (geometry, the mixed dash's size, behavior and motion) plus the api/notExposed notes. The COLOR and GEOMETRY tables are component TOKENS now: they live as references/derivations/literals in ./tokens.ts under the hub's own row names (container/icon/state-layer dimensions; unselected|selected and error.unselected|error.selected sets with hover/focus/pressed groups; unselected.disabled / selected.disabled rows), transcribed from the hub components/checkbox/specs.md snapshot (2026-05-18) and cross-checked against androidx material3 tokens/CheckboxTokens.kt (VERSION 14_1_0) + Checkbox.kt. This JSON stays the single numeric source for the geometry the token definitions publish. `naming` is the canonical TS-path ← hub-row table.
 *
 * Data only: type-only imports, no theme reads, no functions — the resolver
 * layer (./tokens.ts, ./index.tsx) projects these rows into `md.comp.*`
 * nodes. Plain objects, arrays and scalars keep the file JSON-exportable for
 * the future Rust data migration.
 */

import type { CornerToken } from '../../foundation/theme'

/** The shape every row of this family's design data must keep. */
interface CheckboxTokenData {
  $comment: string
  version: number
  source: {
    hub: string
    androidx: string
  }
  apiMapping: {
    '$comment': string
    'checked': string
    'onChange(next: boolean)': string
    'error': string
    'noLabelProp': string
    'noIconProp': string
    'noSizeOrShapeProps': string
  }
  geometry: {
    container: {
      source: string
      size: number
      corner: number
    }
    icon: {
      source: string
      size: number
    }
    stateLayer: {
      source: string
      size: number
      shape: CornerToken | 'full'
    }
  }
  mixed: {
    $comment: string
    dashWidth: number
    dashWidthSource: string
    dashHeight: number
    dashHeightSource: string
    dashCap: string
    dashCapSource: string
  }
  stateLayerOpacity: string
  focusIndicator: {
    thicknessToken: string
    outerOffsetToken: string
    status: string
  }
  notExposed: {
    $comment: string
    redundantErrorOutlineWidthRows: {
      source: string
      whyNotExposed: string
    }
    checkStrokeWidth: {
      source: string
      whyNotExposed: string
    }
  }
  behavior: {
    minTouchTarget: number
    minTouchTargetSource: string
    stateLayerTarget: string
    pressSemantics: string
    adjacentLabel: string
    keyboard: string
    a11yState: string
  }
  motion: {
    $comment: string
    check: string
    androidxDelta: string
    boxColorTransition: string
    pressPop: string
    pressedFeedback: string
  }
  naming: {
    $comment: string
    namespace: string
    segments: {
      'state-layer': string
    }
    normalized: {
      'selected.disabled.outline.width': string
    }
    fallbacks: {
      '$comment': string
      'unselected.container.color (rest and all interactions)': string
      'selected.outline.color': string
      'selected.hover|focus|pressed.outline.color': string
      'error.unselected.container.color': string
      'error.selected.outline.color': string
      'error.*.hover|focus|pressed.icon.color': string
      'unselected.disabled.outline.color': string
    }
  }
}

/** `checkbox` design data — values transcribed with their sources in the records below. */
export const CHECKBOX_TOKEN_DATA = {
  $comment: 'md.comp.checkbox.* — the NON-COLOR columns (geometry, the mixed dash\'s size, behavior and motion) plus the api/notExposed notes. The COLOR and GEOMETRY tables are component TOKENS now: they live as references/derivations/literals in ./tokens.ts under the hub\'s own row names (container/icon/state-layer dimensions; unselected|selected and error.unselected|error.selected sets with hover/focus/pressed groups; unselected.disabled / selected.disabled rows), transcribed from the hub components/checkbox/specs.md snapshot (2026-05-18) and cross-checked against androidx material3 tokens/CheckboxTokens.kt (VERSION 14_1_0) + Checkbox.kt. This JSON stays the single numeric source for the geometry the token definitions publish. `naming` is the canonical TS-path ← hub-row table.',
  version: 1,
  source: {
    hub: 'md3-reference-hub docs/components/checkbox/specs.md — md.comp.checkbox (81 tokens) + measurements table + color/states sections; guidelines.md (parent-child indeterminate semantics); accessibility.md (label selection, 48dp targets, keyboard); overview.md (\'New indeterminate states as well as error states\')',
    androidx: 'androidx-material3 tokens/CheckboxTokens.kt (VERSION 14_1_0) + Checkbox.kt (CheckboxColors.defaultCheckboxColors composition, rippleColor = indicatorColor(state), drawCheck gravitation, colorAnimationSpecForState)',
  },
  apiMapping: {
    '$comment': 'the pre-rebuild API (checked/onChange/disabled/accessibilityLabel/testID/class/style) stays; the hub\'s error states are the one new capability.',
    'checked': 'boolean | "mixed" — androidx ToggleableState Off/On/Indeterminate; "mixed" renders the indeterminate dash and announces accessibilityState.checked = "mixed" (indeterminate)',
    'onChange(next: boolean)': 'press semantics: a boolean checkbox flips; a MIXED one selects all (onChange(true)) — hub guidelines: \'Checking an indeterminate checkbox checks all child items\'. Parents derive checked from their children (the component stays controlled).',
    'error': 'NEW prop (additive) — the hub error rows: unselected.error.outline.color, selected.error.container.color, selected.error.icon.color + the error state-layer rows (now component tokens in ./tokens.ts). No error+mixed rows exist in either source, so an error mixed box renders the plain mixed rows (the definition\'s header records it).',
    'noLabelProp': 'hub anatomy is exactly two parts — container + icon; the adjacent text label is the CALLER\'s element (accessibility.md: users select the text label OR the checkbox; the label color does not change while selected — the color row lives with the component colors in ./tokens.ts). androidx TriStateCheckbox likewise takes no label. No label slot in the API.',
    'noIconProp': 'the checkbox\'s icon IS the check/dash mark (hub anatomy part 2); there is no caller icon slot to keep compatible or add.',
    'noSizeOrShapeProps': 'the hub defines ONE size (18dp container / 40dp state layer / 48dp target, corner 2dp) — no expressive size ladder, no shape variant; nothing to expose',
  },
  geometry: {
    container: {
      source: 'md.comp.checkbox.container.width/height/size + container.shape (\'rounded corners 2dp\'); androidx ContainerSize = 18dp, ContainerShape = RoundedCornerShape(2dp)',
      size: 18,
      corner: 2,
    },
    icon: {
      source: 'md.comp.checkbox.icon.size = 18dp; androidx IconSize = 18dp; hub measurements \'Icon alignment: Center-aligned\'',
      size: 18,
    },
    stateLayer: {
      source: 'md.comp.checkbox.state-layer.size = 40dp + state-layer.shape = md.sys.shape.corner.full; androidx StateLayerSize = 40dp, StateLayerShape = CornerFull',
      size: 40,
      shape: 'full',
    },
  },
  mixed: {
    $comment: 'androidx behavior evidence — the hub ships no indeterminate (mixed) rows. The COLOR resolution (mixed renders through the SELECTED token rows, disabled through disabled.checked) lives in ./tokens.ts; this block keeps the mark\'s non-color geometry.',
    dashWidth: 9,
    dashWidthSource: 'androidx Checkbox.kt drawCheck: with crossCenterGravitation = 1 (Indeterminate) the check path\'s three points lerp onto y = 0.5 — a centered line from 25% to 75% of the container width = 9dp at 18dp. The 2dp SQUARE stroke cap visually extends the glyph ±1dp; the flat bar models the 9dp path',
    dashHeight: 2,
    dashHeightSource: 'the check stroke width — androidx CheckboxDefaults.StrokeWidth = 2dp (checkmarkStroke), the same 2dp the hub transcribes for the outline',
    dashCap: 'square',
    dashCapSource: 'androidx draws the check stroke with StrokeCap.Square — the bar renders square-ended; the legacy rounded-full ends are superseded',
  },
  stateLayerOpacity: 'hover/focus/pressed rows reference md.sys.state.{hover,focus,pressed}.state-layer-opacity — resolved through ./theme STATE_LAYER_OPACITY (sys.json state.stateLayerOpacity: 0.08 / 0.1 / 0.1), never duplicated here',
  focusIndicator: {
    thicknessToken: 'md.sys.state.focus-indicator.thickness',
    outerOffsetToken: 'md.sys.state.focus-indicator.outer-offset',
    status: 'notExposed — the numeric thickness/offset values are in NEITHER snapshot (sys.json focusIndicator note); nsh renders the focus STATE LAYER only (button.tsx / segmented-button.tsx precedent). The focus-indicator COLOR row (md.sys.color.secondary) is a color column and is recorded with the component\'s colors in ./tokens.ts, not rendered. Recorded, not applied.',
  },
  notExposed: {
    $comment: 'official rows transcribed for completeness with no slot in the renderer — exposing them is a separate API decision.',
    redundantErrorOutlineWidthRows: {
      source: 'unselected.error.(hover|focus|pressed).outline.width — hub-flagged \'Redundant values. Please use md.comp.checkbox.unselected.outline.width or md.comp.checkbox.selected.outline.width tokens instead.\'',
      whyNotExposed: 'the plain width rows already carry the 2dp; nothing to expose',
    },
    checkStrokeWidth: {
      source: 'androidx CheckboxDefaults.StrokeWidth = 2dp (the outline stroke AND the checkmark stroke, StrokeCap.Square)',
      whyNotExposed: 'the mark renders through ./icon\'s procedural \'check\' (lineWidth 2 on the 24-grid → 1.5dp at size 18, round caps); icon.tsx is wave-1-owned, so the exact 2dp square-cap stroke is a RECORDED deviation, not configurable. The 2dp measurement lives in color.mixed.dashHeight for the dash, which IS drawn as a plain view',
    },
  },
  behavior: {
    minTouchTarget: 48,
    minTouchTargetSource: 'hub measurements \'Target size: 48dp\' = sys.json a11y.minTouchTarget; androidx draws Modifier.minimumInteractiveComponentSize(). The 40dp state-layer host lifts with hitSlopForTarget(40, 40) = 4',
    stateLayerTarget: 'the 40dp corner-full circle is the press host (the state layer itself); the 18dp box is centered in it (hub measurements: icon/box center-aligned)',
    pressSemantics: 'tri-state press rule (hub guidelines parent-child section): boolean flips via onChange(!checked); mixed selects all (onChange(true)). There is no built-in cycle: parents derive checked from their children and fan the resolved boolean out — yielding mixed → all → none → mixed as children change',
    adjacentLabel: 'hub guidelines/accessibility: the adjacent text label is on-surface and stays on-surface in every state; users must be able to select the label OR the checkbox — the label is the caller\'s element (API note in apiMapping.noLabelProp)',
    keyboard: 'hub accessibility keyboard table: Space or Enter activates the focused checkbox (nsh press machinery delivers both to role="checkbox" hosts)',
    a11yState: 'accessibilityState.checked carries true/false/"mixed" ("mixed" announces indeterminate) + .disabled',
  },
  motion: {
    $comment: 'the hub checkbox token set defines NO motion rows; androidx supplies the evidence, and the library\'s established selection-motion precedents (./motion) fill the gaps. All entries are recorded deviations, not transcribed tokens.',
    check: 'the mark layer is resident (radio.tsx dot precedent): scale + opacity spring in on the scoped fastEffects spring (md.sys.motion.spring.fast.effects) (./motion \'selection pops\') and fade out over EXIT_OVERLAY (200ms emphasized-accelerate, the §338 exit pairing); values start from the mount state so a checkbox mounted checked doesn\'t play the entrance',
    androidxDelta: 'androidx animates the check DRAW FRACTION along the path (MotionSchemeKeyTokens.DefaultSpatial) with a 100ms snap delay leaving Off, and MORPHS the check into the dash via crossCenterGravitation; nsh renders Icon + View marks, so the morph is approximated by the resident-check/dash swap (legacy mechanism, kept)',
    boxColorTransition: 'the box\'s backgroundColor/borderColor transition approximates a spring via theme.ts springTransition; androidx colorAnimationSpecForState: box OUT = FastEffects, box IN = DefaultEffects — a CSS transition cannot branch per direction, so FastEffects is applied for both (recorded delta)',
    pressPop: 'the legacy expressive toggle pop (squash to 0.85 over DURATION.short2/EASING_STANDARD, spring back on the scoped fastSpatial spring (md.sys.motion.spring.fast.spatial)) is kept for parity — no hub or androidx token defines it',
    pressedFeedback: 'single ripple strategy (./ripple header): Android native android.ripple at the pressed row color @ md.sys.state.pressed.state-layer-opacity; the ported ink on every other platform, clipped by the 40dp circle itself (overflow hidden); hover/focus state layers on every platform',
  },
  naming: {
    $comment: 'Multi-word hub ids are camelCased; this block records the path mapping and the one normalized row segment.',
    namespace: 'md.comp.checkbox.*  →  comp.checkbox.*',
    segments: {
      'state-layer': 'stateLayer',
    },
    normalized: {
      'selected.disabled.outline.width': 'hub spells this row selected.disabled.container.outline.width (a redundant `container` segment); the value is the same 0dp, so the TS path drops the redundant segment',
    },
    fallbacks: {
      '$comment': 'Leaves the hub does not print for that exact row, and how they are filled without inventing a spec value.',
      'unselected.container.color (rest and all interactions)': 'null — the hub prints no unselected container row (transparent box)',
      'selected.outline.color': 'null — the hub prints only selected.outline.width = 0 (no border to draw)',
      'selected.hover|focus|pressed.outline.color': 'null — the interaction rows print only the 0dp width',
      'error.unselected.container.color': 'null — the hub prints no error unselected container row',
      'error.selected.outline.color': 'null + width 0 — the error selected row prints only the width',
      'error.*.hover|focus|pressed.icon.color': 'the set rest icon color — the hub prints the interaction icon rows equal to rest; separate leaves keep them addressable',
      'unselected.disabled.outline.color': 'a derive(withAlpha(on-surface, 0.38)) — the hub prints on-surface with no outline-opacity row; the 0.38 dim is the disabled-container opacity the pre-migration row applied (kept pixel-equal)',
    },
  },
} satisfies CheckboxTokenData
