/**
 * List design data (L1), moved here from ./tokens.json — every key,
 * value and provenance record is preserved, including `$comment` and `source`.
 * The schema below is the data contract: a value edit changes one field, a
 * structural edit fails `nsh check` until the schema says which rows the
 * renderer and its tests may rely on.
 *
 * md.comp.list.* — the hub's two List sets. Every APPLIED row is a component TOKEN now: it lives as a reference/derivation/literal in ./tokens.ts under the hub's own row names (namespace comp.list.*, registration key 'list' — see that file's header for the complete row map and the expressive-variant ruling). THIS file keeps only: where the tables come from, the provenance per group, the androidx deltas, the measurements that are NOT token rows (renderer decisions, motion, dismiss thresholds), the behavior, and the rows transcribed-not-applied (the retired baseline rows, the single/typo height rows, the hub-deprecated divider rows, avatar/image/video sub-components, the drag/reorder rows, the ambiguous unselected trailing-icon row, the segmented container row and the unpublished focus-indicator numbers). Transcribed from the hub docs/components/lists/specs.md snapshot (2026-05-18: 'List - Common' md.comp.list, 171 tokens — the common set mixes BASELINE and EXPRESSIVE rows — plus 'List - Expand' md.comp.list.expand, 8 tokens) and cross-checked against androidx material3 ListItem.kt + ListItemDefaults.kt + tokens/ListTokens.kt (VERSION 29.0.0, snapshot fee45fa42fcd938da8c54fc9252e6a5af6709746). Source conflicts resolve per the token provenance notes: hub wins, androidx deltas recorded, never silently merged.
 *
 * Data only: type-only imports, no theme reads, no functions — the resolver
 * layer (./tokens.ts, ./index.tsx) projects these rows into `md.comp.*`
 * nodes. Plain objects, arrays and scalars keep the file JSON-exportable for
 * the future Rust data migration.
 */

import type { SpringToken } from '../../foundation/theme'

/** The shape every row of this family's design data must keep. */
interface ListTokenData {
  $comment: string
  version: number
  source: {
    hub: string
    androidx: string
  }
  apiMapping: {
    '$comment': string
    'headline': string
    'supporting': string
    'additive.overline': string
    'additive.trailingText': string
    'slots': string
    'selected': string
    'disabled': string
    'container': string
    'stateLayers': string
    'additive.expand': string
    'additive.longPress': string
  }
  provenance: {
    variantRuling: string
    container: string
    enabledContent: string
    selectedContent: string
    interaction: string
    disabled: string
    spacingAndHeights: string
    typography: string
    iconSizes: string
    shapes: string
    expand: string
    androidxDeltas: {
      selectedDisabledContainer: string
      interactionContent: string
      verticalPadding: string
      trailingSlotTypography: string
      colorMotion: string
    }
  }
  motion: {
    pressSpring: SpringToken
    pressSpringSource: string
  }
  expand: {
    $comment: string
    chipSize: number
    chipSizeSource: string
    glyphs: string
    motion: string
  }
  measurements: {
    $comment: string
    lineDerivation: string
    alignment: {
      centerBelowThreeLine: string
      topAtThreeLine: string
    }
    shapeTransition: string
    dismiss: {
      positionalThreshold: number
      positionalThresholdSource: string
      velocityThreshold: number
      velocityThresholdSource: string
      settleRule: string
      gesture: string
      settleSpring: SpringToken
      settleSpringSource: string
      background: string
      harnessDelta: string
    }
  }
  behavior: {
    pressFeedback: string
    pressGate: string
    shapeMorph: string
    a11y: string
    slotTargets: string
    textScaling: string
    trailingSlotTypography: string
    slots: string
  }
  notExposed: {
    $comment: string
    unselectedTrailingIcon: {
      rows: readonly (string)[]
      whyNotExposed: string
    }
    leadingAvatar: {
      rows: readonly (string)[]
      whyNotExposed: string
    }
    leadingImage: {
      rows: readonly (string)[]
      whyNotExposed: string
    }
    leadingVideo: {
      rows: readonly (string)[]
      whyNotExposed: string
    }
    dragged: {
      rows: readonly (string)[]
      whyNotExposed: string
    }
    segmentedContainer: {
      rows: readonly (string)[]
      whyNotExposed: string
    }
    supportingMultiline: {
      rows: readonly (string)[]
      whyNotExposed: string
    }
    focusIndicator: {
      rows: readonly (string)[]
      whyNotExposed: string
    }
  }
}

