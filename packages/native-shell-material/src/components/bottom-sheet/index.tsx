/**
 * MD3 bottom sheets: one container row set for both variants — a modal scrim
 * overlay and a standard inline dock, each with a draggable 32×4 handle.
 *
 * References:
 * - .agents/skills/material-design/references/components/bottom-sheets/
 *   {specs,guidelines,accessibility,overview}.md
 * - .agents/skills/material-3/references/androidx-material3/
 *   {ModalBottomSheet,BottomSheet,SheetDefaults}.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   {SheetBottom,Scrim}Tokens.kt
 *
 * Modal layer: the surface is `nsh/base`'s `<Sheet>` — a modal dialog on every
 * platform (screen readers keep to it, the keyboard focus leaves what is under
 * it and comes back as it goes, Tab goes round its stops), so the app behind is
 * out of reach — guidelines.md §Modal bottom sheet "Like dialogs, modal bottom
 * sheets appear in front of app content, disabling all other app
 * functionality when they appear". The family keeps the look (container, the
 * 32×4 handle, the scrim color) and the M3 rules the base layer leaves open.
 *
 * Anchors: the platform drags between DETENTS whose heights the family
 * declares — `partial` is the hub's 50%-of-the-window cap (guidelines.md
 * §Modal "the initial vertical position of modal bottom sheets is capped at
 * 50% of the screen height", androidx `SheetValue.PartiallyExpanded`) and
 * `expanded` is the content's own height under the house 80% cap. A sheet
 * whose content fits inside the partial anchor has one height, so its handle
 * takes the hub's "… or close the sheet" arm (guidelines.md §Expansion
 * "Selecting the drag handle should toggle through preset heights or close the
 * sheet"); a two-anchor sheet's handle cycles partial ↔ expanded. The body
 * scrolls inside the current height (§Behavior "Bottom sheets should be
 * scrollable when their content exceeds the initial viewable height").
 *
 * Drag: the platform owns it (`Sheet`'s detents: follow the finger, spring to
 * the nearest, flick on, and a scroll at its top hands the drag over on iOS).
 * The pinned androidx constants this family used to apply —
 * `AnchoredDraggable.computeTarget`'s nearest-anchor rule with SheetDefaults'
 * 56dp positional and 125dp·s⁻¹ velocity thresholds (SheetDefaults.kt:74-90,
 * :577-579) — now settle only the STANDARD dock (`bottomSheetDragTarget`,
 * ./geometry.ts); the modal follows the platform's own thresholds.
 *
 * Dismiss REQUESTS follow androidx's `settleToDismiss` (ModalBottomSheet.kt:
 * 125-133): an EXPANDED two-anchor sheet collapses to its partial anchor
 * instead of dismissing (the backdrop press, Escape, Android back and the
 * platform's swipe all route through `requestDismiss`); only a partial (or
 * single-anchor) sheet takes the `onDismiss` path.
 *
 * Standard dock anchors: with `peekHeight` the inline dock gains androidx
 * BottomSheetScaffold's anchors (BottomSheetScaffold.kt:269-345:
 * PartiallyExpanded at `layoutHeight - peekHeightPx`, Hidden at
 * `layoutHeight`, Expanded at `layoutHeight - sheetHeight`): it starts
 * collapsed at the peek height, the handle press and a drag toggle
 * collapsed ↔ expanded through `expanded`/`onExpandedChange`, and the body
 * scrolls inside the current height. The hub's full-height collapse glyph is
 * caller app-bar chrome (guidelines.md:93-99), not this component's.
 */

import type { JSX, ViewRef, ViewStyle } from 'nsh'
import type { SheetDetent } from 'nsh/base'
import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { BaseTheme, ElevationRow } from '../../foundation/token/material-theme'
import type { SheetBottomTokenContract } from './tokens'
import {
  cleanup,
  createAnimatedValue,
  effect,
  Keyboard,
  keymap,
  Scroll,
  setAccessibilityFocus,
  signal,
  View,
  windowSize,
} from 'nsh'
import { Sheet } from 'nsh/base'
import { hitSlopForTarget, withAlpha } from '../../foundation/style'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { cornerRadiusFrom } from '../../foundation/token/read'
import { bottomSheetDragTarget } from './geometry'
import {
  BOTTOM_SHEET_TOKENS,

  sheetFocusIndicator,
} from './tokens'

