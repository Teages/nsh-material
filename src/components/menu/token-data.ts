/**
 * Menu design data (L1), moved here from ./tokens.json — every key,
 * value and provenance record is preserved, including `$comment` and `source`.
 * The schema below is the data contract: a value edit changes one field, a
 * structural edit fails `nsh check` until the schema says which rows the
 * renderer and its tests may rely on.
 *
 * md.comp.menu.* — the hub's BASELINE menu set. The baseline rows that are still current live as component tokens in ./tokens.ts (namespace comp.menu.*, registration key 'menu'): container.{color,shape,shadowColor,elevation}, the focus.indicator trio, and the house-projected trailing-text typography. The nested list-item.*, divider.* and cascading-menu-indicator.* rows are deprecated by the pinned hub with replacement annotations — the renderer now consumes the standalone List family (comp.list.listItem.*) for the row content/state/icon rows and the standalone Divider component (comp.divider.*) for rules. THIS file keeps: the provenance, the androidx deltas, the non-token measurements (container widths, paddings, the Menu-owned 48dp row height and 24dp icon measurements, anchors, the submenu offset, the androidx height cap), behavior/motion, the Expressive md.comp.menus family transcribed-not-applied, and the deprecated rows transcribed-not-applied. Source: hub docs/components/menus/specs.md (2026-05-18: 'Menu (baseline)' md.comp.menu, 49 tokens; 'Menus' md.comp.menus 59 + .standard 84 + .vibrant 70, transcribed-not-applied), cross-checked against androidx material3 Menu.kt + MenuDefaults.kt + tokens/MenuTokens.kt (VERSION v0_210) + StandardMenuTokens.kt / VibrantMenuTokens.kt / SegmentedMenuTokens.kt (v24.1.2).
 *
 * Data only: type-only imports, no theme reads, no functions — the resolver
 * layer (./tokens.ts, ./index.tsx) projects these rows into `md.comp.*`
 * nodes. Plain objects, arrays and scalars keep the file JSON-exportable for
 * the future Rust data migration.
 */

import type { IconName } from '../../foundation/icon'

/** The shape every row of this family's design data must keep. */
interface MenuTokenData {
  $comment: string
  version: number
  source: {
    hub: string
    androidx: string
  }
  naming: {
    $comment: string
    baseline: string
    vertical: string
  }
  provenance: {
    $comment: string
    container: string
    shadowColor: string
    divider: string
    itemContent: string
    stateLayers: string
    selectedStateLayer: string
    selected: string
    disabled: string
    cascadingIndicator: string
    focusIndicator: string
    typeRows: string
    trailingText: string
    fields: string
    androidxDeltas: {
      iconSize: string
      tonalElevation: string
      dividerPadding: string
      popupWindow: string
      precisionPointer: string
    }
  }
  container: {
    $comment: string
    minWidth: number
    minWidthSource: string
    maxWidth: number
    maxWidthSource: string
    verticalPadding: number
    verticalPaddingSource: string
    anchorGap: number
    anchorGapSource: string
  }
  item: {
    $comment: string
    height: number
    heightSource: string
    iconSize: number
    iconSizeSource: string
    horizontalPadding: number
    horizontalPaddingSource: string
    betweenSpace: number
    betweenSpaceSource: string
    selected: {
      trailingCheck: string
    }
  }
  divider: {
    $comment: string
    verticalPadding: number
    verticalPaddingSource: string
    horizontalInset: number
    horizontalInsetSource: string
  }
  submenu: {
    $comment: string
    indicator: {
      icon: IconName
      iconSource: string
    }
    side: string
    sideSource: string
    offset: number
    offsetSource: string
    motion: string
  }
  containerMaxHeight: {
    $comment: string
    verticalMargin: number
    verticalMarginSource: string
    applied: boolean
    appliedNote: string
  }
  scrollable: {
    $comment: string
    scrollbar: boolean
    scrollbarSource: string
    gapsInScrollable: boolean
    gapsInScrollableSource: string
  }
  behavior: {
    pressFeedback: string
    dismissal: string
    outsidePress: string
    anchoring: string
    interactions: string
    a11y: string
    width: string
    scrolling: string
    submenu: string
  }
  motion: {
    $comment: string
    enter: string
    exit: string
    selectionFill: string
  }
  menus: {
    $comment: string
    applied: boolean
    whyNotExposed: string
    common: {
      source: string
      containerShape: string
      itemShape: string
      itemGeometry: string
      containerElevation: string
      typescale: string
    }
    standard: {
      source: string
      containerColor: string
      itemContainerColor: string
      label: string
      supportingText: string
      trailingSupportingText: string
      icons: string
      selected: string
      disabled: string
      stateLayers: string
    }
    vibrant: {
      source: string
      containerColor: string
      selected: string
      stateLayers: string
      guidance: string
    }
    androidxDeltas: string
  }
  notExposed: {
    $comment: string
    supportingText: {
      source: string
      whyNotExposed: string
    }
    verticalMenus: string
    repositioning: {
      source: string
      whyNotExposed: string
    }
    outsidePress: {
      source: string
      whyNotExposed: string
    }
    scrolling: string
    keyboardNavigation: string
    submenus: string
    multiSelect: string
    contextMenuWiring: string
    autocompleteFieldRows: string
  }
}

