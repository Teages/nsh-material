/**
 * NavigationRail design data (L1), moved here from ./tokens.json — every key,
 * value and provenance record is preserved, including `$comment` and `source`.
 * The schema below is the data contract: a value edit changes one field, a
 * structural edit fails `nsh check` until the schema says which rows the
 * renderer and its tests may rely on.
 *
 * md.comp.nav-rail.* — the PROVENANCE, behaviors and retired rows of the Expressive navigation rail. Every hub ROW of the six active sets (colors, state-layer opacities, geometry, shapes, elevations, label typography) is a component TOKEN now: it lives as a reference/derivation/literal in ./tokens.ts under the hub's own row names (namespace comp.navRail.*, see that file's header for the row map). This file keeps: where the tables come from, the androidx deltas and additions, the api/naming mapping onto the legacy prop names, the measurements that are NOT token rows, and the rows the hub publishes that are transcribed-not-applied (the retired BASELINE set, its badge rows, the moved expanded trailing-space row, the unpublished focus-indicator values). The SHARED drawer menu-item rows live under sharedDrawerMenuItem (absorbed into src/components/navigation-drawer/tokens.ts; this block keeps the original transcription).
 *
 * Data only: type-only imports, no theme reads, no functions — the resolver
 * layer (./tokens.ts, ./index.tsx) projects these rows into `md.comp.*`
 * nodes. Plain objects, arrays and scalars keep the file JSON-exportable for
 * the future Rust data migration.
 */

import type { CornerToken, TypeRole } from '../../foundation/theme'

/** The shape every row of this family's design data must keep. */
interface NavigationRailTokenData {
  $comment: string
  version: number
  source: {
    hub: string
    androidx: string
  }
  naming: {
    $comment: string
    collapsed: string
    expanded: string
    itemOrientation: string
  }
  provenance: {
    $comment: string
    containers: string
    itemCommon: string
    itemVertical: string
    itemHorizontal: string
    colors: string
    stateLayerOpacity: string
    labelTypeColumns: string
    scrim: string
    horizontalActiveLabel: string
  }
  measurements: {
    $comment: string
    railBottomPadding: string
    headerSpace: string
    horizontalItemHeight: string
    verticalPillSpaces: string
    horizontalPillVerticalPadding: string
    hitTarget: string
  }
  motion: {
    $comment: string
    source: string
    indicatorAlpha: string
    indicatorSize: string
    shape: string
    labelAlpha: string
  }
  behavior: {
    pressFeedback: string
    targetFullWidth: string
    selection: string
    alignment: string
    orientation: string
    presentation: string
    responsive: string
    labels: string
    itemCount: string
    modalExpanded: string
    a11y: string
    iconPair: string
  }
  androidxDelta: {
    $comment: string
    itemHeight: string
    itemVerticalSpace: string
    iconLabelGap: string
    headerSpace: string
    railBottomSpace: string
    rippleClipping: string
    horizontalRowHeight: string
  }
  notExposed: {
    $comment: string
    badges: {
      source: string
      whyNotExposed: string
    }
    menuSlot: {
      source: string
      whyNotExposed: string
    }
    dividerOption: {
      source: string
      whyNotExposed: string
    }
    focusIndicator: {
      source: string
      whyNotExposed: string
    }
    expandedHidden: {
      source: string
      whyNotExposed: string
    }
    expandedVerticalTrailingSpace: {
      source: string
      whyNotExposed: string
    }
  }
  sharedDrawerMenuItem: {
    $comment: string
    source: string
    sharedWithDrawer: string
    iconSize: {
      value: number
      source: string
    }
    activeIndicator: {
      height: {
        value: number
        source: string
      }
      shape: {
        value: CornerToken | 'full'
        source: string
      }
      width: {
        value: number
        source: string
      }
    }
    label: {
      type: {
        value: TypeRole
        source: string
      }
      activeWeightProminent: {
        value: boolean
        source: string
      }
    }
    stateLayers: {
      contentDarkening: string
      opacity: string
    }
    focusIndicator: {
      thickness: string
      outlineOffset: string
    }
    measurements: {
      containerWidth: {
        value: number
        source: string
      }
      itemHeight: {
        value: number
        source: string
      }
      indicatorPadding: {
        value: number
        source: string
      }
      leftPadding: {
        value: number
        source: string
      }
      rightPadding: {
        value: number
        source: string
      }
      headline: {
        type: TypeRole
        source: string
      }
    }
  }
}

