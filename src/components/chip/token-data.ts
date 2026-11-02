/**
 * Chip design data (L1), moved here from ./tokens.json — every key,
 * value and provenance record is preserved, including `$comment` and `source`.
 * The schema below is the data contract: a value edit changes one field, a
 * structural edit fails `nsh check` until the schema says which rows the
 * renderer and its tests may rely on.
 *
 * The Chip family's token PROVENANCE and non-token data. Every hub ROW now lives in ./tokens.ts under the hub's own name, in FOUR registration namespaces: comp.assistChip.* (md.comp.assist-chip), comp.filterChip.* (md.comp.filter-chip), comp.inputChip.* (md.comp.input-chip) and comp.suggestionChip.* (md.comp.suggestion-chip). This file keeps the sources, the androidx deltas, the non-token MEASUREMENTS (edge/between paddings, 48dp targets), the behavior/motion notes, and the rows that are transcribed but not applied (notExposed/deprecated). Transcribed from the hub components/chips/specs.md snapshot (2026-05-18) and cross-checked against androidx material3: tokens AssistChipTokens.kt + FilterChipTokens.kt + InputChipTokens.kt + SuggestionChipTokens.kt (VERSION 7_0_1), tokens/ChipsTokens.kt (VERSION 37.2.1 — Expressive-era shape rows) and Chip.kt (content padding/arrangement, AnimatingChipContent motion specs, role semantics). The hub wins on conflicts; deltas are recorded, never silently merged.
 *
 * Data only: type-only imports, no theme reads, no functions — the resolver
 * layer (./tokens.ts, ./index.tsx) projects these rows into `md.comp.*`
 * nodes. Plain objects, arrays and scalars keep the file JSON-exportable for
 * the future Rust data migration.
 */

import type { CornerToken, RoleName, SpringToken } from '../../foundation/theme'

/** The shape every row of this family's design data must keep. */
interface ChipTokenData {
  $comment: string
  version: number
  source: {
    hub: string
    androidx: string
  }
  apiMapping: {
    $comment: string
    variant: string
    selected: string
    icon: string
    elevated: string
    onDelete: string
    deleteLabel: string
    onPress: string
    noSizeProps: string
    noAvatarProp: string
  }
  geometry: {
    shapeMorph: {
      $comment: string
      appliesTo: readonly (string)[]
      shape: CornerToken | 'full'
      selectedShape: CornerToken | 'full'
      pressedShape: CornerToken | 'full'
      resolved: {
        shape: number
        selectedShape: number
        pressedShape: number
      }
      precedence: readonly (string)[]
      spring: SpringToken
      source: string
    }
    spacing: {
      source: string
      edge: number
      edgeWithElement: number
      between: number
    }
    chipTarget: {
      source: string
      min: number
    }
    deleteTarget: {
      source: string
      min: number
    }
    $comment: string
  }
  stateLayerOpacity: string
  focusIndicator: {
    color: RoleName
    colorSource: string
    thicknessToken: string
    outerOffsetToken: string
    status: string
  }
  behavior: {
    minTouchTarget: number
    chipHitSlop: number
    chipHitSlopSource: string
    deleteHitSlop: number
    deleteHitSlopSource: string
    pressRouting: string
    a11yRoles: string
    removeAction: string
  }
  motion: {
    check: string
    androidxDelta: string
    shapeMorph: {
      $comment: string
      shape: CornerToken | 'full'
      selectedShape: CornerToken | 'full'
      pressedShape: CornerToken | 'full'
      resolved: {
        shape: number
        selectedShape: number
        pressedShape: number
      }
      precedence: readonly (string)[]
      spring: SpringToken
      source: string
      transitionApproximation: string
    }
    container: string
  }
  notExposed: {
    $comment: string
    avatar: {
      source: string
      conflict: string
      whyNotExposed: string
      tokenPaths: string
    }
    surfaceTint: string
    inputLegacyRows: string
    filterDeprecatedIconRows: string
    dragged: {
      source: string
      tokenPaths: string
      whyNotExposed: string
    }
    shadowColor: string
    focusIndicatorTokenPaths: string
  }
}

