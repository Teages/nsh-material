/**
 * NavigationDrawer design data (L1), moved here from ./tokens.json — every key,
 * value and provenance record is preserved, including `$comment` and `source`.
 * The schema below is the data contract: a value edit changes one field, a
 * structural edit fails `nsh check` until the schema says which rows the
 * renderer and its tests may rely on.
 *
 * md.comp.navigation-drawer — the drawer's PROVENANCE, non-token measurements, behaviors and transcribed-not-applied rows. Every hub ROW (container width/height/shape, both sheet fills + elevations, the indicator geometry, icon size, both TYPOGRAPHY rows, every color and state-layer row, the focus-indicator rows and the three interaction opacities) is a component TOKEN now: it lives as a reference/derivation/literal in ./tokens.ts under the hub's own row names (namespace comp.navigationDrawer.*, see that file's header for the row map). This file keeps: where the tables come from, the hub's Expressive-variant note, the androidx deltas, the api/naming rulings, the measurements that are NOT token rows, the behavior/motion notes, and the rows the hub publishes that are transcribed-not-applied (the deprecated rows, the large-badge-label set, the bottom-sheet shape). Transcribed from the hub docs/components/navigation-drawer/specs.md (2026-05-18 snapshot) and cross-checked against androidx material3 NavigationDrawer.kt + tokens/NavigationDrawerTokens.kt + Scrim.kt (v0_11_0). Source conflicts resolve per the token provenance notes: the hub table wins over annotations and over androidx; divergences live in androidxDelta and in the definition's header, with evidence.
 *
 * Data only: type-only imports, no theme reads, no functions — the resolver
 * layer (./tokens.ts, ./index.tsx) projects these rows into `md.comp.*`
 * nodes. Plain objects, arrays and scalars keep the file JSON-exportable for
 * the future Rust data migration.
 */

/** The shape every row of this family's design data must keep. */
interface NavigationDrawerTokenData {
  $comment: string
  version: number
  source: {
    hub: string
    androidx: string
  }
  provenance: {
    expressiveVariant: string
    containers: string
    itemContent: string
    indicator: string
    labelType: string
    headline: string
    stateLayers: string
    focusIndicator: string
    scrim: string
  }
  container: {
    $comment: string
    elementSpace: number
    elementSpaceSource: string
    headlineBottomSpace: number
    headlineBottomSpaceSource: string
  }
  item: {
    $comment: string
    contentLeadingSpace: number
    contentLeadingSpaceSource: string
    contentTrailingSpace: number
    contentTrailingSpaceSource: string
    iconLabelSpace: number
    iconLabelSpaceSource: string
    badgeGap: number
    badgeGapSource: string
  }
  measurements: {
    $comment: string
    itemInset: string
    sectionLabelPad: string
  }
  naming: {
    $comment: string
    modal: string
    standard: string
    dismissible: string
  }
  drawerRulings: {
    inactivePressedLayer: string
  }
  motion: {
    $comment: string
    selection: string
    overlay: string
  }
  behavior: {
    pressFeedback: string
    target: string
    dismissal: string
    escape: string
    a11y: string
    scrolling: string
    icons: string
  }
  androidxDelta: {
    $comment: string
    modalElevation: string
    containerShape: string
    contentTrailingSpace: string
    scrim: string
    hiddenState: string
    minDrawerWidth: string
  }
  notExposed: {
    $comment: string
    largeBadgeLabel: {
      source: string
      whyNotExposed: string
    }
    focusIndicatorValues: {
      source: string
      whyNotExposed: string
    }
    bottomShape: {
      source: string
      whyNotExposed: string
    }
    hiddenState: string
    predictiveBack: {
      source: string
      whyNotExposed: string
    }
  }
}

