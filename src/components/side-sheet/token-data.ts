/**
 * SideSheet design data (L1), moved here from ./tokens.json — every key,
 * value and provenance record is preserved, including `$comment` and `source`.
 * The schema below is the data contract: a value edit changes one field, a
 * structural edit fails `nsh check` until the schema says which rows the
 * renderer and its tests may rely on.
 *
 * md.comp.sheet.side — the NON-TOKEN columns of the side sheet's ONLY hub token set (31 rows). Every hub TOKEN row is a component token now: ./tokens.ts defines md.comp.sheet.side.* (the two-segment registration name "sheet.side") — docked.standard/modal container color+elevation, the shared docked container shape/width/height, the modal shape, the headline's five typescale columns plus their derived type row and color, divider color, the three action interaction rows (label-text color, state-layer color+opacity), the focus-indicator rows, detached.container.shape — with source citations, the 2 deprecated rows and the unconsumed-row list in its header. THIS file keeps the width/height/max-width measurements that are NOT token rows, padding/type/icon/motion/behavior notes, the androidx deltas and the deprecated transcriptions. The set covers both variants: the width/height/shape/headline/action/focus rows are shared and the container rows are split by variant. The hub set defines NO scrim rows; the modal scrim therefore rides the repository's androidx ScrimDefaults convention (md.sys.color.scrim @ 32%), published as the docked.modal.scrim.{color,opacity} extension. Source conflicts resolve per the token provenance notes: the hub table wins over annotations and androidx; divergences live in androidxDelta.
 *
 * Data only: type-only imports, no theme reads, no functions — the resolver
 * layer (./tokens.ts, ./index.tsx) projects these rows into `md.comp.*`
 * nodes. Plain objects, arrays and scalars keep the file JSON-exportable for
 * the future Rust data migration.
 */

import type { TypeRole } from '../../foundation/theme'

/** The shape every row of this family's design data must keep. */
interface SideSheetTokenData {
  $comment: string
  version: number
  source: {
    hub: string
    androidx: string
  }
  naming: {
    namespace: string
    standard: string
    modal: string
  }
  container: {
    $comment: string
    source: string
    maxWidth: number
    maxWidthSource: string
    widthMovedToToken: string
    heightMovedToToken: string
    standardShapeMovedToToken: string
    modalShapeMovedToToken: string
  }
  headline: {
    source: string
    spaceBelow: number
    spaceBelowSource: string
  }
  icon: {
    source: string
    size: number
    sizeSource: string
  }
  padding: {
    source: string
    horizontal: number
    horizontalSource: string
    horizontalWithIconStart: number
    horizontalWithIconStartSource: string
    betweenTopElements: number
    betweenTopElementsSource: string
    actionsTop: number
    actionsTopSource: string
    actionsBottom: number
    actionsBottomSource: string
  }
  action: {
    source: string
    typeRole: TypeRole
    typeRoleSource: string
    gap: number
    gapSource: string
  }
  divider: {
    source: string
    consumedBy: string
    height: number
    heightSource: string
  }
  behavior: {
    dismissal: string
    scrolling: string
    placement: string
    rtl: string
  }
  unconsumed: {
    $comment: string
    focusIndicator: string
    detachedShape: string
  }
  androidxDelta: {
    scrim: string
    composeAvailability: string
    paddingWithIcon: string
    focusIndicator: string
    modalShapeStart: string
  }
}