/** `menu` design data — values transcribed with their sources in the records below. */
export const MENU_TOKEN_DATA = {
  $comment: 'md.comp.menu.* — the hub\'s BASELINE menu set. The baseline rows that are still current live as component tokens in ./tokens.ts (namespace comp.menu.*, registration key \'menu\'): container.{color,shape,shadowColor,elevation}, the focus.indicator trio, and the house-projected trailing-text typography. The nested list-item.*, divider.* and cascading-menu-indicator.* rows are deprecated by the pinned hub with replacement annotations — the renderer now consumes the standalone List family (comp.list.listItem.*) for the row content/state/icon rows and the standalone Divider component (comp.divider.*) for rules. THIS file keeps: the provenance, the androidx deltas, the non-token measurements (container widths, paddings, the Menu-owned 48dp row height and 24dp icon measurements, anchors, the submenu offset, the androidx height cap), behavior/motion, the Expressive md.comp.menus family transcribed-not-applied, and the deprecated rows transcribed-not-applied. Source: hub docs/components/menus/specs.md (2026-05-18: \'Menu (baseline)\' md.comp.menu, 49 tokens; \'Menus\' md.comp.menus 59 + .standard 84 + .vibrant 70, transcribed-not-applied), cross-checked against androidx material3 Menu.kt + MenuDefaults.kt + tokens/MenuTokens.kt (VERSION v0_210) + StandardMenuTokens.kt / VibrantMenuTokens.kt / SegmentedMenuTokens.kt (v24.1.2).',
  version: 2,
  source: {
    hub: 'md3-reference-hub docs/components/menus/specs.md (2026-05-18 snapshot) — token sets md.comp.menu (baseline, 49 rows, APPLIED except the deprecated surface-tint row) + md.comp.menus/md.comp.menus.standard/md.comp.menus.vibrant (Expressive vertical menus, 59/84/70 rows, transcribed-not-applied); the baseline \'Menu (baseline) measurements\' table (container width 112–280, corner 4dp, left/right padding 12dp, list item height 48dp, between-elements 12dp, divider 1dp × 8dp top/bottom, icons 24dp); guidelines.md (positioning relative to the window edge + auto-repositioning, dismissal, selection, scrolling, submenus); accessibility.md (labels, roles, keyboard table, disabled items receive focus, dividers can\'t receive focus); overview.md (M3 Expressive update: vertical menus recommended for new designs, baseline still available)',
    androidx: 'androidx-material3 Menu.kt + MenuDefaults.kt + tokens/MenuTokens.kt (per-file VERSION header v0_210 — the baseline set, agreeing with the hub) + tokens/StandardMenuTokens.kt / VibrantMenuTokens.kt / SegmentedMenuTokens.kt (VERSION 24.1.2 — the Expressive sets, transcribed-not-applied) — DropdownMenuContent (DropdownMenuVerticalPadding = 8.dp), the classic item Row (minWidth 112 / maxWidth 280 / minHeight MenuListItemContainerHeight = 48.dp, DropdownMenuItemHorizontalPadding = 12.dp), defaultMenuItemColors (ListTokens text/icon rows), Scrim-less popup dismissal, MenuPosition popup positioning',
  },
  naming: {
    $comment: 'The hub names the baseline \'Menu (baseline)\' (md.comp.menu) and the Expressive \'Vertical menus\' (md.comp.menus, recommended for new designs but \'Baseline menu is still available\'). androidx maps the SAME split: MenuTokens (baseline) drives the classic DropdownMenu container; StandardMenuTokens/VibrantMenuTokens/SegmentedMenuTokens drive the Expressive DropdownMenuGroup family.',
    baseline: 'md.comp.menu — the anchored dropdown: surface-container container @ level 2, extra-small corners, 48dp rows (the APPLIED set; the legacy build\'s semantics, now source-pinned). Its set id is the registration key: comp.menu.*',
    vertical: 'md.comp.menus (+ standard/vibrant color sets) — grouped vertical menus with gaps, dividers, selection fills and submenu motion (see menus; not applied)',
  },
  provenance: {
    $comment: 'One line per published group, naming the hub rows that became tokens and the androidx cross-check. Values live in ./tokens.ts; nothing here restates a token value.',
    container: 'md.comp.menu.container.{color,shape,elevation,shadow-color} — rows in ./tokens.ts (comp.menu.container.*). androidx MenuTokens.ContainerColor / ContainerShape / ContainerElevation agree; the 4dp corner is also the measurements table\'s \'Corner radius | 4dp\'. The segment is CONSUMED by the panel and the submenu panel (backgroundColor / borderRadius) and the elevation through boxShadow.',
    shadowColor: 'md.comp.menu.container.shadow-color = md.sys.color.shadow — a real role of the 35-role baseline scheme (neutral tone 0, #000000). The default references md.sys.color.shadow and is CONSUMED: shadowWithColor(elevation.boxShadow, container.shadowColor()) re-tints every baked shadow layer, so a theme override paints. Same ruling as md.comp.snackbar.container.shadow-color.',
    divider: 'md.comp.menu.divider.{color,height} — DEPRECATED by the hub: \'Please use the standalone divider component token md.comp.divider.color / .thickness as a replacement.\' The old leaves are deleted; MenuDivider renders ../divider, so the actual rule reads comp.divider.*. The 8dp vertical padding and 12dp content inset are measurements (see divider below), not rows.',
    itemContent: 'md.comp.menu.list-item.* — every nested list-item row is DEPRECATED: \'Please use standalone list component tokens instead.\' The old comp.menu.listItem tree is deleted; MenuItem reads the List family\'s comp.list.listItem.* rows for the label, both icon slots, selection, disabled and interaction colors/state layers. The Menu keeps only its baseline measurements — 48dp row height and 24dp icons from the \'Menu (baseline) measurements\' table — and the transparent unselected fill (the standalone list\'s surface fill would cover the menu panel). androidx\'s classic DropdownMenuItemContent still uses label-large/48dp/24dp as its own component measurements, consistent with keeping those measurements.',
    stateLayers: 'The migrated state rows are the standalone List family\'s listItem.<hover|focus|pressed>.* and listItem.selected.<hover|focus|pressed>.* rows (state-layer color/opacity + label/icon content), read through menuItemColors. The deprecated md.comp.menu.list-item state rows are gone. The opacities still come from md.sys.state.<state>.state-layer-opacity inside the List tree; nothing is duplicated.',
    selectedStateLayer: 'The deprecated baseline selected-state-layer prose is gone: the standalone List set publishes selected.hover/focus/pressed state-layer rows, and the resolver now reads them (on-surface layers at the sys interaction opacities). The selected REST fill remains secondary-container with on-secondary-container content from listItem.selected.*.',
    selected: 'The selected rows are the standalone List family\'s listItem.selected.{container.color,labelText.color,leadingIcon.color,trailingIcon.color} plus its selected interaction rows: secondary-container fill, on-secondary-container rest content. The old comp.menu.listItem.selected.* paths are deleted.',
    disabled: 'The disabled rows are the standalone List family\'s listItem.disabled.* / listItem.selected.disabled.* color+opacity pairs (on-surface @0.38), composed per CHANNEL with withAlpha. The old comp.menu.listItem.disabled.* paths are deleted.',
    cascadingIndicator: 'md.comp.menu.cascading-menu-indicator.icon.* is DEPRECATED with the standalone-list annotation and has no direct replacement row. The submenu capability is kept: its paint reads the standalone List family\'s listItem.trailingIcon.color, while the 24dp size and the arrow-forward glyph are Menu baseline measurements in item.iconSize / submenu.indicator (not official token leaves). The old comp.menu.cascadingMenuIndicator.* paths are deleted.',
    focusIndicator: 'md.comp.menu.focus.indicator.{color,thickness,outline.offset} — the color row is published (comp.menu.focus.indicator.color = secondary) and the two numeric rows reference md.sys.state.focus-indicator.{thickness,inner-offset}. Neither pinned snapshot publishes those numbers (foundation/tokens/sys.json focusIndicator note; the vendored tree models outerOffset where the hub names inner-offset), so both default to addressable NULLS and menuFocusIndicator() draws no ring — the focus state layer remains the cue meanwhile. The channel is wired: a theme that assigns both gets a real outline (proven by playground/fixtures/menu-override.tsx).',
    typeRows: 'md.comp.menu.list-item.label-text.* is deprecated and deleted. The label typography now comes from the standalone List family\'s comp.list.listItem.labelText.* (body-large after the redirect), read by the real label Text. The house trailing-text projection keeps its own five columns + derived type at comp.menu.trailingText.* (label-large, sourced from md.comp.menus.menu-item.trailing-supporting-text.*).',
    trailingText: 'HOUSE PROJECTION: the baseline anatomy lists a \'List item trailing text\' element but the md.comp.menu set publishes no baseline rows for it. The values ride the Expressive sibling set\'s published rows — md.comp.menus.menu-item.trailing-supporting-text.{font,line-height,size,tracking,weight} (label-large) and md.comp.menus.standard.menu-item.trailing-supporting-text.color (on-surface-variant) — published at the Menu root as comp.menu.trailingText.* so the element stays themeable instead of hard-coded. It is not a baseline hub leaf and no longer sits under a listItem group. No selected/disabled trailing-text rows exist in any menu set: the selected row reuses its selected content color and the disabled row reuses the disabled label projection.',
    fields: 'The exposed-dropdown / autocomplete fields this family renders are TEXT FIELDS. The menu set publishes no field rows, so the trigger reads the TEXT FIELD family\'s own contract (md.comp.text-field.outlined.rest.{container,outline,label,input,caret,trailingIcon}) via useCompTokens(\'text-field\', TEXT_FIELD_TOKENS) — no invented comp.menu.autocomplete.* group. A theme retunes the field through comp.text-field.* (the same tree TextField itself reads). The multi-autocomplete\'s selected values stay the Chip input variant\'s own rows (./chip). RENDERING DECISION: the outlined rest container row is transparent (the real TextField cuts a notch through its Canvas outline), while the exposed-dropdown trigger draws a View border, so its floating label masks the border with md.sys.color.surface() — the documented fallback when the field row is null; a theme that gives the outlined container a fill drives both the box and its mask.',
    androidxDeltas: {
      iconSize: 'androidx classic dropdown items size icons from MenuDefaults.LeadingIconSize/TrailingIconSize = SegmentedMenuTokens values (20dp default; 24dp under the precision-pointer flag). The hub baseline measurements table says 24dp, kept as the Menu-owned measurement (item.iconSize) while colors come from the standalone List rows; no deprecated menu list-item size leaf survives.',
      tonalElevation: 'androidx MenuDefaults.TonalElevation = 0.dp — the Surface adds no tint; the tonal container color row carries it and elevation is the level-2 shadow. Matches the applied rendering.',
      dividerPadding: 'androidx menu HorizontalDividerPadding = 12dp horizontal × 2dp vertical (the Expressive group divider); the hub baseline measurements say 8dp vertical and publish no horizontal row — 8dp vertical applied, 12dp horizontal as the androidx-agreed engineering inset.',
      popupWindow: 'androidx renders the menu in a platform popup window (edge-aware positioning, outside-hit dismissal, window scrolling); nsh renders an absolutely-positioned sibling of the anchor — the anchoring/outsidePress/repositioning limits are recorded under behavior + notExposed, not silently approximated.',
      precisionPointer: 'androidx\'s shouldUsePrecisionPointerComponentSizing flag switches trailing icon size (24dp) and selectable-item padding (16/10dp) — flag-gated off in the snapshot defaults; recorded-not-applied.',
    },
  },
  container: {
    $comment: 'The container ROWS (color/shape/elevation/shadow-color) are tokens in ./tokens.ts. What stays here is the measurement table\'s width pair and the androidx-agreed content padding + the caller-facing anchor gap.',
    minWidth: 112,
    minWidthSource: 'measurements \'Container width | 112dp min, 280dp max\'; androidx DropdownMenuItemDefaultMinWidth = 112.dp — the prior-build change records the legacy build\'s 180',
    maxWidth: 280,
    maxWidthSource: 'measurements \'280dp max\'; androidx DropdownMenuItemDefaultMaxWidth = 280.dp (the legacy value — unchanged)',
    verticalPadding: 8,
    verticalPaddingSource: 'androidx DropdownMenuVerticalPadding = 8.dp (the container Column\'s vertical content padding); the hub baseline publishes no container-padding row and its measurement table is silent — kept at the legacy build\'s py-2 value with androidx agreement (engineering constant, NOT a token row)',
    anchorGap: 8,
    anchorGapSource: 'ENGINEERING CONSTANT, not a token: the legacy build\'s mt-2/mb-2 gap between the trigger\'s edge and the panel. androidx hangs the popup AT the anchor edge (DpOffset(0,0) default) — the 8 stays as the legacy contract (behavior.anchoring)',
  },
  item: {
    $comment: 'The row MEASUREMENTS that are not current token rows. The deprecated nested md.comp.menu.list-item.* token rows are gone: colors/types/state layers come from comp.list.listItem.*, while the Menu keeps its baseline measurement geometry here.',
    height: 48,
    heightSource: 'measurements \'List item height | 48dp\' — a current baseline measurement, not the deprecated list-item token row; the standalone list\'s 56dp one-line default would redesign the baseline menu',
    iconSize: 24,
    iconSizeSource: 'measurements \'Leading/trailing icon size | 24dp\' — current baseline measurement (androidx classic menu item measurement); used for the leading/trailing slots, the selected check and the submenu indicator, while icon COLORS come from comp.list.listItem.*',
    horizontalPadding: 12,
    horizontalPaddingSource: 'measurements \'Left/right padding | 12dp\' (with-icon too); androidx DropdownMenuItemHorizontalPadding = 12.dp',
    betweenSpace: 12,
    betweenSpaceSource: 'measurements \'Padding between elements within a list item | 12dp\'',
    selected: {
      trailingCheck: 'the selected row shows a trailing check icon in the trailing-icon slot — the anatomy\'s trailing-icon slot; androidx draws a trailing check on selectable items. Its SIZE is the Menu baseline measurement item.iconSize (24dp) and its color comp.list.listItem.selected.trailingIcon.color. A caller-supplied trailingIcon/trailingText renders AFTER the check (additive slots).',
    },
  },
  divider: {
    $comment: 'The divider ROWS are gone. MenuDivider renders the standalone ../divider component, so comp.divider.color/thickness are the live token leaves. What stays here is the measurement table\'s padding pair and the content inset, which no token set publishes.',
    verticalPadding: 8,
    verticalPaddingSource: 'measurements \'Divider top/bottom padding | 8dp\' (a measurement row, not deprecated)',
    horizontalInset: 12,
    horizontalInsetSource: 'ENGINEERING CONSTANT, not a hub row: the divider insets to the item content edges (the item horizontal padding). Androidx agrees (menu HorizontalDividerPadding horizontal = 12.dp); measurements \'Divider width | Dynamic\' sets no inset',
  },
  submenu: {
    $comment: 'Cascading submenus: hub guidelines Submenus (\'Submenus should open next to the parent menu item without overlapping it\', guidelines.md lines 208-212) + Focus (\'focus follows the current hovered or focused submenu\'). Placement, the glyph and the surface are described here; the deprecated md.comp.menu.cascading-menu-indicator token path is gone — the indicator paints with the standalone List family\'s trailing-icon color and the Menu baseline 24dp measurement. ENGINE LIMIT: the panel opens to the RIGHT only (LTR); RTL mirroring and edge-clamping need anchor/window bounds (notExposed.repositioning).',
    indicator: {
      icon: 'arrow-forward',
      iconSource: 'The glyph NAME and 24dp size are NOT token rows: arrow-forward is the house 24-grid directional glyph (./icon has no separate chevron-right name) and item.iconSize is the baseline measurement. The deprecated md.comp.menu.cascading-menu-indicator.icon.{color,size} leaves are deleted; the color comes from comp.list.listItem.trailingIcon.color.',
    },
    side: 'right',
    sideSource: 'guidelines.md line 210: \'A submenu opens to the right of its parent menu item, and doesn\'t cover it.\'; androidx note (guidelines line 204): \'Submenus are not currently available on Jetpack Compose\' — no androidx row exists, so the hub guidance is the sole source.',
    offset: 0,
    offsetSource: 'ENGINEERING CONSTANT: no hub/androidx submenu gap row exists. 0 makes the submenu\'s leading edge meet the parent row\'s trailing edge (left:100%) — the closest reading of \'next to the parent item without overlapping it\'. The submenu SURFACE is the menu container\'s own rows (color/shape/elevation/shadow-color), so it always matches the parent panel.',
    motion: 'The Expressive \'focused submenu becomes more rounded\' shape morph belongs to the not-applied md.comp.menus family (see menus) — the baseline family publishes no submenu shape rows, so no morph is drawn.',
  },
  containerMaxHeight: {
    $comment: 'The hub publishes NO menu max-height row: the Menu (baseline) measurements table carries only the 112-280dp WIDTH row, corner 4dp, item 48dp, paddings and divider rows. androidx supplies the vertical cap: ExposedDropdownMenu.kt calculateMaxHeight (lines 1043-1062) uses the visible window bounds inset by MenuVerticalMargin on both sides, and Menu.kt defines MenuVerticalMargin = 48.dp (lines 2331-2332). nsh has no anchor-bounds/visible-window-bounds API, so menuMaxHeight() uses the whole window minus both margins as the safe upper bound (windowSize().height - 2×48); the anchor-side split (max(heightAbove, heightBelow)) is recorded as an engine boundary.',
    verticalMargin: 48,
    verticalMarginSource: 'androidx Menu.kt MenuVerticalMargin get() = 48.dp (lines 2331-2332); ExposedDropdownMenu.kt calculateMaxHeight lines 1043-1062 applies it to both visible-window edges.',
    applied: false,
    appliedNote: 'The cap is opt-in through Menu.scrollable / Menu.maxHeight; non-scrolling menus keep the legacy naturally-growing panel (backward-compatible default).',
  },
  scrollable: {
    $comment: 'Hub guidelines Scrolling (guidelines.md lines 294-298): \'Menus can scroll when all menu items can\'t display at once. In this state, menus show a persistent scrollbar.\' and \'Don\'t use gaps if a menu scrolls; this is currently unsupported.\' Applied by Menu.scrollable: the entries mount in a real <Scroll scrollbar> (the engine\'s native indicator; desktop shows it on pointer movement rather than as an always-painted bar — an evidence boundary recorded in tests/components/menu/), inside the window-height cap above. The no-gaps rule is a demo/caller rule (MenuDivider stays legal; the Expressive gap is not exposed at all in the applied baseline family).',
    scrollbar: true,
    scrollbarSource: 'guidelines.md line 296 (\'persistent scrollbar\'); nsh Scroll\'s scrollbar prop enables the platform\'s scroll indicator (website/docs/scrolling.md lines 100-104).',
    gapsInScrollable: false,
    gapsInScrollableSource: 'guidelines.md line 298: \'Don\'t use gaps if a menu scrolls; this is currently unsupported.\'',
  },
  behavior: {
    pressFeedback: 'single ripple strategy (./ripple header): EACH ITEM is its own press host — Android draws the native android.ripple at the PRESSED state row\'s color and opacity (comp.list.listItem.pressed.stateLayer.*; the selected row uses its content colour as the layer), every other platform renders the ported ./ripple ink, clipped by the row\'s own overflow-hidden frame and the panel\'s rounded corners. Hover/focus are flat state layers on the row element, composited from the hub\'s per-state state-layer rows over the row\'s rest fill. No state-layer overlay children anywhere; the PANEL and the outside-press catcher draw no ripple (dismiss tappers, like the Dialog scrim).',
    dismissal: 'hub accessibility.md dismissal: \'Tapping Escape or outside of the menu\' closes it. Outside press: the invisible catcher (behavior.outsidePress) walks onDismiss; Escape: a keymap \'escape\' binding with when:\'always\' while open (the DEFAULT would drop Escape while a focused input holds the keyboard focus — keymap.rs edits_text treats every non-typing key as one the input may use), unbound by the effect\'s cleanup; nsh runs only the NEWEST binding per Escape, so stacked menus/nested overlays close topmost first. Item presses call the item\'s handler — the caller closes the menu (the legacy contract; single-select menus stay open only until the caller flips open). Keyboard.dismiss() runs first on every dismissal path (the software keyboard never lingers over a closed menu).',
    outsidePress: 'the catcher is an invisible press host extending 64pt beyond the ANCHOR\'s relative parent on every side (legacy -inset-16, kept); taps further out reach the page — see notExposed.outsidePress for the engine limit. The panel is a later sibling (z 20 over the catcher\'s 10) so it draws — and takes presses — above the catcher.',
    anchoring: 'the API anchors the panel to a caller-provided `relative` parent (the legacy approach, kept): align \'bottom\' (default) hangs the panel BELOW the trigger\'s bottom edge, align \'top\' above its top edge, each at the 8dp anchorGap. The panel is left-aligned to the parent. Androidx positions through a platform popup window with a MenuPosition provider (edge-aware, clamps into the window); nsh has no anchor-measurement/popup-window layer — see notExposed.repositioning.',
    interactions: 'each row tracks hover/focus/pressed and re-resolves that state\'s content + state-layer rows (./tokens.ts header §Interaction rows), so a per-state override reaches the exact Text/Icon/layer it paints. Hover/focus also move the SUBMENU chain (a cascading row opens its panel, every other row closes it — hub guidelines Focus); touch has no hover and opens by press.',
    a11y: 'the panel carries role \'menu\'; items role \'menuitem\', accessibilityLabel = label (\'The accessibility label should be the same as the menu item text\') and accessibilityState {disabled, selected} (hub a11y table: disabled items receive focus but are not selectable — nsh `disabled` reports the state and blocks presses). Item icons are decorative (drawn on Canvas, no label). Initial focus on the first item and the arrow-key/type-ahead navigation are the framework\'s focus machinery (hub keyboard table), not re-implemented here (the dialog precedent). Focus is drawn through the focus.indicator rows when a theme publishes their values (see provenance.focusIndicator).',
    width: 'the panel sizes to its content between minWidth 112 and maxWidth 280 (measurements \'Container width | 112dp min, 280dp max\'); rows are full-bleed within the container (androidx classic Row: the state layer spans the full item width).',
    scrolling: 'hub guidelines: \'Menus can scroll when all menu items can\'t display at once… persistent scrollbar\' — applied through Menu.scrollable (see the scrollable + containerMaxHeight blocks): entries mount in a native Scroll, the panel is capped at windowSize().height - 2x48dp, and the container\'s 8dp vertical padding stays outside the Scroll. Non-scrolling menus keep the legacy naturally-growing panel.',
    submenu: 'a MenuItem with `submenu` draws the cascading indicator and opens its panel at the row\'s trailing edge (left:100%, top:0, 0dp offset — the hub\'s \'next to the parent item without overlapping it\'). The menu keeps ONE open path (root → deepest), so nested submenus keep their ancestors mounted; pressing/hovering/focusing a row moves that path. Escape and outside presses close the WHOLE chain through the parent Menu\'s existing dismissal; selecting a leaf reports through that MenuItem\'s own handler. Submenus reuse the container rows; the parent panel drops its clip while a submenu is open.',
  },
  motion: {
    $comment: 'Neither source tokenizes the baseline menu\'s open/close transition (the hub motion system directs the overlay pairing; androidx animates the popup with scale/fade whose numbers are not token rows in the snapshot). The legacy build\'s values are kept — documented approximations, not token rows. The Expressive submenu-motion rows live in the not-applied menus block.',
    enter: 'panel opacity 0→1 with scale 0.9→1 on ENTER_OVERLAY (emphasized decelerate, 400ms — ./motion); the transform origin is the panel edge that touches the anchor (top edge for a below-dropdown, bottom edge for an above-dropdown) so the panel grows out of the trigger',
    exit: 'the entrance reversed (opacity 1→0, scale 1→0.9) on EXIT_OVERLAY (emphasized accelerate, 200ms); the surface unmounts only when the exit finishes (exit bookkeeping: only the LATEST exit may unmount — a re-open interrupts and replays the entrance; the legacy and the shared overlay/exit machinery)',
    selectionFill: 'the selected row\'s container fill rides the defaultEffects background transition (the drawer indicator\'s mechanism); the hover/focus state layers are flat composites.',
  },
  menus: {
    $comment: 'The hub\'s SECOND menu family — Expressive vertical menus — transcribed for the record, NOT applied (capture-once). Three sets: md.comp.menus (common, 59 rows) + md.comp.menus.standard (84) + md.comp.menus.vibrant (70). Androidx carries the same split (StandardMenuTokens/VibrantMenuTokens/SegmentedMenuTokens v24.1.2). No API variant exposes it; applying it is a separate API decision (it changes container color, item height, shapes and adds groups/gaps/submenus).',
    applied: false,
    whyNotExposed: 'the Expressive vertical menu is a different component family: grouped containers with 2dp gaps, 44dp items, corner-large containers, selection fills, active/submenu shape morphing and submenu positioning. The applied surface is the baseline dropdown (the legacy semantics, agreed by androidx\'s classic DropdownMenu); the transcription stands ready for a future wave',
    common: {
      source: 'md.comp.menus rows',
      containerShape: 'corner-large (16) — active.container corner-large; inactive.container corner-small (8); group corner-small; group.padding 2dp; gap 2dp',
      itemShape: 'corner-extra-small; first/last-child corner-medium with inner-corner extra-small (the morph ladder); selected corner-medium',
      itemGeometry: 'height 44dp; top/bottom space 8dp; leading/trailing space 16dp; between space 12dp; icons 20dp; horizontal variant: container top/bottom space 8dp, item 6dp, icon-only 16dp, gap 4dp',
      containerElevation: 'level2 (SegmentedMenuTokens.ContainerElevation agrees)',
      typescale: 'label-text label-large; supporting-text body-small; trailing-supporting-text label-large',
    },
    standard: {
      source: 'md.comp.menus.standard rows; androidx StandardMenuTokens v24.1.2',
      containerColor: 'surface-container-low (androidx agrees)',
      itemContainerColor: 'surface-container-low',
      label: 'on-surface',
      supportingText: 'on-surface-variant',
      trailingSupportingText: 'on-surface-variant',
      icons: 'on-surface-variant',
      selected: 'container tertiary-container, content on-tertiary-container (androidx agrees)',
      disabled: 'on-surface @ 0.38 (androidx agrees)',
      stateLayers: 'hover/focus/pressed on-surface (enabled); selected states on-tertiary-container',
    },
    vibrant: {
      source: 'md.comp.menus.vibrant rows; androidx VibrantMenuTokens v24.1.2',
      containerColor: 'tertiary-container',
      selected: 'container tertiary, content on-tertiary',
      stateLayers: 'on-tertiary-container (enabled), on-tertiary (selected)',
      guidance: '\'Vibrant menus are more prominent so should be used sparingly\' (hub Color section)',
    },
    androidxDeltas: 'androidx expressive ItemLabelTextFont = BodyLarge where the hub says label-large (androidxDelta.expressiveLabelFont); androidx item height 44dp agrees; androidx adds flag-gated precision-pointer paddings (androidxDelta.precisionPointer)',
  },
  notExposed: {
    $comment: 'official data or behaviors transcribed for completeness with no slot in the backward-compatible API — exposing them is a separate API decision.',
    supportingText: {
      source: 'md.comp.menus.menu-item.supporting-text.* (Expressive common set: body-small; standard color on-surface-variant); the baseline anatomy/measurements publish none',
      whyNotExposed: 'no MenuItem slot in the backward-compatible API; the two-line item rides the Expressive family (menus.whyNotExposed)',
    },
    verticalMenus: 'the whole md.comp.menus family — see the menus block (applied: false)',
    repositioning: {
      source: 'hub guidelines: \'A menu is positioned relative to the window edge… If a menu is in a position to be cut off, it should automatically reposition to appear to the left, right, or above the element that generates it\'; androidx MenuPosition providers clamp the popup into the window',
      whyNotExposed: 'ENGINE LIMIT, recorded honestly: the anchored API positions the panel relative to the trigger\'s parent via absolute styles — nsh has no anchor-bounds measurement or popup-window layer, so edge detection/re-clamping cannot be implemented; the caller chooses `align` (the fixture\'s align:\'top\' row is the manual escape hatch)',
    },
    outsidePress: {
      source: 'hub accessibility dismissal \'Tapping … outside of the menu\'; androidx popup windows dismiss on any outside hit',
      whyNotExposed: 'ENGINE LIMIT: absolute positioning resolves against the anchor\'s relative parent, so a window-wide catcher is unreachable from inside the anchor subtree — the catcher covers the anchor ±64pt (behavior.outsidePress); taps beyond it reach the page',
    },
    scrolling: 'EXPOSED as Menu.scrollable/maxHeight (see scrollable + containerMaxHeight): entries mount in a native Scroll with the platform indicator, capped at windowSize().height - 2x48dp. The headless evidence boundary: the native indicator is not persistent while idle on desktop (it shows on pointer movement) — the spec says persistent; the engine exposes only a boolean scrollbar channel.',
    keyboardNavigation: 'The hub keyboard table (Tab/Up/Down/Space/Enter/Letters/Escape) is the framework focus machinery; Escape is implemented for the menu chain. The FIELD forms forward only Input.onChange/onFocus through TextField, so arrow/Enter traversal of the option list is a recorded boundary (filtering itself is fully applied). The exposed dropdown uses Input.readonly, so typing/paste are rejected by the platform while focus/selection stay available.',
    submenus: 'EXPOSED as MenuItem.submenu/submenuTestID/onSubmenuLayout (see submenu). Engine boundaries: right-side placement only (no RTL mirroring), no edge clamping (the caller controls the anchor), no Expressive submenu corner-morph motion (the md.comp.menus family is transcribed not applied), and a submenu is not supported INSIDE a scrolling panel (the Scroll clips the side panel).',
    multiSelect: 'EXPOSED as MultiAutocompleteField (values + onChange; selected values render as the Chip input variant with onDelete). A plain Menu remains per-item `selected` and caller-owned open, matching the legacy contract.',
    contextMenuWiring: 'nsh exposes a native context-menu channel (App.rightClick / Menu.popup in the test API); wiring this component to it would duplicate a platform surface — not attempted',
    autocompleteFieldRows: 'No md.comp.menu.* field rows exist (the baseline set has none and the Expressive sets publish none either). The trigger reads the TEXT FIELD family\'s rows instead of inventing a comp.menu.autocomplete.* group — see provenance.fields.',
  },
} satisfies MenuTokenData