export * from './geometry'
export * from './tokens'

/** The two hub variants. */
export type BottomSheetVariant = 'modal' | 'standard'

export interface BottomSheetProps {
  /**
   * Modal: whether the sheet shows. Standard: ignored (a permanently
   * visible inline dock — gate it by rendering).
   */
  open: boolean
  /**
   * "modal" (default): scrim overlay + docked sheet with dismissal
   * machinery. "standard": inline dock, no scrim, no dismissal.
   */
  variant?: BottomSheetVariant
  /**
   * Modal: called when the scrim is tapped, Escape pressed, the sheet
   * dragged down past the threshold, or the handle pressed by default.
   */
  onDismiss?: () => void
  /** Show the drag handle (default true — the hub marks it optional). */
  dragHandle?: boolean
  /**
   * The drag handle's screen-reader label (default "Drag handle" —
   * androidx's contentDescription string).
   */
  accessibilityLabel?: string
  /**
   * Overrides the handle press. Default: modal walks the dismissal path
   * (or cycles anchors); standard toggles collapsed ↔ expanded when
   * `peekHeight` is given and is otherwise a no-op.
   */
  onHandlePress?: () => void
  /**
   * STANDARD only: the dock's collapsed (peek) height — androidx
   * `BottomSheetScaffold`'s `sheetPeekHeight` (the anchors it builds,
   * BottomSheetScaffold.kt:269-345; `SheetDefaults.SheetPeekHeight = 56.dp`,
   * SheetDefaults.kt:553). With a positive finite value the inline dock gains
   * two anchors: collapsed at the peek height and expanded at its measured
   * content height (under the house 80% cap), with the body scrolling inside
   * the collapsed height; the handle press and a drag toggle them. Omitted (or
   * invalid) keeps the pre-R27 content-sized dock with one anchor. The modal
   * variant ignores it (its partial anchor is the hub's 50% cap).
   */
  peekHeight?: number
  /**
   * STANDARD only: the controlled anchor — `true` expanded, `false` collapsed
   * (the caller owns it while defined; presses/drags only REPORT through
   * `onExpandedChange`). Omitted with `peekHeight` set, the dock starts
   * COLLAPSED (androidx's PartiallyExpanded initial state) and toggles itself.
   * Inert without `peekHeight`.
   */
  expanded?: boolean
  /** STANDARD only: a handle press or drag asked for the other anchor. */
  onExpandedChange?: (expanded: boolean) => void
  /** The sheet's content, laid out below the drag handle. */
  children?: JSX.Element
  testID?: string
  /** Extra classes for the sheet card, merged after the component's own. */
  class?: string
  /** Style passthrough for the sheet card. */
  style?: any
}

/** The hub's measurements table: full width up to 640dp. */
const MAX_WIDTH = 640
/**
 * The partial anchor: 50% of the window — guidelines.md §Modal "the initial
 * vertical position of modal bottom sheets is capped at 50% of the screen
 * height" (androidx `SheetValue.PartiallyExpanded`).
 */
const PARTIAL_FRACTION = 0.5
/** 1pt of layout rounding tolerance between the two anchors. */
const ANCHOR_EPSILON = 1
/** The house cap the card's `maxHeight` used to carry (80% of the window). */
const MAX_HEIGHT_FRACTION = 0.8
/** House cap: the hub caps the INITIAL position only; no detent machinery. */
const MAX_HEIGHT = '80%'
/** House continuity: the legacy 16dp content inset (androidx pads nothing). */
const CONTENT_PADDING_H = 16
/** The measurements row: 22dp above and below the 32×4 handle. */
const HANDLE_PADDING_V = 22
/**
 * specs.md “Enabled › Focus indicator”: secondary, 3dp thick, 2dp outside.
 * The pinned `md.sys.state.focus-indicator` rows are null, so the handle
 * paints these unless a theme assigns the rows (`sheetFocusIndicator`).
 */
const FOCUS_RING_THICKNESS = 3
const FOCUS_RING_OFFSET = 2

/**
 * The container style shared by both sheets: the container color/shape rows,
 * the extra-large TOP-corner rounding (per-corner radii — CONVENTIONS engine
 * ruling 4) and the variant's level-1 elevation row.
 */