/** `side-sheet` design data — values transcribed with their sources in the records below. */
export const SIDE_SHEET_TOKEN_DATA = {
  $comment: 'md.comp.sheet.side — the NON-TOKEN columns of the side sheet\'s ONLY hub token set (31 rows). Every hub TOKEN row is a component token now: ./tokens.ts defines md.comp.sheet.side.* (the two-segment registration name "sheet.side") — docked.standard/modal container color+elevation, the shared docked container shape/width/height, the modal shape, the headline\'s five typescale columns plus their derived type row and color, divider color, the three action interaction rows (label-text color, state-layer color+opacity), the focus-indicator rows, detached.container.shape — with source citations, the 2 deprecated rows and the unconsumed-row list in its header. THIS file keeps the width/height/max-width measurements that are NOT token rows, padding/type/icon/motion/behavior notes, the androidx deltas and the deprecated transcriptions. The set covers both variants: the width/height/shape/headline/action/focus rows are shared and the container rows are split by variant. The hub set defines NO scrim rows; the modal scrim therefore rides the repository\'s androidx ScrimDefaults convention (md.sys.color.scrim @ 32%), published as the docked.modal.scrim.{color,opacity} extension. Source conflicts resolve per the token provenance notes: the hub table wins over annotations and androidx; divergences live in androidxDelta.',
  version: 1,
  source: {
    hub: 'md3-reference-hub docs/components/side-sheets/specs.md (2026-05-18 snapshot) — token set md.comp.sheet.side (31 rows), measurements tables \'Standard side sheet measurements\' + \'Modal side sheet measurements\'; overview.md (two variants, 16dp modal corner, RTL); guidelines.md (anatomy: container/back/close/actions/divider/content, standard vs modal usage, edge placement, adaptive width, independent vertical scrolling, no horizontal scrolling); accessibility.md (role Dialog, always-present close affordance, headline→close→cancel→save focus order, Tab/Space/Enter, dismissible by assistive technology)',
    androidx: 'androidx-material3 (v0_11_0) — Jetpack Compose has NO SideSheet implementation in this snapshot (hub STATUS_TABLE: JETPACK_IMPLEMENTATION UNAVAILABLE). The 32% scrim and overlay/dismissal mechanics follow the repository\'s androidx ScrimDefaults convention (Scrim.kt ScrimTokens.ContainerOpacity = 0.32f) already used by dialog/bottom-sheet/navigation-drawer; MDC-Android SideSheet.md remains the implementation reference named by the hub.',
  },
  naming: {
    namespace: 'md.comp.sheet.side.* — the hub\'s nested namespace, registration name "sheet.side" (the bottom sheet\'s "sheet.bottom" precedent). The legacy flat comp.side-sheet.* tree is retired; ./tokens.ts carries the row list.',
    standard: 'md.comp.sheet.side.docked.standard.* — permanently visible inline dock (docked.standard.container.color = surface, docked.standard.container.elevation = level0, shared docked.container.shape = corner none). `open` gates the dock in this API (the brief\'s standard contract; hub guidelines call standard sheets supplementary and persistent).',
    modal: 'md.comp.sheet.side.docked.modal.* — scrim overlay + slide-in sheet docked to the trailing/end edge (docked.modal.container.color = surface-container-low, docked.modal.container.elevation = level1, docked.modal.container.shape = corner.large.start on the sheet\'s leading/start edge)',
  },
  container: {
    $comment: 'the token rows (docked.container.width/height/shape, docked.(standard|modal).container.{color,elevation,shape}) live in ./tokens.ts; only the non-token measurements below stay here.',
    source: 'measurements tables \'Max-width | 400dp\' (both standard and modal)',
    maxWidth: 400,
    maxWidthSource: 'measurements tables \'Max-width | 400dp\' (both standard and modal); applied as width = min(requested, docked.container.width token, 400)',
    widthMovedToToken: 'md.comp.sheet.side.docked.container.width = 256dp (src/components/side-sheet/tokens.ts docked.container.width)',
    heightMovedToToken: 'md.comp.sheet.side.docked.container.height = 100 percent (tokens.ts docked.container.height)',
    standardShapeMovedToToken: 'md.comp.sheet.side.docked.container.shape = md.sys.shape.corner.none — shared by the standard dock',
    modalShapeMovedToToken: 'md.comp.sheet.side.docked.modal.container.shape = md.sys.shape.corner.large.start — 16dp on the sheet\'s leading/start edge (the hub overview\'s \'16dp corner radius\'); applied to the physically leading/left corners of the trailing-edge dock (LTR; RTL mirroring remains a framework gap)',
  },
  headline: {
    source: 'md.comp.sheet.side.docked.headline.* — color and the five typescale columns + derived type row live in ./tokens.ts',
    spaceBelow: 12,
    spaceBelowSource: 'measurements tables \'Padding between top elements | 12dp\'',
  },
  icon: {
    source: 'guidelines.md anatomy \'Back icon button (optional)\' + accessibility.md focus order (headline → close → cancel → save); no icon token rows exist in md.comp.sheet.side',
    size: 24,
    sizeSource: 'engineering constant: 24dp matches the repository\'s icon-button default and the side-sheet anatomy figure; NOT a hub token row. The icon COLOR is the recorded engineering default (md.sys.color.on-surface-variant), read through the docked.headline.color token so a theme override applies to the leading icon and the close glyph',
  },
  padding: {
    source: 'measurements tables (standard + modal)',
    horizontal: 24,
    horizontalSource: '\'Start/end padding | 24dp\'',
    horizontalWithIconStart: 16,
    horizontalWithIconStartSource: 'modal measurements \'Start padding with icon | 16dp\'',
    betweenTopElements: 12,
    betweenTopElementsSource: '\'Padding between top elements | 12dp\'',
    actionsTop: 16,
    actionsTopSource: '\'Bottom actions top padding | 16dp\'',
    actionsBottom: 24,
    actionsBottomSource: '\'Bottom actions bottom padding | 24dp\'',
  },
  action: {
    source: 'md.comp.sheet.side.docked.action.(hover|focus|pressed).* rows live in ./tokens.ts (label-text.color + state-layer.color + state-layer.opacity); the renderer hosts actions as the Button component\'s TEXT variant (ONE renderer, no second button) and hands it these rows through one nested theme scope around the action row (`comp.button.text.<state>.{labelText.color,stateLayer.*}`, ../button/action-theme.ts) — the Button still owns the ink/state-layer machinery, the hover/focus/press state machine and the disabled semantics; only the VALUES are the sheet\'s. The hub publishes no REST action label row for this set, so the rest label stays the Button\'s text-variant color and no typography row is projected (there is none to project).',
    typeRole: 'labelLarge',
    typeRoleSource: 'Button text-variant label-large; the hub set defines no action typescale row',
    gap: 8,
    gapSource: 'engineering constant between adjacent action buttons (the hub table specifies alignment, not inter-button gaps)',
  },
  divider: {
    source: 'md.comp.sheet.side.docked.divider.color lives in ./tokens.ts (outline); CONSUMED by the opt-in `divider` prop, which draws the hub\'s conditional separator above the action row',
    consumedBy: 'SideSheet divider prop (opt-in, off by default per the hub\'s conditional-divider guidance); the caller enables it and the row\'s color paints the hairline',
    height: 1,
    heightSource: 'engineering constant (1dp hairline); the hub exposes only the divider color row',
  },
  behavior: {
    dismissal: 'modal: scrim tap, Escape, and the always-present close icon button all walk Keyboard.dismiss() → onDismiss (guidelines: modal sheets must be dismissed to interact with the content behind; accessibility: people must be able to dismiss with assistive technology). Standard: the close affordance calls onDismiss for the caller to hide the dock; there is no scrim/Escape machinery.',
    scrolling: 'the content region is an independent vertical Scroll (guidelines Behavior: side sheets can scroll independently, never horizontally). Actions stay pinned below the scroll region.',
    placement: 'docked to the trailing/end edge (guidelines: \'usually on the right side to avoid interference with any navigational components on the left edge\'). The modal sheet slides in from that edge and rounds its leading corners at 16dp.',
    rtl: 'guidelines require RTL mirroring (sheet on the left, elements reversed); nsh exposes no direction signal to components (navigation-drawer precedent), so this build assumes LTR and records RTL as a framework gap.',
  },
  unconsumed: {
    $comment: 'leaves defined in ./tokens.ts with NO applied nsh channel in this renderer — kept transcribed so the override addresses exist, never faked into a channel. docked.divider.color is consumed by the opt-in divider slot; docked.action.* is consumed through the nested Button projection (textActionThemeOverrides).',
    focusIndicator: 'docked.focus.indicator.{color,thickness,outline.offset} — the sheet itself owns no keyboard focus stop; the close IconButton and the action Buttons draw their own component focus styles',
    detachedShape: 'detached.container.shape = md.sys.shape.corner.large — the API offers no detached (floating, 16dp-margin) configuration',
  },
  androidxDelta: {
    scrim: 'the hub set has NO scrim rows; the 32% scrim is applied from the repository\'s androidx ScrimDefaults convention, published as the docked.modal.scrim.{color,opacity} extension (md.sys.color.scrim @ 0.32)',
    composeAvailability: 'the hub STATUS_TABLE marks JETPACK_IMPLEMENTATION UNAVAILABLE — there is no androidx Compose SideSheet source in the pinned snapshot to compare against; the MDC-Android SideSheet.md named by the hub is the remaining implementation reference',
    paddingWithIcon: 'the 16dp start-with-icon measurement is published only in the MODAL table; this build applies it to both variants\' header row (the icon slot exists on both)',
    focusIndicator: 'md.comp.sheet.side.docked.focus.indicator.* (secondary, sys thickness/offset) is transcribed-not-applied: the sys thickness/offset values are unpublished by the hub AND the sheet owns no focusable element, so keyboard focus rides the Button/IconButton framework focus state (search-bar/navigation-drawer precedent). Hub naming: focus-indicator.outer-offset; the vendored sys tree models focusIndicator.outerOffset (the only published address) — referenced.',
    modalShapeStart: 'the hub value is md.sys.shape.corner.large.start; the repo\'s corner tokens are direction-agnostic (no .start/.end axis), so the 16dp `large` corner is applied to the dock\'s physically leading corners under the LTR assumption',
  },
} satisfies SideSheetTokenData