/** `chip` design data — values transcribed with their sources in the records below. */
export const CHIP_TOKEN_DATA = {
  $comment: 'The Chip family\'s token PROVENANCE and non-token data. Every hub ROW now lives in ./tokens.ts under the hub\'s own name, in FOUR registration namespaces: comp.assistChip.* (md.comp.assist-chip), comp.filterChip.* (md.comp.filter-chip), comp.inputChip.* (md.comp.input-chip) and comp.suggestionChip.* (md.comp.suggestion-chip). This file keeps the sources, the androidx deltas, the non-token MEASUREMENTS (edge/between paddings, 48dp targets), the behavior/motion notes, and the rows that are transcribed but not applied (notExposed/deprecated). Transcribed from the hub components/chips/specs.md snapshot (2026-05-18) and cross-checked against androidx material3: tokens AssistChipTokens.kt + FilterChipTokens.kt + InputChipTokens.kt + SuggestionChipTokens.kt (VERSION 7_0_1), tokens/ChipsTokens.kt (VERSION 37.2.1 — Expressive-era shape rows) and Chip.kt (content padding/arrangement, AnimatingChipContent motion specs, role semantics). The hub wins on conflicts; deltas are recorded, never silently merged.',
  version: 2,
  source: {
    hub: 'md3-reference-hub docs/components/chips/specs.md — md.comp.assist-chip (51 tokens) / md.comp.filter-chip (107) / md.comp.input-chip (107) / md.comp.suggestion-chip (51) + the four Measurements tables + states images; guidelines.md (chips aren\'t buttons, sets, 48dp density floor); overview.md (Aug 2024 update: \'Updated stroke color from outline to outline variant\'); accessibility.md (remove action is its own action, 48x48 targets); docs/components/badges/specs.md — md.comp.badge (13 tokens) + Measurements + guidelines.md (\'anchored inside the icon bounding box; width expands, keeps the same placement\')',
    androidx: 'androidx-material3 tokens/AssistChipTokens.kt + FilterChipTokens.kt + InputChipTokens.kt + SuggestionChipTokens.kt (VERSION 7_0_1) + tokens/ChipsTokens.kt (VERSION 37.2.1) + Chip.kt (ChipContent padding + arrangement, AnimatingChipContent fade/expand specs, Role.Button/Role.Checkbox semantics, ContentPadding 8dp + HorizontalElementsPadding 8dp) + tokens/BadgeTokens.kt (VERSION 0_103) + Badge.kt (Badge min-size/padding, BadgedBox 6/6 and 12/14 offsets)',
  },
  apiMapping: {
    $comment: 'the pre-rebuild API (variant/label/icon/selected/elevated/onDelete/deleteLabel/disabled/onPress/testID/class/style) stays; icon upgrades to the Button precedent (name | element).',
    variant: '"assist" | "filter" | "input" | "suggestion" — the hub\'s four token sets, one per API value, each its own component-token namespace (comp.assistChip / comp.filterChip / comp.inputChip / comp.suggestionChip)',
    selected: 'filter: the set\'s selected/unselected rows AND the leading-slot check contract (hub anatomy lists the leading icon; guidelines: a selected filter chip shows \'a checkmark … appended at the starting edge of the chip\'s label\'). input: the set\'s OWN selected rows (the hub update introduced them — secondary-container fill, outline width 0, recolored content; the leading icon STAYS and recolors to primary, so no check swap). assist/suggestion: their sets define NO selected rows — the legacy \'selected styles as a selected filter chip\' borrow is KEPT and resolves the filterChip selected/unselected COLORS while keeping the variant\'s own flat/elevated form ladder (a recorded borrow, not a hub row of those sets).',
    icon: 'upgraded to the Button precedent: an icon NAME renders at the 18dp token size colored by the variant\'s per-state leading-icon rows; an element stays the documented escape hatch that owns its size and color (the legacy semantic for elements)',
    elevated: 'the hub elevated sets — assist/suggestion/filter: container surface-container-low, elevation L1 rest / L2 hover / L1 focus / L1 pressed, NO outline rows. Input has NO elevated set: the prop is ignored there (legacy semantic kept, and now hub-true).',
    onDelete: 'the trailing ✕ (remove) affordance of the input set\'s trailing-icon slot; usable with any variant for backward compatibility — assist/suggestion define no trailing-icon rows, so their general trailing slot reads the explicit COMPONENT-EXTENSION rows comp.<assistChip|suggestionChip>.withTrailingIcon.trailingIcon.* (recorded in ./tokens.ts\'s header and below).',
    deleteLabel: 'accessibility label for the remove action (hub accessibility: the remove action is a separate focusable action inside the chip)',
    onPress: 'the chip press. androidx marks non-selectable chips Role.Button and selectables Role.Checkbox; the API keeps role=button + accessibilityState.selected (aria-pressed semantics) for backward compatibility — delta recorded in behavior.a11yRoles',
    noSizeProps: 'every hub set defines ONE container (32dp) — no expressive chip size ladder exists; nothing to expose',
    noAvatarProp: 'input-chip avatar rows exist in the hub (md.comp.input-chip.with-avatar.*) but the legacy API has no avatar slot; transcribed under notExposed.avatar — exposing one is a separate API decision',
  },
  geometry: {
    shapeMorph: {
      $comment: 'androidx ChipShapes resolved to the 32dp chip. Applied through the opt-in ChipProps.shapes on filter (including elevated filter) and input; assist/suggestion ignore it because androidx gives them no ChipShapes overload. Without shapes the hub default 8dp applies at every state.',
      appliesTo: [
        'filter',
        'input',
      ],
      shape: 'medium',
      selectedShape: 'full',
      pressedShape: 'small',
      resolved: {
        shape: 12,
        selectedShape: 16,
        pressedShape: 8,
      },
      precedence: [
        'pressed',
        'selected',
        'rest',
      ],
      spring: 'fastSpatial',
      source: 'ChipsTokens.kt:57-58 PressedShape = ShapeKeyTokens.CornerSmall; :76-77 SelectedShape = CornerFull; :101-102 UnselectedShape = CornerMedium. ShapeTokens.kt:70 CornerMedium RoundedCornerShape(12.dp), :72 CornerSmall RoundedCornerShape(8.dp), :79 CornerValueMedium 12dp, :81 CornerValueSmall 8dp; Shapes.kt:332/380 CornerFull = CornerSize(100) -> CircleShape (16dp on the 32dp chip, ChipsTokens.kt:53 Height 32dp). Chip.kt:4208-4221 ChipShapes(shape, selectedShape, pressedShape = selectedShape); :4268-4282 shapeByInteraction pressed > selected > rest; :3312 defaultAnimationSpec = MotionSchemeKeyTokens.FastSpatial; internal/AnimatedShape.kt:81-120 corner-size lerp with FastSpatial.',
    },
    spacing: {
      source: 'hub Measurements per set: \'Left/right padding 16dp\', \'Left/right padding with icon 8dp\', \'Padding between elements 8dp\' (input: \'Left/right padding for icon 8dp\'); androidx Chip.kt renders the same geometry — AssistChipDefaults.ContentPadding horizontal 8 + HorizontalElementsPadding 8 arrangement spacing, with ChipContent always laying a 0dp leading spacer so the spacing also applies at the edges (8+8=16 plain, 8 with an element). Non-token measurements: they stay here, not in ./tokens.ts.',
      edge: 16,
      edgeWithElement: 8,
      between: 8,
    },
    chipTarget: {
      source: 'hub accessibility.md density floor \'48x48\' + Measurements target rows; sys.json a11y.minTouchTarget = 48 — hitSlopForTarget(32, 32) = 8 lifts the 32dp chip (the legacy hitSlop value, now spec-derived)',
      min: 48,
    },
    deleteTarget: {
      source: 'hub Input chip Measurements \'Target size for close icon: Min 48dp\'; sys.json a11y.minTouchTarget = 48 — hitSlopForTarget(18, 18) = 15 lifts the 18dp ✕ glyph',
      min: 48,
    },
    $comment: 'The hub\'s MEASUREMENT-table values that are not token rows. The container height/shape and the icon sizes ARE token rows now (container.height / container.shape / with-icon.icon.size / with-leading-icon.leading-icon.size / with-trailing-icon.trailing-icon.size in ./tokens.ts); the outline widths and the elevation ladders are the flat/elevated ROW leaves there too.',
  },
  stateLayerOpacity: 'hover/focus/pressed rows reference md.sys.state.{hover,focus,pressed}.state-layer-opacity — resolved through ./theme STATE_LAYER_OPACITY (sys.json: 0.08 / 0.1 / 0.1), never duplicated here',
  focusIndicator: {
    color: 'secondary',
    colorSource: 'md.comp.*-chip.focus.indicator.color = md.sys.color.secondary; androidx FocusIndicatorColor = Secondary (all four sets)',
    thicknessToken: 'md.sys.state.focus-indicator.thickness',
    outerOffsetToken: 'md.sys.state.focus-indicator.outer-offset',
    status: 'transcribed as comp.<set>.focus.indicator.{color,thickness,outline.offset} token rows. color = secondary (hub row); thickness/outer-offset reference the sys rows, whose values are NOT published by either snapshot (sys.json focusIndicator note), so they stay the addressable null. APPLIED through the native nsh outline channel (chipFocusIndicator → outlineWidth/outlineColor/outlineOffset, the Switch/Carousel precedent): the null defaults draw no ring, so a theme that assigns both rows renders a real ring; no numeric value is invented and the chip\'s container outline stays a border.',
  },
  behavior: {
    minTouchTarget: 48,
    chipHitSlop: 8,
    chipHitSlopSource: 'hitSlopForTarget(32, 32) — the 32dp container lifted to the 48dp floor (geometry.chipTarget); equals the legacy hitSlop 8',
    deleteHitSlop: 15,
    deleteHitSlopSource: 'hitSlopForTarget(18, 18) — the 18dp ✕ lifted to the hub\'s 48dp close-icon target (geometry.deleteTarget)',
    pressRouting: 'presses reach only the innermost pressable view (nsh touch-and-gestures.md) — pressing the ✕ fires onDelete WITHOUT the chip\'s onPress (the components.test fx-chip contract, preserved)',
    a11yRoles: 'androidx marks non-selectable chips Role.Button and selectable chips Role.Checkbox; the API keeps role=button + accessibilityState.selected (aria-pressed semantics) on filter chips with onPress (legacy) — delta recorded, not changed',
    removeAction: 'hub accessibility.md: the remove action is its own focusable action inside the chip (its own press host + accessibility label here)',
  },
  motion: {
    check: 'the selected check is resident and springs in (scale + opacity) on the scoped fastEffects spring (md.sys.motion.spring.fast.effects) (./motion \'selection pops\'), fading out over EXIT_OVERLAY (the §338 exit pairing) on deselect — the radio.tsx/segmented-button precedent kept verbatim; values start from the mount state so a chip mounted selected doesn\'t play the entrance',
    androidxDelta: 'androidx AnimatingChipContent animates icon enter/exit with fadeIn SlowEffects / fadeOut FastEffects / expand FastSpatial / shrink DefaultEffects, and the morphing ChipShapes animate the press shape on FastSpatial — the nsh port keeps the precedent springs (FastEffects + the §338 exit) for content; the opt-in shapes path applies FastSpatial to the container shape transition; delta recorded',
    shapeMorph: {
      $comment: 'APPLIED for filter/elevated-filter/input when ChipProps.shapes is set. The default chip path has no shapes prop, so the hub 8dp static corner still wins there. The CSS transition is a native approximation of androidx AnimatedShapeState: nsh transitions the borderRadius SHAPE group on springTransition(fastSpatial), not a per-frame shape lerp. reduceMotion() zeroes the morph transition duration (CSS transitions do not follow the setting natively).',
      shape: 'medium',
      selectedShape: 'full',
      pressedShape: 'small',
      resolved: {
        shape: 12,
        selectedShape: 16,
        pressedShape: 8,
      },
      precedence: [
        'pressed',
        'selected',
        'rest',
      ],
      spring: 'fastSpatial',
      source: 'Chip.kt:3312 MotionSchemeKeyTokens.FastSpatial; internal/AnimatedShape.kt:81-120 Animatable + Interpolatable.lerp; ChipsTokens.kt:57-58/76-77/101-102; ShapeTokens.kt:70/72/79/81; Shapes.kt:332/380; Chip.kt:4208-4221/4268-4282',
      transitionApproximation: 'nsh maps transitionProperty borderRadius to TransitionProps::SHAPE (nsh-core style.rs:2167-2169), and SHAPE lerps border_radius, corner_radius, border widths and outline width together (transition.rs:711-725,770-785). AndroidX animates the corner shape but not the stroke width, so enabling borderRadius in the chip transition also animates the selected 1dp -> 0 outline width. Recorded approximation; end states are exact.',
    },
    container: 'backgroundColor/borderColor/boxShadow transition on springTransition(fastEffects) — an engineering choice keyed to ./motion; no chip container-color duration token exists in the hub sets',
  },
  notExposed: {
    $comment: 'rows transcribed for completeness with no consumer in the backward-compatible API. The COMPONENT-EXTENSION trailing rows for assist/suggestion are NOT here — they are named, consumed and documented in ./tokens.ts.',
    avatar: {
      source: 'md.comp.input-chip.with-avatar.avatar.size = 24dp + avatar.shape = md.sys.shape.corner.full + with-avatar.disabled.avatar.opacity 0.38; hub Measurements \'Avatar size 24dp, Avatar shape 12dp corner radius, Left padding for avatar 4dp, Right padding for avatar 8dp\'; androidx AvatarSize 24dp / AvatarShape CornerFull',
      conflict: 'INTRA-HUB: the token table says corner.full, the Measurements table says \'12dp corner radius\' — the token table wins (normative data); 24dp at corner-full = 12dp radius anyway, so the rendered value agrees either way',
      whyNotExposed: 'the legacy API has no avatar slot; the hub rows stay addressable (comp.inputChip.withAvatar.*) but no renderer consumes them',
      tokenPaths: 'comp.inputChip.withAvatar.avatar.{size,shape} + comp.inputChip.withAvatar.disabled.avatar.opacity',
    },
    surfaceTint: 'md.comp.assist-chip.container.surface-tint-layer.color (and the filter container.surface-tint rows) are hub-flagged [Deprecated] (\'surfaces no longer use surface-tint layers\') — not applied; md.sys.color.shadow rows (elevated.container.shadow-color, filter container.shadow-color) ride the md.sys.elevation rows, which follow the now-real md.sys.color.shadow role (neutral tone 0)',
    inputLegacyRows: 'the pre-update generic input rows (outline.color md.sys.color.outline @1dp, label-text on-surface-variant, hover/focus/pressed generics) are hub-flagged \'replace with the newly added … selected/unselected tokens\' — superseded by md.comp.chip.input, recorded only',
    filterDeprecatedIconRows: 'md.comp.filter-chip.with-icon.unselected.icon.color / with-icon.selected.icon.color rows are hub-flagged deprecated (\'Established distinct leading and trailing icon tokens… use corresponding token added for leading and trailing instead\') — the with-leading-icon / with-trailing-icon rows are applied',
    dragged: {
      source: 'md.comp.*-chip.dragged.* — container.elevation level4, label-text.color per selection/content row, state-layer.color and state-layer.opacity = md.sys.state.dragged.state-layer-opacity (0.16, sys.json); assist/suggestion also publish with-icon/with-leading-icon.dragged.icon.color',
      tokenPaths: 'comp.<assistChip|suggestionChip>.dragged.* (container.elevation, labelText.color, stateLayer.{color,opacity}) + their withIcon/withLeadingIcon.dragged.icon/leadingIcon.color ; comp.filterChip.{unselected,selected}.dragged.* + comp.filterChip.dragged.container.elevation + comp.filterChip.with{Leading,Trailing}Icon.dragged.* + comp.filterChip.dragged.container.elevation ; comp.inputChip.{unselected,selected}.dragged.* + comp.inputChip.dragged.container.elevation + comp.inputChip.with{Leading,Trailing}Icon.dragged.*',
      whyNotExposed: 'nsh has no drag interaction and the legacy component never exposed one; the rows stay addressable for a future drag API',
    },
    shadowColor: 'md.comp.*-chip.container.shadow-color / md.comp.filter-chip.elevated.container.shadow-color reference md.sys.color.shadow — now a real role (neutral tone 0). The chip does not expose a separate shadow-color leaf; its shadow follows the md.sys.elevation rows, which are tinted by the reading scope\'s md.sys.color.shadow.',
    focusIndicatorTokenPaths: 'comp.<assistChip|filterChip|inputChip|suggestionChip>.focus.indicator.{color,thickness,outline.offset} — color consumed only as the transcribed row; thickness/offset are NULL (see focusIndicator above).',
  },
} satisfies ChipTokenData