function containerStyle(
  md: BaseTheme,
  tokens: ComponentTokenTree<SheetBottomTokenContract>,
  elevation: ElevationRow,
): ViewStyle {
  const r = cornerRadiusFrom(md, tokens.docked.container.shape(), MAX_WIDTH)
  return {
    flexDirection: 'column',
    backgroundColor: tokens.docked.container.color(),
    borderTopLeftRadius: r,
    borderTopRightRadius: r,
    ...(elevation.boxShadow === null
      ? {}
      : { boxShadow: elevation.boxShadow }),
  }
}

/** The horizontal content insets (house continuity — androidx pads nothing). */
function contentInsets(): ViewStyle {
  return {
    paddingLeft: CONTENT_PADDING_H,
    paddingRight: CONTENT_PADDING_H,
  }
}

/**
 * The hub's focus ring on the drag handle. A theme that assigns the
 * indicator rows wins; otherwise the spec's 3dp / 2dp secondary ring is
 * drawn (the sys snapshot leaves both null). Call inside JSX.
 */
function dragHandleFocusStyle(
  tokens: Parameters<typeof sheetFocusIndicator>[0],
): ViewStyle {
  const published = sheetFocusIndicator(tokens)
  if (published.outlineWidth != null)
    return published
  return {
    outlineWidth: FOCUS_RING_THICKNESS,
    outlineColor: tokens.focus.indicator.color(),
    outlineOffset: FOCUS_RING_OFFSET,
    outlineStyle: 'solid',
  }
}

/**
 * The drag handle: the 32×4 on-surface-variant pill centered by a 22/22
 * wrapper (the measurements row) whose 32×48 frame is the press host —
 * the a11y page's interactive top strip and the 48dp hit target. Press:
 * the caller's onHandlePress, else the variant's default (modal → the
 * dismissal path; standard → nothing).
 */
function DragHandle(props: {
  label: string
  testID?: string
  onPress: () => void
  /** The host node, for the modal's open-edge focus move (dialog precedent). */
  nodeRef?: (node: ViewRef) => void
}) {
  const md = useMaterialTheme()
  const tokens = useCompTokens<SheetBottomTokenContract>('sheet.bottom', BOTTOM_SHEET_TOKENS)
  return (
    <View
      ref={node => props.nodeRef?.(node)}
      role="button"
      accessibilityLabel={props.label}
      testID={props.testID}
      hitSlop={hitSlopForTarget(
        tokens.docked.dragHandle.width(),
        tokens.docked.dragHandle.height() + HANDLE_PADDING_V * 2,
      )}
      onPress={props.onPress}
      style={{
        alignSelf: 'center',
        paddingTop: HANDLE_PADDING_V,
        paddingBottom: HANDLE_PADDING_V,
      }}
      focusable
      focusStyle={dragHandleFocusStyle(tokens)}
    >
      <View
        style={{
          width: tokens.docked.dragHandle.width(),
          height: tokens.docked.dragHandle.height(),
          borderRadius: cornerRadiusFrom(md, 'full', tokens.docked.dragHandle.height()),
          backgroundColor: tokens.docked.dragHandle.color(),
        }}
      />
    </View>
  )
}

export function BottomSheet(props: BottomSheetProps) {
  const modal = () => (props.variant ?? 'modal') === 'modal'
  return (
    <>
      <If when={!modal()}>
        <StandardSheet {...props} />
      </If>
      <If when={modal()}>
        <ModalSheet {...props} />
      </If>
    </>
  )
}

/**
 * The standard sheet: a permanently visible inline dock (hub standard
 * bottom sheet — co-exists with the main UI). Full width up to 640dp,
 * horizontally centered; the caller positions it in their layout and
 * gates it by rendering (`open` is ignored — the drawer's standard
 * ruling). No scrim, no Escape, no drag machinery (data
 * notExposed.detents); onDismiss has no path here.
 */
