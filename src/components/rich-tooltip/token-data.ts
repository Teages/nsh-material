/**
 * RichTooltip design data (L1), moved here from ./tokens.json — every key,
 * value and provenance record is preserved, including `$comment` and `source`.
 * The schema below is the data contract: a value edit changes one field, a
 * structural edit fails `nsh check` until the schema says which rows the
 * renderer and its tests may rely on.
 *
 * rich: Split out of src/components/tooltip/tokens.json so the component owns its rows. THIS FILE now keeps only the NON-TOKEN records for the rich variant — the measurements tables (top 12 / bottom 8 / sides 16, the fixed 280 pill width, the 36dp action label, the two gaps), the behavior/persistence notes and the provenance. Every hub token row lives in ./tokens.ts under the `comp.richTooltip` namespace: 34 of the 35 `md.comp.rich-tooltip` rows (the 35th — container.surface-tint-layer.color — is hub-DEPRECATED and recorded in notExposed below, not published).
 *
 * Data only: type-only imports, no theme reads, no functions — the resolver
 * layer (./tokens.ts, ./index.tsx) projects these rows into `md.comp.*`
 * nodes. Plain objects, arrays and scalars keep the file JSON-exportable for
 * the future Rust data migration.
 */

/** The shape every row of this family's design data must keep. */
interface RichTooltipTokenData {
  $comment: string
  version: number
  source: {
    hub: string
    androidx: string
    splitFrom: string
  }
  rich: {
    container: {
      source: string
      elevationSource: string
      shapeSource: string
      shadowColorSource: string
      paddingH: number
      paddingHSource: string
      paddingTop: number
      paddingTopSource: string
      paddingBottom: number
      paddingBottomSource: string
      pillWidth: number
      pillWidthSource: string
    }
    subhead: {
      source: string
      typeRoleSource: string
      gapBelow: number
      gapBelowSource: string
    }
    supportingText: {
      source: string
      typeRoleSource: string
      gapBelowWithAction: number
      gapBelowWithActionSource: string
    }
    action: {
      source: string
      typeRoleSource: string
      minHeight: number
      minHeightSource: string
      hostPaddingH: number
      hostPaddingHSource: string
    }
  }
  naming: {
    $comment: string
    namespace: string
    segments: {
      'label-text': string
      'state-layer': string
      'supporting-text': string
      'shadow-color': string
      'surface-tint-layer': string
    }
    mappings: {
      'container.color': string
      'container.elevation': string
      'container.shadowColor': string
      'container.shape': string
      'subhead.color': string
      'subhead.font': string
      'subhead.lineHeight': string
      'subhead.size': string
      'subhead.tracking': string
      'subhead.weight': string
      'subhead.type': string
      'supportingText.color': string
      'supportingText.font': string
      'supportingText.lineHeight': string
      'supportingText.size': string
      'supportingText.tracking': string
      'supportingText.weight': string
      'supportingText.type': string
      'action.labelText.color': string
      'action.labelText.font': string
      'action.labelText.lineHeight': string
      'action.labelText.size': string
      'action.labelText.tracking': string
      'action.labelText.weight': string
      'action.labelText.type': string
      'action.hover.labelText.color': string
      'action.hover.stateLayer.color': string
      'action.hover.stateLayer.opacity': string
      'action.focus.labelText.color': string
      'action.focus.stateLayer.color': string
      'action.focus.stateLayer.opacity': string
      'action.pressed.labelText.color': string
      'action.pressed.stateLayer.color': string
      'action.pressed.stateLayer.opacity': string
    }
    jsonOnly: {
      'rich.container.paddingH/paddingTop/paddingBottom': string
      'rich.container.pillWidth': string
      'rich.subhead.gapBelow': string
      'rich.supportingText.gapBelowWithAction': string
      'rich.action.minHeight': string
      'rich.action.hostPaddingH': string
    }
    fallbacks: {
      'container.shadowColor': string
      'subhead.font': string
      'supportingText.font': string
      'action.labelText.font': string
    }
  }
  notApplied: {
    richMaxWidth: string
    containerShadowFollowsUnion: string
  }
  notExposed: {
    $comment: string
    surfaceTintLayer: {
      hubRow: string
      specValue: string
      reason: string
    }
    secondAction: string
    tooltipRole: string
    liveRegion: string
    pageLoadReveal: string
  }
  behavior: {
    keyboardActionFocus: string
    source: string
  }
}