/** `navigation-rail` design data — values transcribed with their sources in the records below. */
export const NAVIGATION_RAIL_TOKEN_DATA = {
  $comment: 'md.comp.nav-rail.* — the PROVENANCE, behaviors and retired rows of the Expressive navigation rail. Every hub ROW of the six active sets (colors, state-layer opacities, geometry, shapes, elevations, label typography) is a component TOKEN now: it lives as a reference/derivation/literal in ./tokens.ts under the hub\'s own row names (namespace comp.navRail.*, see that file\'s header for the row map). This file keeps: where the tables come from, the androidx deltas and additions, the api/naming mapping onto the legacy prop names, the measurements that are NOT token rows, and the rows the hub publishes that are transcribed-not-applied (the retired BASELINE set, its badge rows, the moved expanded trailing-space row, the unpublished focus-indicator values). The SHARED drawer menu-item rows live under sharedDrawerMenuItem (absorbed into src/components/navigation-drawer/tokens.ts; this block keeps the original transcription).',
  version: 2,
  source: {
    hub: 'md3-reference-hub docs/components/navigation-rail/specs.md — token sets md.comp.nav-rail (14), md.comp.nav-rail.collapsed (7), md.comp.nav-rail.expanded (11), md.comp.nav-rail.item (10), md.comp.nav-rail.item.vertical (6), md.comp.nav-rail.item.horizontal (5); guidelines.md (alignment, menu/FAB slots, label rules, badges, divider); accessibility.md (roles, target area, keyboard)',
    androidx: 'androidx-material3 NavigationRail.kt (v0_11_0 file set; NavigationRailItem is in the same file) + tokens/NavigationRailColorTokens.kt, NavigationRailCollapsedTokens.kt, NavigationRailExpandedTokens.kt, NavigationRailVerticalItemTokens.kt, NavigationRailHorizontalItemTokens.kt, NavigationRailBaselineItemTokens.kt; NavigationDrawer.kt + tokens/NavigationDrawerTokens.kt read for the shared menu-item evidence only',
  },
  naming: {
    $comment: 'the hub\'s Expressive update renamed the family md.comp.navigation-rail → md.comp.nav-rail and split it into six sets that compose (Common 14 rows, Collapsed 7, Expanded 11, item Common 10, item Vertical 6, item Horizontal 5). The multi-word namespace is camelCased exactly like nav-bar: md.comp.nav-rail → comp.navRail; NAVIGATION_RAIL_TOKEN_NAME = \'navRail\' is the registration key / override address. \'collapsed\' is the ONLY recommended always-visible rail (the baseline 80dp set is deprecated). API mapping: variant \'collapsed\' (default, backward compatible with the pre-rebuild rail) / \'expanded\' (the hub\'s expanded rail, standard or modal).',
    collapsed: 'md.comp.nav-rail.collapsed — the rail the hub recommends; API default width \'narrow\' keeps the pre-rebuild 80dp geometry (collapsed.narrow.container.width)',
    expanded: 'md.comp.nav-rail.expanded — horizontal side-by-side items (item.horizontal), 220–360dp wide, standard or modal',
    itemOrientation: 'md.comp.nav-rail.item.vertical / .horizontal name the ITEM layout (stacked / side-by-side), never the rail axis: the rail always runs vertically along the leading edge (guidelines.md:107-113). orientation \'horizontal\' selects the expanded container + the horizontal item set (specs.md:82-83, 168-178).',
  },
  provenance: {
    $comment: 'Where each row group lives in the DEFINITION (./tokens.ts). Values are NOT duplicated here.',
    containers: 'collapsed.container.{width,elevation,shape,color}, collapsed.narrow.container.width, collapsed.{topSpace,item.verticalSpace}; expanded.container.{width.minimum,width.maximum,elevation,shape,color}, expanded.modal.container.{elevation,shape,color}, expanded.{topSpace,betweenItemSpace}. Elevated fills: collapsed/expanded standard surface (level0, corner none); expanded modal surface-container (level2, corner large). androidx NavigationRailCollapsedTokens/ExpandedTokens agree on every row except its ModalContainerColor TODO (hub applied).',
    itemCommon: 'item.{icon.size,activeIndicator.shape,activeIndicator.leadingSpace,activeIndicator.iconLabelSpace,activeIndicator.trailingSpace,container.height,container.shape,container.verticalSpace,headerSpaceMinimum}; item.short.container.height. Both androidx item token files agree.',
    itemVertical: 'item.vertical.activeIndicator.{height,width}, item.vertical.iconLabelSpace, item.vertical.leadingSpace/trailingSpace, item.vertical.labelText.{font,size,lineHeight,tracking,weight,type} (= label-medium). androidx NavigationRailVerticalItemTokens agrees (its LeadingSpace/TrailingSpace rows are transcribed; see measurements.verticalPillSpaces for how the renderer consumes them).',
    itemHorizontal: 'item.horizontal.activeIndicator.height, item.horizontal.fullWidth.{leadingSpace,trailingSpace}, item.horizontal.iconLabelSpace (derived from the common row, a set override still wins), item.horizontal.labelText.* (= label-large). androidx NavigationRailHorizontalItemTokens agrees.',
    colors: 'item.active.{icon.color,labelText.color,indicator.color}, item.inactive.{icon.color,labelText.color}, item.<active|inactive>.<hovered|focused|pressed>.stateLayer. The ACTIVE label is secondary (androidx ItemActiveLabelText agrees); icons on-secondary-container / on-surface-variant; indicator secondary-container; BOTH selection states layer on-secondary-container at the sys interaction opacities. The baseline on-surface layer and the on-surface active label are retired (see the old ledger (git history)).',
    stateLayerOpacity: 'the hub prints each interaction row\'s OPACITY once, under the active selection (item.active.<hovered|focused|pressed>.stateLayer.opacity); it is an INTERACTION-STATE row, so both selection states read it while each keeps its own color leaf (item.inactive.<state>.stateLayer.color has no opacity sibling in the hub table). The values reference md.sys.state.<state>.stateLayerOpacity (0.08/0.1/0.1) and are never duplicated.',
    labelTypeColumns: 'each TYPOGRAPHY row is published as its five sys column rows plus a `type` aggregate DERIVED from exactly those columns (textStyleFromColumns), so a column override and the aggregate can never disagree while a direct `type` override still wins.',
    scrim: 'ANDROIDX ADDITION — the hub nav-rail sets define NO scrim row. androidx ScrimDefaults (md.sys.color.scrim @ ContainerOpacity 0.32) is applied as the explicit extension leaf scrim.color, the drawer/dialog ruling.',
    horizontalActiveLabel: 'ANDROIDX ADDITION — the hub color-roles figure says the horizontal active label is on-secondary-container but publishes no separate row. androidx selectedTextColorStartIconPosition = ItemActiveIcon (WideNavigationRail.kt, itself TODOing the missing token), so the resolver composes item.active.icon.color for the horizontal item\'s selected label.',
  },
  measurements: {
    $comment: 'androidx-derived numbers that are NOT hub token rows — the component\'s own derivation from published rows, kept here (not duplicated as token values).',
    railBottomPadding: '4 — androidx NavigationRailVerticalPadding pads the rail\'s bottom; the hub defines top-space only, so this is the recorded androidx addition applied as paddingBottom.',
    headerSpace: 'the hub names item.header-space-minimum a MINIMUM (40dp); the renderer uses it as the fixed header→items gap (androidx NavigationRailHeaderPadding is 8dp — the hub wins, delta below).',
    horizontalItemHeight: 'the horizontal set publishes no container height; item.short.container.height (56) is the full-width row height (androidx drawer-style rows are also 56), while item.horizontal.activeIndicator.height (56) is the pill.',
    verticalPillSpaces: 'item.vertical.leading-space/trailing-space (16 each) are the vertical pill\'s internal icon spaces: 24 (icon) + 16 + 16 = the published 56dp active-indicator width. androidx derives the same 16 from (ActiveIndicatorWidth − IconSize)/2 instead of reading its LeadingSpace rows.',
    horizontalPillVerticalPadding: '(item.horizontal.activeIndicator.height − item.icon.size)/2 = (56−24)/2 = 16 — computed in the renderer, no separate token exists (the horizontal pill uses content alignment, not an explicit vertical padding).',
    hitTarget: 'the 80×64 collapsed item and the 56-high horizontal row already clear the 48dp minimum; no hitSlop is added.',
  },
  motion: {
    $comment: 'the hub nav-rail sets define NO motion tokens; androidx NavigationRailItem.kt hardcodes the two selection animations (with a \'TODO Load the motionScheme tokens\' comment in the source). Transcribed from that code and applied via the springTransition CSS approximation (documented deviation, not the spring).',
    source: 'androidx NavigationRail.kt — animateFloatAsState(if (selected) 1f else 0f, MotionSchemeKeyTokens.DefaultEffects.value()) for the indicator/label ALPHA and MotionSchemeKeyTokens.FastSpatial.value() for the indicator SIZE',
    indicatorAlpha: 'defaultEffects spring (androidx alphaAnimationSpec)',
    indicatorSize: 'fastSpatial spring (androidx sizeAnimationProgress)',
    shape: 'the active indicator \'expands from the center of the icon\' on selection (hub guidelines Selection section) — rendered as a center-origin scaleX of the indicator between the icon width and the full 56dp pill, because the engine\'s native transition groups do not include width (style.rs transition_properties) and AnimatedValue cannot bind width; end states are exact, mid-flight is an approximation',
    labelAlpha: 'androidx fades the label (alpha = 1f when alwaysShowLabel, else alphaAnimationProgress) on DefaultEffects — applied to the label wrapper (engine supports transitionProperty \'opacity\')',
  },
  behavior: {
    pressFeedback: 'single ripple strategy (./ripple header): Android native android.ripple at the pressed row\'s color @ its own pressed opacity (on-secondary-container BOTH selection states, expressive rows); the ported ink on every other platform; hover/focus state layers on every platform, each pre-composited from ITS row\'s color @ ITS opacity row (md.comp.navRail.item.<active|inactive>.<state>.stateLayer + the active row\'s opacity). androidxDelta.rippleClipping records androidx\'s indicator-clipped ripple projection.',
    targetFullWidth: 'hub States section: \'The navigation item\'s target area always spans the full width of the nav rail, even if the item container hugs its contents\' — items are full-width press hosts (accessibility.md repeats it for expanded rails)',
    selection: 'hub guidelines: when a destination is tapped the icon becomes filled, changes color and the active indicator appears expanding from the icon center; only the current destination carries an indicator (\'Don\'t use the active indicator for more than one navigation item at a time\')',
    alignment: 'hub guidelines: \'Navigation rail items can be aligned as a group to the top or center of a layout. On tablets, use center alignment\' (guidelines.md:115); \'The menu icon and FAB should always be top-aligned\' (guidelines.md:117) — API alignment \'top\' (default, pre-rebuild) | \'center\' | \'bottom\' applies to the DESTINATION GROUP only, the header stays top-aligned. Bottom is an androidx extension, not a hub row: androidx WideNavigationRail accepts an Arrangement.Vertical (Top default) for its items and documents \'The header will always be at the top\' (WideNavigationRail.kt:140-141, 153) — Arrangement.Bottom places the group at the container\'s end.',
    orientation: 'md.comp.nav-rail.item.horizontal names an ITEM layout, not a horizontal rail: specs.md:82-83 \'For horizontal nav rail items, where elements are side-by-side\' vs \'where elements are stacked\'; the rail itself \'should always run vertically along the side of a layout. Don\'t make it horizontal. Use a navigation bar for horizontal navigation\' (guidelines.md:107-113). Reconciliation: API orientation \'vertical\' | \'horizontal\' controls the ITEM layout only (the rail axis stays vertical, anchored to the leading edge per guidelines.md:99); the horizontal item rows apply the 56dp indicator, 16dp full-width leading/trailing, 8dp icon-label gap and label-large rows (specs.md:168-178). Default stays the pre-wave mapping: variant=\'expanded\' → horizontal items, else vertical items.',
    presentation: 'androidx WideNavigationRail vs ModalWideNavigationRail: ModalWideNavigationRail takes hideOnCollapse (\'whether this wide navigation rail should slide offscreen when it collapses and be hidden\' — WideNavigationRail.kt:569,592) with a scrim (ScrimTokens.ContainerColor @ ContainerOpacity — WideNavigationRail.kt:1316-1317) and a dismiss request that collapses the state (WideNavigationRail.kt:800-806, 559-560 \'For a dismissible ModalWideNavigationRail, that enters from offscreen instead of expanding from the collapsed rail, set hideOnCollapse to true\'). API: dismissible=true renders the expanded modal rail above a scrim while open; scrim tap and Escape (keymap when:\'always\', Keyboard.dismiss first — dialog/drawer precedent) call onDismiss; presses inside the rail never dismiss. Scrim opacity 0.32 is androidx ScrimDefaults (ScrimTokens.ContainerOpacity), not a hub nav-rail row (same as navigation-drawer).',
    responsive: 'M3 window size classes (foundations/layout/breakpoints/overview.md:77-79): compact <600dp, medium 600-839dp, expanded 840-1199dp. Hub navigation-rail guidance: \'Compact: Don\'t use a standard navigation rail for compact layouts due to space constraints. Use a navigation bar instead\' (guidelines.md:261); \'Medium: Use a navigation rail\' (guidelines.md:263); \'Expanded to extra-large: Use a navigation rail, not a navigation bar\' (guidelines.md:265); expanded rails can be \'expanded over content on smaller screen sizes\' (guidelines.md:81). API responsive=true reads windowSize().width reactively: compact hides the inline rail (caller\'s menu trigger sets open → dismissible modal overlay), medium shows the collapsed rail, expanded shows the expanded rail. The 600/840 thresholds come from the hub breakpoints page, not a nav-rail token row.',
    labels: 'hub guidelines: all navigation items require a one-word label; never truncate or shrink the type; API alwaysShowLabel (default true, androidx NavigationRailItem param) fades the label of unselected items when false',
    itemCount: 'hub guidelines: the collapsed rail carries 3–7 destinations (not enforced by the API)',
    modalExpanded: 'the modal expanded rail (variant \'expanded\' + modal) overlaps body content and is opened from a menu icon — the CALLER hosts it in an overlay; the component carries only the container styling (color surface-container, elevation level2, corner large)',
    a11y: 'container role tablist, items role tab reporting accessibilityState.selected; the item\'s accessibility label is the visible label (hub accessibility.md labeling); keyboard per hub (Tab/Arrows navigate, Space/Enter activate) rides the framework\'s press machinery',
    iconPair: 'selected destinations show the FILLED icon (hub guidelines/a11y: filled vs outlined pair; semibold when no filled style exists — procedural icon limit, icon-button precedent); the item\'s activeIcon is used when selected, falling back to icon (navigation-bar precedent)',
  },
  androidxDelta: {
    $comment: 'hub wins over androidx; every divergence recorded here.',
    itemHeight: 'androidx NavigationRailItemHeight = NavigationRailVerticalItemTokens.ActiveIndicatorWidth = 56dp; hub common container.height = 64dp (with .short = 56) — hub 64 applied to vertical items',
    itemVerticalSpace: 'androidx NavigationRailItemVerticalPadding = 4.dp; hub item.container.vertical-space = 6dp — hub applied',
    iconLabelGap: 'androidx placeLabelAndIcon gaps indicator→label by IndicatorVerticalPaddingWithLabel(4) + ItemVerticalPadding(4) = 8dp; hub vertical icon-label-space = 4dp — hub applied',
    headerSpace: 'androidx inserts an 8dp spacer under the header (NavigationRailHeaderPadding); hub item.header-space-minimum = 40dp — hub applied as the header→items gap (the token names it a MINIMUM; the renderer uses it as the fixed gap)',
    railBottomSpace: 'hub defines top-space only; androidx pads the rail vertically by NavigationRailVerticalPadding = 4dp — androidx 4 applied as paddingBottom (androidx addition)',
    rippleClipping: 'androidx maps the item\'s interaction onto the INDICATOR pill (MappedInteractionSource, \'the entire item is selectable, but only the indicator pill shows the ripple\') and the hub a11y page says \'a ripple passes through the indicator\'; the single-ripple strategy ripples the full-width item cell instead (the hub state-layer rows are ITEM rows and the target area spans the full width). Recorded as a projection — revisit if a bounded-ink primitive lands.',
    horizontalRowHeight: 'androidx drawer-style horizontal rows are 56dp; the hub common item.container.height 64dp is applied to VERTICAL items only — horizontal items take shortContainerHeight 56 = the horizontal indicator height (the hub horizontal set defines no separate container height)',
  },
  notExposed: {
    $comment: 'official data transcribed for completeness with no slot in the backward-compatible API — exposing them is a separate API decision.',
    badges: {
      source: 'hub anatomy: small/large badge + label are optional rail-item elements; placement \'upper right corner of the icon\' (compact) / \'next to the label text\' (expanded) per guidelines',
      whyNotExposed: 'the item API has no badge slot (NavigationBarItem-compatible items); wrapping an Icon in the Badge component in the icon slot already renders one — a dedicated slot is an API-extension decision',
    },
    menuSlot: {
      source: 'hub anatomy: the optional menu button toggles collapsed↔expanded and swaps its glyph when expanded',
      whyNotExposed: 'the single header slot hosts any composition (menu + FAB in a column per the common layouts); a second slot would fork spacing control with no token to guide it (menu rows are deprecated, see baselineDeprecated.menuRows)',
    },
    dividerOption: {
      source: 'hub guidelines Divider section: an optional vertical divider on the rail\'s trailing edge when content scrolls underneath',
      whyNotExposed: 'a composition concern — the caller renders <Divider /> beside the rail; no rail token set defines divider rows',
    },
    focusIndicator: {
      source: 'the navigation family\'s focus rows (drawer/nav-bar sets): focus.indicator.color = md.sys.color.secondary, thickness = md.sys.state.focus-indicator.thickness, outline.offset = inner-offset',
      whyNotExposed: 'the sys focus-indicator thickness/offset values are UNPUBLISHED by the hub (search-bar precedent: transcribed-not-applied); focus visuals ride the framework focus state',
    },
    expandedHidden: {
      source: 'hub configurations: \'Hide when collapsed\' (expanded behavior) + predictive back (modal expanded, Android)',
      whyNotExposed: 'predictive back is a platform gesture outside the component (androidx ModalWideNavigationRailProperties.shouldDismissOnBackPress; WideNavigationRail.kt:1504-1508). The hide/presentation half is now exposed as dismissible + responsive; the Android predictive-back preview is not.',
    },
    expandedVerticalTrailingSpace: {
      source: 'md.comp.nav-rail.expanded.vertical.trailing-space = 20dp — hub description: \'Token moved to nav rail item horizontal set\'',
      whyNotExposed: 'the row is addressable as expanded.vertical.trailingSpace but is transcribed-not-applied: the hub itself says it moved to the item.horizontal set, whose full-width.leading/trailing-space rows (16/16) are what the expanded rows consume. Applying 20dp as well would double-inset the row.',
    },
  },
  sharedDrawerMenuItem: {
    $comment: 'SHARED WITH DRAWER — navigation-drawer.tsx + ../navigation-drawer/tokens.json references THIS block instead of re-deriving the menu-item rows. The hub\'s drawer page keeps the baseline md.comp.navigation-drawer set (\'For the baseline navigation drawer. For expressive, use the expanded nav rail instead md.comp.nav-rail.expanded\') — the item rows below are that set\'s menu-item anatomy (not itself marked deprecated per-row); the drawer\'s own notes decide baseline-vs-expressive.',
    source: 'md3-reference-hub docs/components/navigation-drawer/specs.md (md.comp.navigation-drawer item rows) + androidx NavigationDrawer.kt / tokens/NavigationDrawerTokens.kt (v0_11_0); drawer measurements tables (standard + modal)',
    sharedWithDrawer: 'navigation-drawer.tsx references these rows',
    iconSize: {
      value: 24,
      source: 'md.comp.navigation-drawer.icon.size = 24dp; androidx IconSize = 24.0.dp',
    },
    activeIndicator: {
      height: {
        value: 56,
        source: 'md.comp.navigation-drawer.active-indicator.height = 56dp; androidx ActiveIndicatorHeight = 56.0.dp',
      },
      shape: {
        value: 'full',
        source: 'md.comp.navigation-drawer.active-indicator.shape = md.sys.shape.corner.full; androidx ActiveIndicatorShape = CornerFull',
      },
      width: {
        value: 336,
        source: 'md.comp.navigation-drawer.active-indicator.width = 336dp; androidx ActiveIndicatorWidth = 336.0.dp (360 container − 2×12 inset)',
      },
    },
    label: {
      type: {
        value: 'labelLarge',
        source: 'md.comp.navigation-drawer.label-text.* = md.sys.typescale.label-large; androidx LabelTextFont = LabelLarge',
      },
      activeWeightProminent: {
        value: true,
        source: 'md.comp.navigation-drawer.active.label-text.weight = md.sys.typescale.label-large.weight.prominent (the emphasized label-large weight)',
      },
    },
    stateLayers: {
      contentDarkening: 'inactive hover/focus/pressed icon + label darken to on-surface (md.comp.navigation-drawer.inactive.(hover|focus|pressed).(icon|label-text).color; androidx Inactive{Hover,Focus,Pressed}{Icon,LabelTextColor} agree); active stays on-secondary-container',
      opacity: 'md.sys.state.(hover|focus|pressed).state-layer-opacity (0.08/0.1/0.1)',
    },
    focusIndicator: {
      thickness: 'md.sys.state.focus-indicator.thickness — UNPUBLISHED value (search-bar precedent)',
      outlineOffset: 'md.sys.state.focus-indicator.inner-offset — UNPUBLISHED value',
    },
    measurements: {
      containerWidth: {
        value: 360,
        source: 'md.comp.navigation-drawer.container.width = 360dp',
      },
      itemHeight: {
        value: 56,
        source: 'androidx drawer item height (= ActiveIndicatorHeight 56); the hub measurements table lists the indicator, not the row',
      },
      indicatorPadding: {
        value: 12,
        source: 'drawer standard measurements \'Active indicator padding 12dp\' (360−336)/2',
      },
      leftPadding: {
        value: 28,
        source: 'drawer standard measurements \'Left padding 28dp\' (12 inset + 16 indicator leading space)',
      },
      rightPadding: {
        value: 28,
        source: 'drawer standard measurements \'Right padding 28dp\'',
      },
      headline: {
        type: 'titleSmall',
        source: 'md.comp.navigation-drawer.headline.*; androidx Headline{Color,Font} agree (not a menu-item row — recorded for the drawer\'s convenience)',
      },
    },
  },
} satisfies NavigationRailTokenData