/** `list` design data — values transcribed with their sources in the records below. */
export const LIST_TOKEN_DATA = {
  $comment: 'md.comp.list.* — the hub\'s two List sets. Every APPLIED row is a component TOKEN now: it lives as a reference/derivation/literal in ./tokens.ts under the hub\'s own row names (namespace comp.list.*, registration key \'list\' — see that file\'s header for the complete row map and the expressive-variant ruling). THIS file keeps only: where the tables come from, the provenance per group, the androidx deltas, the measurements that are NOT token rows (renderer decisions, motion, dismiss thresholds), the behavior, and the rows transcribed-not-applied (the retired baseline rows, the single/typo height rows, the hub-deprecated divider rows, avatar/image/video sub-components, the drag/reorder rows, the ambiguous unselected trailing-icon row, the segmented container row and the unpublished focus-indicator numbers). Transcribed from the hub docs/components/lists/specs.md snapshot (2026-05-18: \'List - Common\' md.comp.list, 171 tokens — the common set mixes BASELINE and EXPRESSIVE rows — plus \'List - Expand\' md.comp.list.expand, 8 tokens) and cross-checked against androidx material3 ListItem.kt + ListItemDefaults.kt + tokens/ListTokens.kt (VERSION 29.0.0, snapshot fee45fa42fcd938da8c54fc9252e6a5af6709746). Source conflicts resolve per the token provenance notes: hub wins, androidx deltas recorded, never silently merged.',
  version: 3,
  source: {
    hub: 'md3-reference-hub docs/components/lists/specs.md — md.comp.list (List - Common, 171 rows: baseline + expressive), md.comp.list.expand (8 rows); measurements table (§Anatomy); guidelines.md §Usage/§Slots/§Behavior; accessibility.md',
    androidx: 'androidx-material3 ListItem.kt + ListItemDefaults.kt (defaultListItemColors, InteractiveListItem), tokens/ListTokens.kt (v29.0.0), internal/AnimatedShape.kt + internal MotionScheme wiring (ListItem.kt:1503-1505: colors on DefaultEffects, shape/elevation on FastSpatial)',
  },
  apiMapping: {
    '$comment': 'the pre-rebuild API predates the token sets; names are unchanged (backward compatible — playground/fixtures/search-view.tsx, library.tsx, visual-check.tsx and the search-view tests compile against them) and each surface is pinned to the set it now renders.',
    'headline': 'md.comp.list.list-item.label-text.* (body-large, on-surface) — the five column rows plus the derived `type` aggregate',
    'supporting': 'md.comp.list.list-item.supporting-text.* (body-medium, on-surface-variant) — kept one-line ellipsized (pre-rebuild contract); multiline supporting (androidx\'s second path to a three-line item) is recorded under notExposed.supportingMultiline',
    'additive.overline': 'md.comp.list.list-item.overline.* (label-small, on-surface-variant) — the anatomy\'s third text row; with `supporting` it makes the row three-line (88dp) per the androidx ListItemType derivation, applied verbatim',
    'additive.trailingText': 'md.comp.list.list-item.trailing-supporting-text.* (label-small, on-surface-variant) — the hub anatomy\'s \'Trailing text\' element; rendered left of the trailing slot per the anatomy order',
    'slots': 'leading/trailing widened from element-only to `IconName | JSX.Element` (the Button icon contract): a NAME is drawn by the component at md.comp.list.list-item.leading-icon.expressive.size / trailing-icon.expressive.size 20dp in the state\'s icon color (spec-true); an ELEMENT renders untouched (avatars, checkboxes, radios, switches compose per hub guidelines §Slots)',
    'selected': 'md.comp.list.list-item.selected.* applied as a CONTAINER treatment (secondary-container fill, on-secondary-container content) — the pre-rebuild build tinted only the headline primary on the surface container (prior-build delta)',
    'disabled': 'the hub\'s disabled content PAIRS applied per channel (on-surface @0.38; selected keeps the translucent on-surface container) — the pre-rebuild build dimmed the whole row to 40% opacity (prior-build delta; also hid the selected container entirely)',
    'container': 'md.comp.list.list-item.container.* — the List surface now carries the md.comp.list.container.shape corner-large shape (16) and the segmented variant (md.comp.list.segmented.gap 2dp, additive `variant` prop); the pre-rebuild List was a flat square w-full surface (prior-build delta)',
    'stateLayers': 'the pre-rebuild build drew hover/focus/pressed as a state-layer OVERLAY CHILD (banned by the rebuild architecture — lags LayoutAnimation on native); the rebuilt row carries them as its own state styles plus the single ripple strategy (Android native ripple, ported ./ripple ink elsewhere)',
    'additive.expand': 'md.comp.list.expand.* applied through the ListExpandGroup component (header row + folder-like children, corner-large group frame, the corner-full trailing-icon chip — see the provenance.expand block). Swipe-to-dismiss is NOT an md.comp.list set: androidx SwipeToDismissBox semantics, transcribed under measurements.dismiss',
    'additive.longPress': 'the foundation gesture set (docs/foundations/interaction/selection.md §Entering and exiting selection mode: \'To select an item and enter selection mode, long press the item\') — applied as the ListItem `onLongPress` pass-through; the mode\'s state machine is the caller\'s composition',
  },
  provenance: {
    variantRuling: 'The hub keeps baseline lists \'available\' but recommends the expressive variant (\'the expressive list variant is recommended for new designs\'). Every row that exists in an `.expressive.` form is applied from the EXPRESSIVE value (the shape ladder, the 20dp icon rows); the baseline counterparts are retired with the old ledger (git history). The pre-rebuild nsh List/ListItem rendered baseline values — apiMapping records each visual move.',
    container: 'md.comp.list.list-item.container.{color,elevation} + md.comp.list.container.shape + md.comp.list.segmented.gap — rows in ./tokens.ts. androidx ListTokens.ItemContainerColor/Elevation/ContainerShape/SegmentedGap agree on every value (surface, level0, corner.large, 2dp).',
    enabledContent: 'md.comp.list.list-item.{label-text,supporting-text,overline,trailing-supporting-text,leading-icon,trailing-icon}.color — label on-surface; supporting/overline/trailing-supporting and both icon slots on-surface-variant. androidx Item*Color agrees on every pair.',
    selectedContent: 'md.comp.list.list-item.selected.{container,label-text,supporting-text,trailing-supporting-text,overline,leading-icon,trailing-icon}.color — container secondary-container with ALL content on-secondary-container. androidx ItemSelected* agrees on every pair.',
    interaction: 'The hub prints the interaction rows per selection state: `list-item.<hover|focus|pressed>.{state-layer.{color,opacity},label-text.color,leading-icon.icon.color,trailing-icon.icon.color}` and the selected twin (`selected.<hover|focus|pressed>…`, note the selected icon rows drop the `.icon` segment). Each row is its own token; the state-layer opacities reference md.sys.state.<state>.state-layer-opacity (hover 0.08 / focus 0.10 / pressed 0.10). The pressed row IS the ink ripple. androidxDelta: androidx\'s InteractiveListItem ripples with the default content color (≈ on-surface) and does NOT recolor content per interaction; the hub rows are applied verbatim — which means the SELECTED hover/focus/pressed icon rows read on-surface while the selected rest icons read on-secondary-container (an apparent hub inconsistency, kept because the hub is authoritative).',
    disabled: 'The hub publishes a color + opacity PAIR per disabled channel (label-text/supporting-text/overline/leading-icon/trailing-icon at on-surface @0.38, state-layer at on-surface @0.1); the selected disabled set repeats the pairs and adds the container pair (on-surface @0.38) plus trailing-supporting-text. Each channel is its own token pair. androidx ItemDisabled* agrees on the content pairs, but its defaultListItemColors keeps the container surface (never dims, even selected) — the hub container row is applied, the androidx default recorded as androidxDelta. An unselected disabled container keeps surface (no row changes it; both sources agree). The disabled state-layer rows are unreachable (the engine skips hover/focus/active for disabled views) but published and read by the resolver\'s ripple composite, so a theme can still retune them.',
    spacingAndHeights: 'md.comp.list.list-item.{leading,trailing,top,bottom,between}-space = 16/16/10/10/12dp (androidx ListTokens.Item*Space agrees); md.comp.list.list-item.<one|two|three>-line.container.height = 56/72/88dp (androidx Item*ContainerHeight agrees). Heights render as MIN heights (androidx calculateHeight: max(default, padding + max slot height)) so oversized content grows the row. androidxDelta: androidx\'s internal content-padding constants (ListItemVerticalPadding 8dp, ListItemThreeLineVerticalPadding 12dp) predate/contradict the token rows — the hub 10/10 rows are applied.',
    typography: 'Each hub `*.type` row is published as its five COLUMN rows (`font`/`size`/`line-height`/`tracking`/`weight` referencing md.sys.typescale.<role>.<field>) plus the `type` aggregate DERIVED from exactly those columns: label-text = body-large, supporting-text = body-medium, overline = label-small, trailing-supporting-text = label-small. androidx ListTokens.Item*Font agrees on every role.',
    iconSizes: 'md.comp.list.list-item.leading-icon.expressive.size = trailing-icon.expressive.size = 20dp = androidx ItemLeadingIconExpressiveSize / ItemTrailingIconExpressiveSize; applied to icon NAMES (the component-drawn path). Caller ELEMENTS are untouched by either row.',
    shapes: 'md.comp.list.list-item.container.expressive.shape = extra-small (rest), hovered.container.expressive.shape = medium, focused.container.expressive.shape = large, pressed.container.expressive.shape = large, disabled.container.expressive.shape = extra-small, selected.container.expressive.shape = large, selected.disabled.container.expressive.shape = large, selected.hovered/focused/pressed.container.expressive.shape = large — all agree with androidx Item*ContainerExpressiveShape. The selected baseline `selected.container.shape = corner.large` is retired with the old ledger (git history). androidx animates between these shapes on MotionScheme FastSpatial (ListItem.kt:1504); the renderer projects that spring with theme springTransition (the Button corner-morph projection — AnimatedValue cannot bind borderRadius).',
    expand: 'md.comp.list.expand.* rows in ./tokens.ts: collapsed/expanded.list-item.trailing-icon.{container,icon}.color (surface / surface-container, icon on-surface in both), expanded.list-item.container.color = surface, expand.container.shape = corner.large, expand.trailing-icon.shape = corner.full. The set\'s `expanded.list-item.segmented.container.color` is not applied (see notExposed.segmentedContainer).',
    androidxDeltas: {
      selectedDisabledContainer: 'hub on-surface @0.38 vs androidx keeping the plain surface container (row applied, delta recorded)',
      interactionContent: 'hub recolors content per interaction state; androidx does not (rows applied, delta recorded)',
      verticalPadding: 'hub 10/10 top/bottom vs androidx internal 8/12 constants (hub applied)',
      trailingSlotTypography: 'androidx styles the ENTIRE trailing slot with ProvideTextStyleFromToken(trailing-supporting-text) — element children included; here only the trailingText prop carries label-small (element slots keep their own typography) — recorded deviation, composition-compatible',
      colorMotion: 'androidx animates state COLORS on MotionScheme DefaultEffects and the SHAPE on FastSpatial (ListItem.kt:1503-1505); one CSS transition carries both properties here, so colors ride the fast-spatial projection — a documented deviation, end states exact',
    },
  },
  motion: {
    pressSpring: 'fastSpatial',
    pressSpringSource: 'androidx ListItem.kt:1504 shapeAnimationSpec = MotionSchemeKeyTokens.FastSpatial — the shape morph (and with it, projected, the container color) rides spring fastSpatial (the Button corner-morph projection; AnimatedValue cannot bind borderRadius).',
  },
  expand: {
    $comment: 'The renderer decisions the md.comp.list.expand set is silent on (the set\'s ROWS are tokens in ./tokens.ts).',
    chipSize: 40,
    chipSizeSource: 'NOT in the pinned set — renderer decision: the corner-full chip wraps the expressive 20dp icon with 10dp side padding (item.top-space); the press target is the WHOLE header row (≥56dp, hub slot targets ≥48dp), so the chip is a state indicator, not a separate target',
    glyphs: 'expand-more collapsed / expand-less expanded — the token set names no glyphs; both are ./icon names; the swap records the state alongside the chip\'s color rows',
    motion: 'the reveal/collapse runs one LayoutAnimation spring (duration 250, springDamping 0.9 ≈ the fastSpatial projection over medium2 — the fab/floating-toolbar EXPAND_LAYOUT_SPRING precedent; Animated cannot bind height and native transitions have no width — the navigation-rail/tabs engine findings)',
  },
  measurements: {
    $comment: 'NOT token rows. Renderer decisions where the pinned sets are silent, androidx values for the dismiss gesture (no md.comp.list set exists for it), and derivation rules.',
    lineDerivation: 'androidx ListItemType: (overline && supporting) || multiline-supporting → three-line; overline || supporting → two-line; else one-line. Applied verbatim minus the multiline-supporting path (notExposed.supportingMultiline).',
    alignment: {
      centerBelowThreeLine: 'label/leading/trailing center-aligned vertically (hub measurements: \'Label alignment Center\'; \'when height is 88dp or taller: Top\')',
      topAtThreeLine: 'at the three-line 88dp height the content, leading and trailing slots TOP-align under the 10dp top space (hub measurements; androidx InteractiveListVerticalAlignmentBreakpoint = (88+72)/2 − 10 − 10 = 70 generalizes this to grown rows — the renderer switches exactly at three-line, the breakpoint formula recorded here as an androidxDelta)',
    },
    shapeTransition: 'md.sys.motion via androidx ListItem.kt:1504 FastSpatial — the shape morph (and with it, projected, the container color) rides spring fastSpatial (the Button corner-morph projection; AnimatedValue cannot bind borderRadius).',
    dismiss: {
      positionalThreshold: 56,
      positionalThresholdSource: 'androidx SwipeToDismissBoxDefaults.positionalThreshold = 56.dp (SwipeToDismissBox.kt:372-376)',
      velocityThreshold: 125,
      velocityThresholdSource: 'androidx DismissVelocityThreshold = 125.dp per second (SwipeToDismissBox.kt:405)',
      settleRule: 'androidx settles an anchored drag: the projected position (value + velocity·0.2 — the nsh gestures doc\'s documented snap-projection idiom) crossing the positional threshold picks the target; direction gates per SwipeToDismissBoxValue StartToEnd/EndToStart (the enableDismissFromStartToEnd/EndToStart params). velocityThreshold is transcribed from the androidx source (it feeds the DEPRECATED constructor\'s velocityThreshold path) but is not separately applied — the projection carries the velocity influence, the SwipeToDismissBox composable itself anchors on the positional threshold',
      gesture: 'the drag rides the slider\'s PanResponder recipe (claim on a horizontally dominant MOVE, never on touch-down) — the engine finding behind it: the bound-value pan (pan={{x}}) never engaged under app.drag when the finger lands on a pressable CHILD of the pan view (the only in-repo native-pan precedent, navigation-drawer, drags the pan view itself); the responder claim keeps the row\'s press alive and vertical scrolls win, matching the slider\'s scrolling-parent trade',
      settleSpring: 'defaultSpatial',
      settleSpringSource: 'renderer approximation, documented as such — androidx settles on the anchoredDraggable fling spring whose parameters are NOT in the pinned snapshot; defaultSpatial is applied as a navigation-grade settle motion (the drawer\'s enter/exit default-spatial spring precedent), not a press fastSpatial morph',
      background: 'androidx backgroundContent is a CALLER slot (\'stacked behind the content, exposed when the content is swiped\'; \'you can/should use the state to have different backgrounds on each side\') — SwipeToDismiss takes a `background` element slot; no md.comp.list color row applies, demos own the background styling',
      harnessDelta: 'the headless drag harness moves 10 points per display frame, so an app.drag always carries fling-level velocity — the projection rule makes ANY past-threshold drag dismiss headlessly; the spring-back path is covered by the direction gate (a blocked direction never dismisses)',
    },
  },
  behavior: {
    pressFeedback: 'single ripple strategy (./ripple header): the press host is the whole row when `onPress` is set (androidx interactive overloads ripple the whole item via combinedClickable; the STANDARD androidx ListItem has no interaction — the same rule here: rows without onPress render no ripple and no interaction state layers); Android native android.ripple at the pressed state-layer row\'s alpha, the ported ink from the press point elsewhere, clipped by the row\'s own (morphing) frame via overflow hidden; hover/focus state layers as flat blends on the element on every platform. Every rate is read from its own token row (md.comp.list.listItem.<selected.><hover|focus|pressed>.stateLayer.opacity).',
    pressGate: 'disabled rows keep the press host mounted but the engine\'s `disabled` blocks activation and skips hover/focus/active styles (androidx combinedClickable(enabled=false))',
    shapeMorph: 'rest extra-small → hover medium → focus/pressed large → selected large, spring fastSpatial (see provenance.shapes); the morph rides the same CSS transition as the container color (springTransition projection — AnimatedValue cannot bind borderRadius)',
    a11y: 'List role list; a pressable row reports role button with accessibilityState.selected/.disabled and accessibilityLabel = the headline (pre-rebuild contract preserved; androidx merges descendants into one semantics node and reports the same states; hub: Space/Enter activates, focus indicator secondary — the focus-indicator rows\' sys thickness/offset VALUES are unpublished, search-bar precedent: transcribed-not-applied, see notExposed.focusIndicator)',
    slotTargets: 'hub accessibility: slots are not accessible by default; target size ≥ 48dp — rows are ≥ 56dp tall and full-width; slotted interactive elements (checkbox etc.) are the caller\'s composition owning their own targets',
    textScaling: 'rows render minHeight semantics so scaled text grows the row (androidx calculateHeight); supporting text stays one line (numberOfLines 1, pre-rebuild contract)',
    trailingSlotTypography: 'androidx styles the ENTIRE trailing slot with the trailing-supporting-text token (ProvideTextStyleFromToken) — element children included; here only the trailingText prop carries label-small (element slots keep their own typography) — recorded deviation, composition-compatible',
    slots: 'hub guidelines: leading = visual/selection elements, content = the largest-width slot, trailing = actions/selection controls; only ONE selection interaction per item; the content column flexes (flex 1) so it stays the widest slot',
  },
  notExposed: {
    $comment: 'Hub rows with no channel in this renderer, or no role in the vendored sys tree — transcribed with their pinned values, never invented, never silently dropped.',
    unselectedTrailingIcon: {
      rows: [
        'md.comp.list.list-item.unselected.trailing-icon.color = md.sys.color.on-surface',
      ],
      whyNotExposed: 'the hub and androidx both carry the row, but it contradicts the applied `list-item.trailing-icon.color` on-surface-variant row and androidx\'s defaultListItemColors never reads it (trailing content resolves on-surface-variant); its selection-list context is unstated on the hub. Selection controls compose through the slots and own their colors.',
    },
    leadingAvatar: {
      rows: [
        'md.comp.list.list-item.leading-avatar.color = md.sys.color.primary-container',
        'md.comp.list.list-item.leading-avatar.shape = md.sys.shape.corner.full',
        'md.comp.list.list-item.leading-avatar.size = 40dp',
        'md.comp.list.list-item.leading-avatar-label.color = md.sys.color.on-primary-container',
        'md.comp.list.list-item.leading-avatar-label.type = md.sys.typescale.title-medium',
        'md.comp.list.list-item.leading-avatar-label.font = md.sys.typescale.title-medium.font',
        'md.comp.list.list-item.leading-avatar-label.line-height = md.sys.typescale.title-medium.line-height',
        'md.comp.list.list-item.leading-avatar-label.size = md.sys.typescale.title-medium.size',
        'md.comp.list.list-item.leading-avatar-label.tracking = md.sys.typescale.title-medium.tracking',
        'md.comp.list.list-item.leading-avatar-label.weight = md.sys.typescale.title-medium.weight',
      ],
      whyNotExposed: 'avatars compose through the leading slot (a caller element owning its colors); no Avatar primitive exists in the library.',
    },
    leadingImage: {
      rows: [
        'md.comp.list.list-item.leading-image.shape = md.sys.shape.corner.none',
        'md.comp.list.list-item.leading-image.expressive.shape = md.sys.shape.corner.small',
        'md.comp.list.list-item.leading-image.width = 56dp',
        'md.comp.list.list-item.leading-image.height = 56dp',
      ],
      whyNotExposed: 'images compose through the leading slot; the library has no Image primitive.',
    },
    leadingVideo: {
      rows: [
        'md.comp.list.list-item.leading-video.shape = md.sys.shape.corner.small',
        'md.comp.list.list-item.leading-video.width = 100dp',
        'md.comp.list.list-item.leading-video.height = 56dp',
        'md.comp.list.list-item.small.leading-video.width = 100dp',
        'md.comp.list.list-item.small.leading-video.height = 56dp',
        'md.comp.list.list-item.large.leading-video.width = 114dp',
        'md.comp.list.list-item.large.leading-video.height = 64dp',
      ],
      whyNotExposed: 'no video primitive in nsh; video thumbnails compose through the leading slot.',
    },
    dragged: {
      rows: [
        'md.comp.list.list-item.dragged.container.elevation = md.sys.elevation.level4',
        'md.comp.list.list-item.dragged.label-text.color = md.sys.color.on-surface',
        'md.comp.list.list-item.selected.dragged.label-text.color = md.sys.color.on-secondary-container',
        'md.comp.list.list-item.dragged.state-layer.color = md.sys.color.on-surface',
        'md.comp.list.list-item.dragged.state-layer.opacity = md.sys.state.dragged.state-layer-opacity',
        'md.comp.list.list-item.selected.dragged.state-layer.color = md.sys.color.on-surface',
        'md.comp.list.list-item.selected.dragged.state-layer.opacity = md.sys.state.dragged.state-layer-opacity',
        'md.comp.list.list-item.dragged.leading-icon.icon.color = md.sys.color.on-surface-variant',
        'md.comp.list.list-item.selected.dragged.leading-icon.color = md.sys.color.on-surface',
        'md.comp.list.list-item.dragged.trailing-icon.icon.color = md.sys.color.on-surface-variant',
        'md.comp.list.list-item.selected.dragged.trailing-icon.color = md.sys.color.on-surface',
        'md.comp.list.list-item.dragged.container.expressive.shape = md.sys.shape.corner.large',
        'md.comp.list.list-item.selected.dragged.container.expressive.shape = md.sys.shape.corner.large',
      ],
      whyNotExposed: 'the rows are baseline-only (\'Dragged (baseline only)\') and there is no drag/reorder interaction in scope.',
    },
    segmentedContainer: {
      rows: [
        'md.comp.list.list-item.segmented.container.color = md.sys.color.surface',
        'md.comp.list.expand.expanded.list-item.segmented.container.color = md.sys.color.surface',
      ],
      whyNotExposed: 'both rows carry the same surface value as the applied standard container rows, and ListItem/the expand group have no segmented channel (the List\'s `variant: "segmented"` only adds the 2dp row gap). Published-in-tokens would be a live override with no consumer, so the rows stay transcribed here.',
    },
    supportingMultiline: {
      rows: [
        'androidx ListItemType\'s multiline-supporting path (>30sp heuristic → three-line)',
      ],
      whyNotExposed: 'supporting is one-line ellipsized here (pre-rebuild contract); the hub heights make the geometry available if ever exposed.',
    },
    focusIndicator: {
      rows: [
        'md.comp.list.focus.indicator.color = md.sys.color.secondary',
        'md.comp.list.focus.indicator.thickness = md.sys.state.focus-indicator.thickness',
        'md.comp.list.focus.indicator.outline.offset = md.sys.state.focus-indicator.inner-offset',
      ],
      whyNotExposed: 'the color row IS published (comp.list.focus.indicator.color) and the two sys rows are published as addressable NULLs (sys.json focusIndicator note: neither snapshot publishes the numeric thickness/offset; sys models outerOffset where the hub names inner-offset). A null read renders no focus ring — the focus state layer is the cue — and no number is invented. WIRED through the native nsh outline channel (listFocusIndicator: outlineWidth/outlineColor/outlineOffset, the Switch/Carousel precedent): a theme assignment at both rows renders a real ring, so the two leaves have a real consumer, not just a ledger entry.',
    },
  },
} satisfies ListTokenData