/** `rich-tooltip` design data — values transcribed with their sources in the records below. */
export const RICH_TOOLTIP_TOKEN_DATA = {
  $comment: 'rich: Split out of src/components/tooltip/tokens.json so the component owns its rows. THIS FILE now keeps only the NON-TOKEN records for the rich variant — the measurements tables (top 12 / bottom 8 / sides 16, the fixed 280 pill width, the 36dp action label, the two gaps), the behavior/persistence notes and the provenance. Every hub token row lives in ./tokens.ts under the `comp.richTooltip` namespace: 34 of the 35 `md.comp.rich-tooltip` rows (the 35th — container.surface-tint-layer.color — is hub-DEPRECATED and recorded in notExposed below, not published).',
  version: 1,
  source: {
    hub: 'md3-reference-hub docs/components/tooltips/specs.md — token sets md.comp.plain-tooltip (9) + md.comp.rich-tooltip (35); the \'Plain tooltip measurements\' (container height 24dp, padding 8dp) and \'Rich tooltip measurements\' (top 12 / bottom 8 / left-right 16) tables; guidelines.md (usage, anatomy, placement: plain above at 4dp with a visual boundary / 8dp without, rich bottom-right with 8dp-increment adjustment, desktop centered below; behavior: hover on desktop / tap-and-hold on mobile, transient = gone 1.5 s after leaving the target region, one tooltip at a time, persistent rich via click or page load and \'Hovering doesn\'t trigger the tooltip\'); accessibility.md (Tooltip role or similar, keyboard Tab/Space/Enter, focus order, labeling); overview.md',
    androidx: 'androidx-material3 Tooltip.kt (PlainTooltip/RichTooltip composition + TooltipDefaults: plainTooltipMaxWidth 200, richTooltipMaxWidth 320, caretSize 16×8dp + caretShape default null, SpacingBetweenTooltipAndAnchor 4dp, TooltipMinWidth 40 / TooltipMinHeight 24, PlainTooltipContentPadding 8h/4v, RichTooltip horizontal 16 + HeightToSubheadFirstLine 28 + HeightFromSubheadToTextFirstLine 24 + TextBottomPadding 16 + ActionLabelMinHeight 36 + ActionLabelBottomPadding 8, RichTooltipColors, rememberTooltipState isPersistent guidance, TooltipBox FastSpatial-scale + FastEffects-alpha enter/exit) + internal/BasicTooltip.kt (TooltipDuration = 1500L, touch long-press show/dismiss-on-release, mouse Enter-show/Exit-dismiss, keyboard-focus show) + tokens/PlainTooltipTokens.kt + tokens/RichTooltipTokens.kt (v0_210)',
    splitFrom: 'src/components/tooltip/tokens.json',
  },
  rich: {
    container: {
      source: 'md.comp.rich-tooltip.container.* + the \'Rich tooltip measurements\' table. The FOUR spec rows are the `comp.richTooltip.container.*` tokens in ./tokens.ts (color / elevation / shadowColor / shape — elevation is the ROW so the component can re-tint it from shadowColor); the keys below are the measurements neither source publishes as a token row.',
      elevationSource: 'md.comp.rich-tooltip.container.elevation = md.sys.elevation.level2 = androidx RichTooltipTokens.ContainerElevation ElevationTokens.Level2 (agree) — the token leaf `comp.richTooltip.container.elevation` (an ElevationRow: dp + boxShadow), rendered by the pill through theme shadowWithColor(elevation.boxShadow, container.shadowColor())',
      shapeSource: 'md.comp.rich-tooltip.container.shape = md.sys.shape.corner.medium = androidx RichTooltipTokens.ContainerShape CornerMedium (agree); 12dp — the token leaf `comp.richTooltip.container.shape` (`medium`), read by the pill\'s frame via cornerRadius',
      shadowColorSource: 'md.comp.rich-tooltip.container.shadow-color = md.sys.color.shadow — a real role of the 35-role baseline scheme (neutral tone 0, #000000, the rgb the elevation strings bake in), so the leaf references it and shadowWithColor re-tints every elevation layer (consumed; see naming.fallbacks)',
      paddingH: 16,
      paddingHSource: 'measurements \'Left and right padding | 16dp\' = androidx RichTooltipHorizontalPadding 16.dp (agree)',
      paddingTop: 12,
      paddingTopSource: 'measurements \'Top padding | 12dp\' (androidx expresses the same geometry as the HeightToSubheadFirstLine 28dp first-baseline offset — 28 baseline ≈ 12 box gap under the 20px title-small line; the hub table is the applied value)',
      paddingBottom: 8,
      paddingBottomSource: 'measurements \'Bottom padding | 8dp\' = androidx ActionLabelBottomPadding 8.dp (agree on the with-action config the hub table measures); WITHOUT an action the androidx text box carries TextBottomPadding 16 to the edge — applied as the renderer\'s actionless bottom (see rich.supportingText.gapBelow)',
      pillWidth: 280,
      pillWidthSource: 'ENGINEERING approximation of richTooltipMaxWidth 320dp (notApplied.richMaxWidth): the engine measures absolutely-positioned children against the anchor\'s box, so the official intrinsic-up-to-320 sizing becomes a FIXED 280pt pill (the pre-rebuild value, kept — under the cap with margin)',
    },
    subhead: {
      source: 'md.comp.rich-tooltip.subhead.* (the API\'s `headline` prop — the hub anatomy\'s \'Subhead (optional)\'). All seven rows (color + font/line-height/size/tracking/weight and the `type` aggregate) are the `comp.richTooltip.subhead.*` tokens in ./tokens.ts; nothing about this row stays in the JSON.',
      typeRoleSource: 'md.comp.rich-tooltip.subhead.type = md.sys.typescale.title-small = androidx RichTooltipTokens.SubheadFont TitleSmall (agree) — column rows read from md.sys.type.titleSmall, `type` DERIVED from them via textStyleFromColumns',
      gapBelow: 4,
      gapBelowSource: 'DERIVED from androidx HeightFromSubheadToTextFirstLine = 24dp first-baseline-to-first-baseline; with the 20px title-small/body-medium line boxes the box-to-box gap is 24 − 20 = 4 (the pre-rebuild mt-1 kept). Compose\'s paddingFromBaseline has no nsh equivalent — approximation recorded',
    },
    supportingText: {
      source: 'md.comp.rich-tooltip.supporting-text.* — all seven rows (color + the five type columns + their `type` aggregate) are the `comp.richTooltip.supportingText.*` tokens in ./tokens.ts; nothing about this row stays in the JSON.',
      typeRoleSource: 'md.comp.rich-tooltip.supporting-text.type = md.sys.typescale.body-medium = androidx RichTooltipTokens.SupportingTextFont BodyMedium (agree). the prior-build change: the pre-rebuild body was body-SMALL — the rich set upgrades it to body-MEDIUM (spec-forced visual change)',
      gapBelowWithAction: 16,
      gapBelowWithActionSource: 'androidx TextBottomPadding = 16.dp — applied ONLY above an action row (androidx textVerticalPadding(subhead||action) branch); actionless pills close at the container\'s 8dp bottom row (hub table)',
    },
    action: {
      source: 'md.comp.rich-tooltip.action.* — ONE text-button action (the hub allows up to two; see notExposed.secondAction). All the published action rows are tokens in ./tokens.ts: `action.labelText.*` (color + the five type columns + the derived `type`) and `action.<hover|focus|pressed>.{labelText.color,stateLayer.color,stateLayer.opacity}`; the state-layer OPACITIES are the sys rows (md.sys.state.<state>.state-layer-opacity = 0.08/0.1/0.1) read as their own leaves.',
      typeRoleSource: 'md.comp.rich-tooltip.action.label-text.type = md.sys.typescale.label-large = androidx RichTooltipTokens.ActionLabelTextFont LabelLarge (agree)',
      minHeight: 36,
      minHeightSource: 'androidx ActionLabelMinHeight = 36.dp (the hub publishes no action-size row)',
      hostPaddingH: 12,
      hostPaddingHSource: 'ENGINEERING, not a token: neither snapshot publishes action padding rows (androidx delegates to TextButton defaults); the pre-rebuild host\'s 12px horizontal padding is kept',
    },
  },
  naming: {
    $comment: 'The rich variant owns the hub\'s `md.comp.rich-tooltip.*` namespace as `comp.richTooltip.*` (the `useCompTokens` NAME, i.e. the theme-override address), mirroring the plain variant\'s `comp.plainTooltip.*` in ../../tooltip/tokens.json. Multi-word hub ids are camelCased.',
    namespace: 'md.comp.rich-tooltip.*  →  comp.richTooltip.*',
    segments: {
      'label-text': 'labelText',
      'state-layer': 'stateLayer',
      'supporting-text': 'supportingText',
      'shadow-color': 'shadowColor',
      'surface-tint-layer': 'surfaceTintLayer (recorded only — deprecated, see notExposed)',
    },
    mappings: {
      'container.color': 'md.comp.rich-tooltip.container.color',
      'container.elevation': 'md.comp.rich-tooltip.container.elevation',
      'container.shadowColor': 'md.comp.rich-tooltip.container.shadow-color',
      'container.shape': 'md.comp.rich-tooltip.container.shape — the value moved out of this file into ./tokens.ts (`medium`)',
      'subhead.color': 'md.comp.rich-tooltip.subhead.color',
      'subhead.font': 'md.comp.rich-tooltip.subhead.font',
      'subhead.lineHeight': 'md.comp.rich-tooltip.subhead.line-height',
      'subhead.size': 'md.comp.rich-tooltip.subhead.size',
      'subhead.tracking': 'md.comp.rich-tooltip.subhead.tracking',
      'subhead.weight': 'md.comp.rich-tooltip.subhead.weight',
      'subhead.type': 'md.comp.rich-tooltip.subhead.type (TYPOGRAPHY — DERIVED from the five column rows via textStyleFromColumns)',
      'supportingText.color': 'md.comp.rich-tooltip.supporting-text.color',
      'supportingText.font': 'md.comp.rich-tooltip.supporting-text.font',
      'supportingText.lineHeight': 'md.comp.rich-tooltip.supporting-text.line-height',
      'supportingText.size': 'md.comp.rich-tooltip.supporting-text.size',
      'supportingText.tracking': 'md.comp.rich-tooltip.supporting-text.tracking',
      'supportingText.weight': 'md.comp.rich-tooltip.supporting-text.weight',
      'supportingText.type': 'md.comp.rich-tooltip.supporting-text.type (TYPOGRAPHY — DERIVED from the five column rows)',
      'action.labelText.color': 'md.comp.rich-tooltip.action.label-text.color',
      'action.labelText.font': 'md.comp.rich-tooltip.action.label-text.font',
      'action.labelText.lineHeight': 'md.comp.rich-tooltip.action.label-text.line-height',
      'action.labelText.size': 'md.comp.rich-tooltip.action.label-text.size',
      'action.labelText.tracking': 'md.comp.rich-tooltip.action.label-text.tracking',
      'action.labelText.weight': 'md.comp.rich-tooltip.action.label-text.weight',
      'action.labelText.type': 'md.comp.rich-tooltip.action.label-text.type (TYPOGRAPHY — DERIVED from the five column rows)',
      'action.hover.labelText.color': 'md.comp.rich-tooltip.action.hover.label-text.color',
      'action.hover.stateLayer.color': 'md.comp.rich-tooltip.action.hover.state-layer.color',
      'action.hover.stateLayer.opacity': 'md.comp.rich-tooltip.action.hover.state-layer.opacity',
      'action.focus.labelText.color': 'md.comp.rich-tooltip.action.focus.label-text.color',
      'action.focus.stateLayer.color': 'md.comp.rich-tooltip.action.focus.state-layer.color',
      'action.focus.stateLayer.opacity': 'md.comp.rich-tooltip.action.focus.state-layer.opacity',
      'action.pressed.labelText.color': 'md.comp.rich-tooltip.action.pressed.label-text.color',
      'action.pressed.stateLayer.color': 'md.comp.rich-tooltip.action.pressed.state-layer.color',
      'action.pressed.stateLayer.opacity': 'md.comp.rich-tooltip.action.pressed.state-layer.opacity',
    },
    jsonOnly: {
      'rich.container.paddingH/paddingTop/paddingBottom': '16 / 12 / 8 — the hub \'Rich tooltip measurements\' table (androidx\'s constants agree)',
      'rich.container.pillWidth': '280 — the recorded engineering approximation of richTooltipMaxWidth 320 (notApplied.richMaxWidth)',
      'rich.subhead.gapBelow': '4 — derived from androidx HeightFromSubheadToTextFirstLine 24dp',
      'rich.supportingText.gapBelowWithAction': '16 — androidx TextBottomPadding',
      'rich.action.minHeight': '36 — androidx ActionLabelMinHeight',
      'rich.action.hostPaddingH': '12 — engineering (no hub row)',
    },
    fallbacks: {
      'container.shadowColor': 'md.sys.color.shadow is a role of the 35-role baseline scheme (neutral tone 0, #000000 — the rgb the elevation strings bake in). The token references it; shadowWithColor re-tints the elevation\'s baked shadow layers from it (consumed; no pixel verification).',
      'subhead.font': 'null — the hub references md.sys.typescale.title-small.font, but this repo\'s sys.type rows carry no font family (host default font).',
      'supportingText.font': 'null — same gap (body-medium).',
      'action.labelText.font': 'null — same gap (label-large).',
    },
  },
  notApplied: {
    richMaxWidth: 'androidx richTooltipMaxWidth 320dp + the official intrinsic sizing — approximated with a FIXED 280dp pill width (the pre-rebuild engine constraint: an absolute auto-width pill collapses to the anchor\'s box and wraps one word per line; 280 sits under the 320 cap). Recorded, not silently merged',
    containerShadowFollowsUnion: 'androidx applies the elevation shadow to the CARET-UNIONED outline; nsh\'s boxShadow follows the rectangular pill frame (the caret is an overlaid rotated square) — a rendering approximation recorded in ../../tooltip/tokens.json behavior.caret.platformNotes',
  },
  notExposed: {
    $comment: 'Rows of the hub\'s 35-row rich set that are deliberately NOT token leaves in ./tokens.ts. Each records why, so \'not published\' is never mistaken for \'forgotten\'.',
    surfaceTintLayer: {
      hubRow: 'md.comp.rich-tooltip.container.surface-tint-layer.color',
      specValue: 'md.sys.color.surface-tint',
      reason: 'The hub\'s own annotation, verbatim: \'Deprecated as part of the update from opacity based surfaces to tonal surfaces. Surfaces no longer use surface-tint layers for tinting, please use the desired surface role directly as the container color.\' A dead `surfaceTintLayer` leaf would invite overrides that paint nothing (the pill\'s fill IS container.color), so the row is transcribed here and nowhere else.',
    },
    secondAction: 'hub rich configurations: \'up to two buttons\' — the API carries ONE action (the pre-rebuild RichTooltipAction shape; androidx\'s RichTooltip action slot is a single composable too)',
    tooltipRole: 'hub accessibility.md: \'Tooltips should have the Tooltip role, or similar\' — nsh AccessibilityRole has no tooltip value (engine type union); the pill carries the label as its accessibilityLabel (text channel) and takes no role',
    liveRegion: 'the tooltip message should reach assistive tech when shown — KNOWN FRAMEWORK GAP (the snackbar/text-field precedent): no live-region/announce primitive. androidx has the SAME gap in the snapshot: PlainTooltipInternal wraps the semantics in \'TODO(b/496338253): Remove this function once bug where tooltip text is not announced by a11y screen readers is resolved\' — recorded, not faked',
    pageLoadReveal: 'hub persistent-rich \'appears when the page loads and a new feature is being explained\' — reachable via the CONTROLLED trigger (open=true at mount); no separate auto-reveal API',
  },
  behavior: {
    keyboardActionFocus: 'APPLIED (verified recheck): androidx forces the actionable popup focusable so Tab from the anchor enters the action. nsh\'s wrapper is already a Tab stop on macOS/web; its onBlur now defers the focus-reveal dismissal one turn, and the action\'s own onFocus cancels it (focus-within). Tabbing wrapper → action keeps the pill mounted and Space/Return activates the action; the next Tab (action → following stop) runs the deferred check and dismisses. The test `focus-within: Tab moves from the persistent wrapper to its action...` drives a real macOS Tab traversal and a real activation. Windows/Linux/GPUI still do not Tab between pressables (elements.md), a platform boundary.',
    source: 'androidx Tooltip.kt `if (hasAction && it.isTab) { forceKeyboardFocusable = true; return true }` + hub accessibility.md focus order (top to bottom between interactive elements) and the Tab/Space/Enter table',
  },
} satisfies RichTooltipTokenData