function StandardSheet(props: BottomSheetProps) {
  const md = useMaterialTheme()
  const tokens = useCompTokens<SheetBottomTokenContract>('sheet.bottom', BOTTOM_SHEET_TOKENS)
  /**
   * The collapsed (peek) anchor — androidx `sheetPeekHeight`
   * (BottomSheetScaffold.kt's PartiallyExpanded at `layoutHeight - peekHeightPx`).
   * Invalid values (absent, non-finite, ≤ 0) leave the dock one-anchored.
   */
  const peek = () => {
    const value = props.peekHeight
    return typeof value === 'number' && Number.isFinite(value) && value > 0
      ? value
      : undefined
  }
  const anchored = () => peek() !== undefined
  /** The internal anchor, used only while the caller does not control `expanded`. */
  const internalExpanded = signal(false)
  const isExpanded = () => anchored() && (props.expanded ?? internalExpanded())
  /** The body's measured content height (collapsed-mode measurement below). */
  const bodyNatural = signal(0)
  /** The handle's block (the 4dp pill inside its 22/22 padding). */
  const handleBlock = tokens.docked.dragHandle.height() + HANDLE_PADDING_V * 2
  /**
   * Whether a partial anchor exists at all: androidx builds it only when
   * `peekHeightPx != sheetHeight` (BottomSheetScaffold.kt:321-323), i.e. the
   * content is taller than the peek.
   */
  const twoAnchors = () =>
    anchored() && handleBlock + bodyNatural() > (peek() ?? 0) + ANCHOR_EPSILON

  /**
   * Reports the requested anchor and, when uncontrolled, takes it. The dock's
   * height is an explicit number on both anchors and updates in this same
   * turn: a layout spring held the collapsed frame for its whole settle on
   * web after the label had already flipped (Animated cannot bind height).
   */
  const askExpanded = (next: boolean) => {
    if (!anchored() || next === isExpanded())
      return
    if (props.expanded === undefined)
      internalExpanded.set(next)
    props.onExpandedChange?.(next)
  }
  const handlePress = () => {
    // No default dismissal exists for an inline dock (nothing to dismiss) —
    // only an explicit override speaks there (the drawer's ruling). With a
    // peek anchor the default toggles the two heights (guidelines §Expansion
    // "Selecting the drag handle should toggle through preset heights").
    if (props.onHandlePress) {
      props.onHandlePress()
      return
    }
    if (!twoAnchors())
      return
    askExpanded(!isExpanded())
  }

  /**
   * The dock's own drag: the SAME pinned 56dp/125dp·s⁻¹ rule as the modal
   * (./geometry.ts). The inline dock has no Hidden anchor — its dismissal is
   * the caller's render gate (androidx's `skipHiddenState`) — so a downward
   * drag from the collapsed anchor settles instead of dismissing.
   *
   * Height cannot bind an animated value, so the live drag is a plain
   * offset (`lift`, points added to the resting height) written from the
   * touch. Pointer motion is set, not eased. The release still settles
   * through `pan` / `bottomSheetDragTarget`.
   */
  const dragY = createAnimatedValue(0)
  /** Extra height during a drag (positive grows the sheet). Cleared on release. */
  const lift = signal(0)
  let touchStartY = 0
  const collapsedHeight = () => peek() ?? 0
  /** Handle block plus the measured body — the expanded anchor's height. */
  const expandedHeight = () => Math.max(collapsedHeight(), handleBlock + bodyNatural())
  const restingHeight = () => (isExpanded()
    ? expandedHeight()
    : collapsedHeight())
  const shownHeight = () => {
    const min = collapsedHeight()
    const max = expandedHeight()
    return Math.min(max, Math.max(min, restingHeight() + lift()))
  }
  const trackTouch = (pageY: number, moving: boolean) => {
    if (!twoAnchors() || !Number.isFinite(pageY))
      return
    if (!moving) {
      touchStartY = pageY
      return
    }
    // Upward (pageY decreasing) grows the sheet.
    lift.set(touchStartY - pageY)
  }

  /** The dock's anchor OFFSETS (down from fully open; no Hidden anchor). */
  const dragAnchors = () => {
    const open = 0
    const peekValue = peek() ?? 0
    return {
      expanded: open,
      // Collapsed sits `content − peek` below fully open.
      partial: Math.max(open, handleBlock + bodyNatural() - peekValue),
    }
  }
  const currentOffset = () => (isExpanded()
    ? dragAnchors().expanded
    : (dragAnchors().partial ?? 0))
  const panEnd = (e: import('nsh').PanEvent) => {
    const y = e.value?.y
    dragY.set(0)
    lift.set(0)
    if (e.cancelled || !twoAnchors())
      return
    const target = bottomSheetDragTarget({
      anchors: dragAnchors(),
      current: isExpanded()
        ? 'expanded'
        : 'partial',
      // `y` is the drag measured from the dock's rest (reset per drag).
      offset: currentOffset() + (y ?? 0),
      velocityY: e.velocity.y,
    })
    if (target === 'expanded')
      askExpanded(true)
    else if (target === 'partial')
      askExpanded(false)
    // `dismiss` cannot happen: the dock has no Hidden anchor (its dismissal is
    // the caller's render gate, androidx's `skipHiddenState`).
  }

  return (
    <View
      testID={props.testID}
      class={props.class}
      // A vertical drag toggles on release; it must not also fire the handle
      // press (nsh cancels the press once the pointer moves).
      pan={{ y: dragY }}
      onPanStart={() => dragY.set(0)}
      onPanEnd={panEnd}
      onTouchStart={e => trackTouch(e.pageY, false)}
      onTouchMove={e => trackTouch(e.pageY, true)}
      onTouchEnd={() => lift.set(0)}
      onTouchCancel={() => lift.set(0)}
      style={[
        {
          width: '100%',
          maxWidth: MAX_WIDTH,
          alignSelf: 'center',
          ...containerStyle(md, tokens, tokens.docked.standard.container.elevation()),
          ...contentInsets(),
          ...(anchored()
            ? {
                // Both anchors are an explicit height (collapsed = peek,
                // expanded = handle + measured body) so the frame changes in
                // the same turn as the anchor label. A drag adds `lift`.
                height: shownHeight(),
                maxHeight: MAX_HEIGHT,
                overflow: 'hidden',
              }
            : {}),
        },
        props.style,
      ]}
    >
      {props.dragHandle !== false
        ? (
            <DragHandle
              label={props.accessibilityLabel ?? 'Drag handle'}
              testID={props.testID
                ? `${props.testID}-handle`
                : undefined}
              onPress={handlePress}
            />
          )
        : null}
      {anchored()
        ? (
            // The anchored dock's anatomy is the modal's: the handle pinned
            // above a body Scroll, so content scrolls inside the collapsed
            // height (guidelines §Behavior "Bottom sheets should be scrollable
            // when their content exceeds the initial viewable height").
            <Scroll
              testID={props.testID
                ? `${props.testID}-body`
                : undefined}
              style={{ flexGrow: 1, flexShrink: 1 }}
            >
              <View
                onLayout={({ bounds }) => bodyNatural.set(bounds.size.height)}
                style={{ flexDirection: 'column' }}
              >
                {props.children}
              </View>
            </Scroll>
          )
        : props.children}
    </View>
  )
}