/** `navigation-drawer` design data — values transcribed with their sources in the records below. */
export const NAVIGATION_DRAWER_TOKEN_DATA = {
  $comment: 'md.comp.navigation-drawer — the drawer\'s PROVENANCE, non-token measurements, behaviors and transcribed-not-applied rows. Every hub ROW (container width/height/shape, both sheet fills + elevations, the indicator geometry, icon size, both TYPOGRAPHY rows, every color and state-layer row, the focus-indicator rows and the three interaction opacities) is a component TOKEN now: it lives as a reference/derivation/literal in ./tokens.ts under the hub\'s own row names (namespace comp.navigationDrawer.*, see that file\'s header for the row map). This file keeps: where the tables come from, the hub\'s Expressive-variant note, the androidx deltas, the api/naming rulings, the measurements that are NOT token rows, the behavior/motion notes, and the rows the hub publishes that are transcribed-not-applied (the deprecated rows, the large-badge-label set, the bottom-sheet shape). Transcribed from the hub docs/components/navigation-drawer/specs.md (2026-05-18 snapshot) and cross-checked against androidx material3 NavigationDrawer.kt + tokens/NavigationDrawerTokens.kt + Scrim.kt (v0_11_0). Source conflicts resolve per the token provenance notes: the hub table wins over annotations and over androidx; divergences live in androidxDelta and in the definition\'s header, with evidence.',
  version: 2,
  source: {
    hub: 'md3-reference-hub docs/components/navigation-drawer/specs.md (2026-05-18 snapshot) — the one token set md.comp.navigation-drawer (67 rows); measurements tables \'Standard navigation drawer\' + \'Modal navigation drawer\'; guidelines.md (variants, dismissal paths, anatomy: sheet/headline/label/icon/badge/divider/section-label/scrim, scrolling, dismissible-vs-permanent visibility); accessibility.md (filled icon pair, keyboard, labeling); overview.md (window-size guidance)',
    androidx: 'androidx-material3 (v0_11_0 file set, tokens v0_210) NavigationDrawer.kt — DrawerDefaults, ModalDrawerSheet, DismissibleDrawerSheet, PermanentDrawerSheet, DrawerSheet, NavigationDrawerItem + NavigationDrawerItemDefaults; tokens/NavigationDrawerTokens.kt; Scrim.kt + tokens/ScrimTokens.kt (scrim defaults)',
  },
  provenance: {
    expressiveVariant: 'The hub marks this set: \'For the baseline navigation drawer. For expressive, use the expanded nav rail instead `md.comp.nav-rail.expanded`.\' The Expressive replacement belongs to ../navigation-rail (already migrated, namespace comp.navRail.*); this family IS the baseline drawer, so the baseline rows are the pinned spec for this component and are applied as written (nothing is silently dropped).',
    containers: 'md.comp.navigation-drawer.modal.container.{color,elevation} = surface-container-low @ level1; standard.container.{color,elevation} = surface @ level0; container.{width,height} = 360dp / 100 percent; container.shape = md.sys.shape.corner.large.end — the sys corner inventory has ONE `large` (16) role, so that radius is applied to the END corners as per-corner radii (\'0,16,16,0dp\'), LTR assumed (RTL mirroring is a framework gap).',
    itemContent: 'active.icon.color / active.label-text.color = on-secondary-container, inactive.icon.color / inactive.label-text.color = on-surface-variant (androidx Active*/Inactive* color tokens agree). The drawer\'s cross-family ruling: the active LABEL rides the indicator\'s content color (on-secondary-container), not the rail\'s `secondary`.',
    indicator: 'md.comp.navigation-drawer.active-indicator.* = secondary-container, 56dp high, 336dp wide, md.sys.shape.corner.full (androidx ActiveIndicator{Color,Height,Width,Shape} agree). The item row IS the pill (androidx ActiveIndicatorHeight is the item\'s minHeight), so the height row is the row\'s minHeight and corner-full resolves against it (28). The 12dp item inset is NOT a hub row: it is DERIVED in the renderer as (container.width − active-indicator.width)/2, so both rows stay live (see measurements.itemInset).',
    labelType: 'md.comp.navigation-drawer.label-text.{font,size,line-height,tracking,weight} = md.sys.typescale.label-large columns + the `type` TYPOGRAPHY row DERIVED from exactly those columns. md.comp.navigation-drawer.active.label-text.weight = md.sys.typescale.label-large.weight.prominent: the \'prominent\' emphasis lives in the sys EMPHASIZED set (sys.json type.emphasized.labelLarge.weight = 700, the pre-rebuild value this component already applied); the vendored md.sys.typescale namespace publishes the BASELINE columns only (500), so the published emphasis value is the one transcribed literal in the definition (active.labelText.weight) and the selected label composes it over the derived aggregate.',
    headline: 'md.comp.navigation-drawer.headline.color = on-surface-variant, headline.{font,size,line-height,tracking,weight} = title-small columns + the derived `type`. The section-label rows (hub anatomy \'optional section label\') carry NO hub row: they render the same title-small headline `type` row (androidx sample convention).',
    stateLayers: 'The hub prints each selection state\'s layer COLOR (active.<state>.state-layer.color / inactive.<state>.state-layer.color) but ONE shared opacity row per interaction state (<hover|focus|pressed>.state-layer.opacity) — mirrored exactly, so both selections read the set-root opacity rows. Active rows and inactive.pressed = on-secondary-container; inactive hover/focus = on-surface (the drawer\'s own rows). The three state-layer opacities come from md.sys.state.<state>.state-layer-opacity (0.08 / 0.1 / 0.1).',
    focusIndicator: 'md.comp.navigation-drawer.focus.indicator.{color,thickness,outline.offset} = secondary + md.sys.state.focus-indicator.{thickness,inner-offset}. The vendored sys tree publishes NEITHER numeric value (sys.json focusIndicator note; only `thickness`/`outerOffset` names exist, both null), and the hub\'s row is the INNER offset, so both length rows stay addressable `null` — no ring is drawn by default and a theme assignment is consumed through drawerFocusIndicator (outlineWidth/outlineColor/outlineOffset on the item\'s focus style).',
    scrim: 'ANDROIDX EXTENSION: the hub\'s own scrim rows are deprecated (see the old ledger (git history) — a raw md.ref.palette.neutral-variant20 @ 0.4, outside the role set). The applied scrim is androidx ScrimDefaults (Scrim.kt ScrimTokens.ContainerColor = md.sys.color.scrim, ContainerOpacity = 0.32f), published as comp.navigationDrawer.scrim.{color,opacity} so a theme can retune it — the same ruling as ../navigation-rail and ../bottom-sheet.',
  },
  container: {
    $comment: 'The measurements-table rows that are NOT hub token rows. Every row of the set (width/height/shape, both fills, elevations, indicator geometry, icon size, typography, colors, state layers) is in ./tokens.ts.',
    elementSpace: 0,
    elementSpaceSource: '0 — measurements table \'Padding between elements 0dp\': destination rows stack with no gap (the prior-build change records the legacy 4dp); no androidx counterpart (its samples pack the column directly).',
    headlineBottomSpace: 8,
    headlineBottomSpaceSource: '8 — engineering constant, NOT a token: no hub drawer row spaces the headline from the first destination and androidx samples pack the column; the legacy build\'s header padding (pt-4 pb-2) is continued as the headline→items gap.',
  },
  item: {
    $comment: 'Intra-item spacing: the hub measurements-table paddings net of the derived 12dp item inset, plus androidx\'s NavigationDrawerItem Row spacers (the hub publishes no intra-item row).',
    contentLeadingSpace: 16,
    contentLeadingSpaceSource: '16 — measurements \'Left padding 28dp\' − the 12dp item inset = 16 inside the indicator; androidx NavigationDrawerItem Row padding start = 16.dp agrees.',
    contentTrailingSpace: 16,
    contentTrailingSpaceSource: '16 — measurements \'Right padding 28dp\' − the 12dp item inset = 16; androidxDelta.contentTrailingSpace records androidx\'s 24 (Row padding end) — the hub\'s symmetric 28 wins.',
    iconLabelSpace: 12,
    iconLabelSpaceSource: '12 — androidx NavigationDrawerItem Row: Spacer(Modifier.width(12.dp)) between icon and label; NO hub row defines the gap (the measurements table\'s \'Padding between elements 0dp\' is the row stacking, not the intra-item gap), androidx applied by default. Cross-family note: the rail expanded item\'s hub row is 8 — the sources differ per component and are applied as given.',
    badgeGap: 12,
    badgeGapSource: '12 — androidx NavigationDrawerItem Row: Spacer(Modifier.width(12.dp)) before the badge slot; no hub row, androidx addition. It coincides with iconLabelSpace, so the row\'s single columnGap covers both.',
  },
  measurements: {
    $comment: 'Rows the hub/measurements tables publish that are DERIVED in the renderer from other token rows, or that exist only as engineering constants.',
    itemInset: '(container.width − active-indicator.width)/2 = (360 − 336)/2 = 12 — the measurements table\'s \'Active indicator padding 12dp\', computed from the two token rows in the renderer (not a stored duplicate).',
    sectionLabelPad: '12 — the section-label rows\' vertical padding: the hub anatomy names an optional section label but publishes no spacing row (androidx sample convention); an engineering constant in the renderer.',
  },
  naming: {
    $comment: 'The hub names two drawer variants: standard and modal. androidx implements the standard side as TWO sheets with identical styling — DismissibleDrawerSheet (toggled open/closed by a menu icon) and PermanentDrawerSheet (permanently visible). The API maps: variant \'modal\' (scrim overlay + slide, the legacy default) / \'standard\' (permanently visible inline dock; `open` ignored) / \'dismissible\' (inline dock gated by `open` — the hub\'s \'standard dismissible drawers … opened and closed by tapping the navigation menu icon\'). LEGACY MAPPING SHIFT: the pre-rebuild build named the always-visible dock \'dismissible\' and ignored `open` there — that dock is now \'standard\'; \'dismissible\' now honors `open` (spec-demanded). Callers that pass no `open` (default true) keep a visible dock either way; the one legacy call shape that changes is variant=\'dismissible\' + open=false, which now hides the dock (recorded in prior-build delta; the showcase demo delta is queued, not applied).',
    modal: 'md.comp.navigation-drawer.modal.* — scrim overlay + slide-in sheet (surface-container-low, level1) → comp.navigationDrawer.modal.container.*',
    standard: 'md.comp.navigation-drawer.standard.* — permanently visible inline dock (surface, level0); androidx PermanentNavigationDrawer styling → comp.navigationDrawer.standard.container.*',
    dismissible: 'the hub\'s dismissible STANDARD drawer (guidelines.md Visibility) — same standard styling, shown while `open` (androidx DismissibleNavigationDrawer\'s open half; its swipe-hidden half is notExposed.hiddenState)',
  },
  drawerRulings: {
    inactivePressedLayer: 'resolution of the inconsistency flagged in the rail JSON\'s sharedDrawerMenuItem: the hub TABLE row md.comp.navigation-drawer.inactive.pressed.state-layer.color = md.sys.color.on-secondary-container diverges from the same set\'s inactive hover/focus rows (on-surface), and androidx is silent (no InactivePressedStateLayer — the item Surface uses the theme\'s default press treatment). Source hierarchy: the hub token table is the authoritative data; no hub annotation contradicts it — APPLIED AS WRITTEN (on-secondary-container), now as comp.navigationDrawer.inactive.pressed.stateLayer.color. The practical read: the PRESSED layer is on-secondary-container in BOTH selection states, matching the expressive rail/bar pressed rows; the drawer\'s hover/focus rows (on-surface) are the divergent pair, kept as-is. Recorded here and in the token provenance notes rather than silently normalized in either direction.',
  },
  motion: {
    $comment: 'The hub drawer set defines NO motion tokens and androidx hardcodes none for item selection (the selected Surface color snaps). Two applied motions: (1) selection — the item pill\'s background alpha fades on the family\'s default-effects spring approximation (rail expanded-item precedent, engine has no color spring); (2) the modal overlay\'s enter/exit — the drawer\'s own overlay pairing from ./motion (emphasized decelerate 400 in / accelerate 200 out), legacy machinery kept: the sheet slides its full width, the scrim fades.',
    selection: 'pill backgroundColor via transitionProperty + springTransition(spring(\'defaultEffects\')) — end states exact (rail precedent)',
    overlay: 'panel translateX keyframes (full-width slide) + scrim fade on the overlay enter/exit pairing; drag-to-close thresholds are ./motion engineering constants (SWIPE_DISMISS_VELOCITY/DISTANCE — the spec sets no numbers)',
  },
  behavior: {
    pressFeedback: 'single ripple strategy (./ripple header): Android native android.ripple at the pressed state-layer row\'s own alpha (comp.navigationDrawer.pressed.stateLayer.opacity — on-secondary-container @0.10, in BOTH selection states per drawerRulings.inactivePressedLayer); the ported ink on every other platform (the ink\'s own PRESSED_ALPHA constant, ripple.tsx), clipped by the item pill\'s own frame (overflow hidden). Hover/focus are flat state layers on the pill, each reading its selection row\'s color and the set-root opacity row (hover 8%, focus 10%). NO state-layer overlay children.',
    target: 'the press host is the full indicator pill (336×56 at the default width — the row itself); 56dp height clears the 48dp minimum with no hitSlop',
    dismissal: 'hub guidelines: modal drawers are dismissed by selecting an item, tapping the scrim, or swiping toward the anchoring edge. The COMPONENT keeps dismissal caller-owned: item presses call onChange only (androidx parity — its items call onClick; the SAMPLE closes the DrawerState in the handler), while the scrim tap, the Escape binding and the drag-to-close call onDismiss. the prior-build change records the legacy behavior unchanged.',
    escape: 'modal only, while open — a keymap \'escape\' binding with when:\'always\' (the framework\'s default would drop Escape while a focused input holds the keyboard focus); walks the scrim-tap path; unbound by cleanup so the static variants never bind',
    a11y: 'container role tablist, items role tab reporting accessibilityState.selected; the item\'s accessibility label is its visible label (accessibility.md); the selected icon is the FILLED variant of the pair via the item\'s activeIcon falling back to icon (accessibility.md \'Use a filled icon for the selected destination\'; procedural set limit: icon-button precedent)',
    scrolling: 'hub guidelines Behavior/Scrolling: the destination list scrolls independently inside the sheet — the items column rides a Scroll between the header/headline and the footer',
    icons: 'guidelines: icons optional but consistent (\'Don\'t apply icons to some destinations and not others\'); labels required, single line, truncate rather than wrap or shrink; slots accept a name (sized + colored by the item) or an element (escape hatch, owns its size/color) — the Button pattern this rebuild follows',
  },
  androidxDelta: {
    $comment: 'hub wins over androidx; every divergence recorded.',
    modalElevation: 'androidx DrawerDefaults.ModalDrawerElevation = ElevationTokens.Level0 (the token file\'s ModalContainerElevation = Level1 is referenced nowhere); hub modal.container.elevation = level1 — hub applied',
    containerShape: 'androidx DismissibleDrawerSheet/PermanentDrawerSheet default drawerShape = RectangleShape (only the modal sheet rounds corner-large-end); hub container.shape = corner.large.end for the drawer generally and the standard measurements table confirms \'0,16,16,0dp\' — end rounding applied to BOTH the standard and modal sheets',
    contentTrailingSpace: 'androidx NavigationDrawerItem Row padding end = 24.dp (right padding total 36); hub measurements \'Right padding 28dp\' = 12 + 16 — hub\'s symmetric 16 applied',
    scrim: 'the hub\'s scrim rows are deprecated with the annotation \'Use Neutral-Variant10 at 50% for scrims instead\' — a raw palette value outside the theme role set (no md role carries it). androidx ScrimDefaults (scrim @ 32%) applied via the explicit extension rows, matching the legacy build; revisit alongside the dialog/bottom-sheet scrim rows.',
    hiddenState: 'androidx DismissibleNavigationDrawer anchors between open/closed with an anchored drag (swipe the dock away); the drawer renders the open half only (a plain conditional mount — no collapse animation) and the swipe-hidden half is notExposed',
    minDrawerWidth: 'androidx DrawerSheet sizeIn minWidth = 240.dp (private MinimumDrawerWidth) — transcribed, not applied: the `width` prop is explicit and no public API clamps it',
  },
  notExposed: {
    $comment: 'hub rows the renderer cannot consume — no channel, no slot, or no published value. Transcribed for completeness, never invented.',
    largeBadgeLabel: {
      source: 'md.comp.navigation-drawer.large-badge-label.* (7 rows: color on-surface-variant + the label-large columns + type)',
      whyNotExposed: 'the item\'s badge slot takes a caller-composed element (androidx parity: badge is a composable slot) — typically the Badge component, which carries its own md.comp.badge tokens; the large-badge-label rows would only apply to a bare-string badge API',
    },
    focusIndicatorValues: {
      source: 'md.comp.navigation-drawer.focus.indicator.thickness + .outline.offset = md.sys.state.focus-indicator.*',
      whyNotExposed: 'the pinned snapshots publish no numeric values (sys.json focusIndicator note) and the hub references the INNER offset while the sys tree only names `outerOffset`; the rows exist as addressable `null`s and the color row is live through drawerFocusIndicator — a theme may assign both and the ring draws',
    },
    bottomShape: {
      source: 'md.comp.navigation-drawer.bottom.container.shape = md.sys.shape.corner.large.top',
      whyNotExposed: 'no bottom-drawer configuration in the API (hub anatomy is the side sheet; the legacy build had none)',
    },
    hiddenState: 'see androidxDelta.hiddenState — the dismissible swipe-hidden half',
    predictiveBack: {
      source: 'androidx ModalDrawerSheet(drawerState) predictive-back scale/dim treatment (DrawerPredictiveBackState)',
      whyNotExposed: 'a platform gesture outside the component (framework gap, as with the rail\'s predictive back)',
    },
  },
} satisfies NavigationDrawerTokenData