/**
 * The modal surface: `nsh/base`'s `<Sheet>` (its `detents`, native drag, modal
 * dialog layer and motion) wearing the family's look.
 *
 * What the base layer owns now, and this file no longer does: the modal
 * presentation and its focus containment (screen readers keep to the sheet and
 * the focus returns where it was), Escape, the Android back button, the
 * backdrop press, the downward swipe with its scroll handover (markdown.md: a
 * scroll at its top hands the drag to the panel), the detent drag physics
 * (follow the finger, spring to the nearest, flick on), the reduced-motion
 * behaviour and the software keyboard lifting the panel to its largest detent.
 *
 * What the family keeps: the M3 look (container color/shape/elevation, the
 * 32×4 handle, the scrim color), the 50%-of-the-window partial anchor and the
 * house 80% cap, androidx's `settleToDismiss` collapse (an EXPANDED two-anchor
 * sheet takes a dismissal request as "collapse to partial"), and the handle's
 * contract (a labeled button that cycles the anchors, or takes the close arm).
 *
 * Recorded gaps (nsh 0.6.0):
 * - `Sheet` has no `testID` for its panel or its backdrop, so a headless test
 *   cannot address the scrim or drive the native drag; the family's own
 *   elements (the content wrapper, the handle, the body) carry the test IDs,
 *   and the drag/swipe paths are the platform's suite's to cover.
 * - The backdrop is unnamed and not exposed to assistive technologies, so the
 *   `dragHandle={false}` sheet — which used to name the scrim "Dismiss sheet"
 *   for platforms without a back button — has no AT dismissal control any
 *   more. Escape, Android back and the platform's own swipe remain.
 * - The sheet's dialog is unnamed (the family has no title prop; its
 *   `accessibilityLabel` names the drag handle, per accessibility.md
 *   "Label only the drag handle").
 */

type SheetAnchor = 'partial' | 'expanded'

function ModalSheet(props: BottomSheetProps) {
  const md = useMaterialTheme()
  const tokens = useCompTokens<SheetBottomTokenContract>('sheet.bottom', BOTTOM_SHEET_TOKENS)
  /** The anchor it rests at (a reopened sheet starts at the partial one). */
  const anchor = signal<SheetAnchor>('partial')
  /** The body's natural content height, measured inside the body Scroll. */
  const bodyHeight = signal(0)
  /** The handle's node is mounted (the open edge moves the focus to it). */
  const handleReady = signal(false)
  const hasHandle = () => props.dragHandle !== false
  /** The handle block: the 4dp pill inside its 22/22 padding (48dp target). */
  const handleBlock = () => (hasHandle()
    ? tokens.docked.dragHandle.height() + HANDLE_PADDING_V * 2
    : 0)
  /** The partial anchor's visible height: 50% of the window (the hub's cap). */
  const partialCap = () => Math.round(windowSize().height * PARTIAL_FRACTION)
  /** The house cap: the card never grows past 80% of the window. */
  const maxHeight = () => Math.round(windowSize().height * MAX_HEIGHT_FRACTION)
  /** The card's height at the expanded anchor: its content under the cap. */
  const contentHeight = () => handleBlock() + bodyHeight()
  const expandedHeight = () => Math.round(Math.min(contentHeight(), maxHeight()))
  /** Whether the body's first layout landed. */
  const measured = () => bodyHeight() > 0
  /** Whether the content exceeds the partial anchor (androidx `hasPartiallyExpandedState`). */
  const twoAnchors = () => contentHeight() > partialCap() + ANCHOR_EPSILON

  /**
   * The detent set the platform drags between. Before the body has measured
   * itself the largest detent is the house cap (the sheet is still off-screen
   * on its way in, so the guess is never seen), and the set never goes empty:
   * `nsh/base` re-makes the panel's content when the sheet gains or loses its
   * detents, not when their heights change.
   *
   * A one-anchor card (content inside the partial cap) keeps TWO entries of
   * its own height: base drags only between two or more detents, and androidx's
   * single-anchor modal still takes a downward fling as a dismissal.
   */
  const detents = (): SheetDetent[] => {
    if (!measured()) {
      const cap: SheetDetent = {
        height: maxHeight(),
      }
      return ['medium', cap]
    }
    if (twoAnchors()) {
      const expanded: SheetDetent = {
        height: expandedHeight(),
      }
      return ['medium', expanded]
    }
    const single: SheetDetent = {
      height: expandedHeight(),
    }
    return [single, single]
  }
  /** The controlled detent, mirroring `anchor`. */
  const detent = (): SheetDetent => {
    if (!measured())
      return 'medium'
    if (twoAnchors() && anchor() === 'partial')
      return 'medium'
    return {
      height: expandedHeight(),
    }
  }

  // The caller's `onDismiss` is the gate: a refused attempt leaves the sheet
  // up (androidx's `shouldDismissOnBackPress` default only ASKS,
  // ModalBottomSheet.kt:193-195).
  const dismiss = () => {
    Keyboard.dismiss()
    props.onDismiss?.()
  }

  /**
   * A dismissal REQUEST — androidx's `settleToDismiss` (ModalBottomSheet.kt:
   * 125-133): an EXPANDED two-anchor sheet collapses to the partial anchor
   * instead of dismissing; everything else takes the dismissal path. The
   * platform's own attempts (the backdrop press, Escape, the Android back
   * button) arrive here through `onCancel`; a swipe deep enough to close is a
   * `onOpenChange(open: false)` nobody asked for, and — while the caller keeps
   * `open` true — the platform answers by bringing the card back.
   */
  const requestDismiss = () => {
    if (anchor() === 'expanded' && twoAnchors()) {
      anchor.set('partial')
      return
    }
    dismiss()
  }

  /**
   * A drag or the grabber moved the card: mirror the platform's detent into
   * the anchor. A one-anchor card only ever reports its own height.
   */
  const followDetent = (next: SheetDetent) => {
    if (next === 'medium')
      anchor.set('partial')
    else if (twoAnchors())
      anchor.set('expanded')
  }

  /**
   * Escape is the ONE native attempt a focused form field can swallow: the
   * platform's input editing consumes the keydown before the modal's cancel,
   * so the family keeps a focus-independent binding (the dialog family's
   * audited rule; when:"always"). Back, the backdrop and the swipe arrive
   * through the platform's events.
   */
  effect(() => {
    if (!props.open)
      return
    const unbind = keymap.bind('escape', requestDismiss, { when: 'always' })
    cleanup(unbind)
  })

  let handleNode: ViewRef | undefined
  /** Move the keyboard and the screen reader to the handle (dialog precedent). */
  const focusHandle = () => {
    if (handleNode === undefined)
      return
    handleNode.focus()
    setAccessibilityFocus(handleNode)
  }

  // A fresh open starts at the partial anchor (a reopened sheet does not
  // resume at the height the last one was left at) and moves the focus to the
  // handle: accessibility.md §Initial focus "The optional drag handle can be
  // focused in the tab order and interacted with using non-touch inputs".
  let wasOpen = false
  let focused = false
  effect(() => {
    if (!props.open) {
      wasOpen = false
      focused = false
      return
    }
    if (!wasOpen) {
      wasOpen = true
      anchor.set('partial')
    }
    if (focused || !handleReady())
      return
    focused = true
    focusHandle()
  })

  /**
   * The handle press (accessibility.md §Dragging "Drag handles should cycle
   * the bottom sheet through available heights when selected"; guidelines
   * §Expansion "Selecting the drag handle should toggle through preset heights
   * or close the sheet").
   */
  const handlePress = () => {
    if (props.onHandlePress) {
      props.onHandlePress()
      return
    }
    if (!twoAnchors()) {
      requestDismiss()
      return
    }
    anchor.update(current => (current === 'partial'
      ? 'expanded'
      : 'partial'))
  }

  return (
    <Sheet
      open={props.open}
      // Every close the platform would take is refused here and reported
      // instead: the family routes the attempt through `requestDismiss`, so an
      // expanded sheet collapses before it would close.
      closeOnEscape={false}
      closeOnBackdropPress={false}
      closeOnSwipe
      detents={detents()}
      detent={detent()}
      onDetentChange={event => followDetent(event.detent)}
      onCancel={requestDismiss}
      onOpenChange={(event) => {
        if (!event.open)
          requestDismiss()
      }}
      popupClass={props.class}
      // The hub set has no scrim rows — androidx ScrimDefaults applies
      // md.sys.color.scrim @ 0.32. The platform fades this backdrop itself.
      backdropStyle={{
        backgroundColor: withAlpha(tokens.scrim.color(), tokens.scrim.opacity()),
      }}
      popupStyle={[
        {
          // Full width up to 640dp, centered (equal auto margins on an
          // out-of-flow box; alignSelf does not reach it).
          maxWidth: MAX_WIDTH,
          marginLeft: 'auto',
          marginRight: 'auto',
          ...containerStyle(md, tokens, tokens.docked.modal.container.elevation()),
          ...contentInsets(),
        },
        props.style,
      ]}
    >
      {hasHandle()
        ? (
            <DragHandle
              label={props.accessibilityLabel ?? 'Drag handle'}
              testID={props.testID
                ? `${props.testID}-handle`
                : undefined}
              nodeRef={(node) => {
                handleNode = node
                handleReady.set(true)
              }}
              onPress={handlePress}
            />
          )
        : null}
      {/* The body scrolls inside the anchored height (guidelines §Behavior
          "Bottom sheets should be scrollable when their content exceeds the
          initial viewable height"): the handle above it stays pinned and
          reachable. The wrapper inside the Scroll is where the natural content
          height comes from — the Scroll's own height is the detent's. */}
      <Scroll
        testID={props.testID
          ? `${props.testID}-body`
          : undefined}
        style={{ flexGrow: 1, flexShrink: 1 }}
      >
        <View
          testID={props.testID}
          onLayout={({ bounds }) => bodyHeight.set(bounds.size.height)}
          style={{ flexDirection: 'column' }}
        >
          {props.children}
        </View>
      </Scroll>
    </Sheet>
  )
}
