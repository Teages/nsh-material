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
 * UNIMPLEMENTED(role, platform limitation): nsh's AccessibilityRole has no
 * `dialog`/`alertdialog`, and this family's hub pages name no container role at
 * all — they say "Label only the drag handle. The accessibility role for the
 * drag handle is 'button.'" (accessibility.md §Labeling), which the handle
 * carries. A modal surface therefore has no role to declare; the platform limit
 * is recorded here rather than faked with an unrelated role.
 * Modal layer: the surface rides nsh's native modal through
 * `foundation/modal-surface` (web `aria-modal` + `inert` siblings, Android
 * dialog windows, desktop focus scopes, iOS presented controllers), so the app
 * behind is out of reach — guidelines.md §Modal bottom sheet "Like dialogs,
 * modal bottom sheets appear in front of app content, disabling all other app
 * functionality when they appear". The family keeps its scrim/card visuals,
 * its press-outside handling and its motion.
 *
 * REJECTED(nsh/base Sheet, 0.6.0): the modal surface does NOT ride base's
 * `Sheet` (tried and reverted). Its `detents`, drag, keyboard lift and dialog
 * layer are right, but its motion is fixed inside the crate and takes no spec:
 * the entrance is `timing(SHEET_IN_MS = 280ms, easeOut)` and the exit
 * `timing(200ms, easeIn)` on the panel's translation and the backdrop's fade
 * (`crates/nsh-base/src/popup.rs:472-473`, `:675-676`, `:609-611`), and a
 * detent move is a fixed `Spring::new(320).damping_ratio(0.9)`
 * (`crates/nsh-base/src/sheet.rs:140-142`). This family's motion is the MD3E
 * spring TOKENS (`md.sys.motion.spring.expressive.defaultSpatial` = 380/0.8 here,
 * overridable per theme) with the androidx entrance stretch, so adopting the
 * base surface replaced an expressive spring with a fixed ease-out curve and
 * ignored the theme. Revisit when `Sheet` takes a motion spec (a spring per
 * part, or the app's own `AnimatedValue`s).
 *
 * Anchors (the pinned offset / content-fill model, BottomSheet.kt:299-308):
 * the card keeps its NATURAL content height in every state (under the house
 * 80% cap) and an anchor is a DOWNWARD TRANSLATE — `expanded` = 0, `partial` =
 * `sheetHeight − 50% of the screen` (the hub's cap, guidelines.md §Modal "the
 * initial vertical position of modal bottom sheets is capped at 50% of the
 * screen height"), `hidden` = the sheet height (fully off-screen). So the
 * partial sheet's bottom edge sits BELOW the screen edge and the visible part
 * is its top; an upward drag slides the sheet up from below instead of lifting
 * its bottom off the screen. The drag handle cycles partial ↔ expanded on the
 * offset's own spatial spring, and a sheet whose content fits inside the
 * partial anchor has one height, so its handle takes the hub's "… or close the
 * sheet" arm (guidelines.md §Expansion "Selecting the drag handle should
 * toggle through preset heights or close the sheet"). The body scrolls inside
 * the current height (§Behavior "Bottom sheets should be scrollable when their
 * content exceeds the initial viewable height").
 *
 * Drag settle: a released drag lands on androidx's `AnchoredDraggable
 * .computeTarget` over the sheet's REAL anchor offsets — velocity 0 takes the
 * NEAREST anchor, a velocity past the pinned 125dp·s⁻¹ takes the nearest anchor
 * in its direction, and a slower one compares the distance from the anchor the
 * gesture comes FROM against the CONSTANT 56dp positional threshold
 * (SheetDefaults.kt:74-90, :577-579; the framework default `distance / 2` is
 * NOT used — `rememberSheetState` passes the constants). The pure
 * `bottomSheetDragTarget` (./geometry.ts) is the one place that rule lives; the
 * modal's pan and the standard dock's pan both call it.
 *
 * Drag vs. animation: the pan writes a drag offset relative to the anchor's
 * rest, and a pan START freezes the rest spring where it is (androidx's
 * `startDragImmediately`), so a grab mid-entrance or mid-anchor-switch takes
 * the sheet from its current position instead of fighting the spring.
 *
 * Dismiss REQUESTS follow androidx's `settleToDismiss` (ModalBottomSheet.kt:
 * 125-133): an EXPANDED two-anchor sheet collapses to its partial anchor
 * instead of dismissing (the scrim press, Escape, Android back and the native
 * attempt all route through `requestDismiss`); only a partial (or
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
import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { BaseTheme, ElevationRow } from '../../foundation/token/material-theme'
import type { SheetBottomTokenContract } from './tokens'
import {
  cleanup,
  createAnimatedValue,
  effect,
  Keyboard,
  keymap,
  reduceMotion,
  Scroll,
  setAccessibilityFocus,
  signal,
  untracked,
  View,
  windowSize,
} from 'nsh'
import { ModalSurface } from '../../foundation/modal-surface'
import {
  createSpringFade,
  exitOverlayFrom,
  springPresetFrom,
  springTo,
  timingTo,
} from '../../foundation/motion'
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

/**
 * The minimum park, in points below the bottom edge: where the card mounts
 * before it has measured itself (its own height takes over on the first
 * layout — androidx springs from the Hidden anchor, the sheet's full
 * height), and the exit's floor for a sheet shorter than this.
 */
const MIN_PARK = 400

/**
 * The partial anchor: 50% of the window — guidelines.md §Modal "the initial
 * vertical position of modal bottom sheets is capped at 50% of the screen
 * height" (androidx `SheetValue.PartiallyExpanded`, whose anchor is the half
 * height).
 */
const PARTIAL_FRACTION = 0.5
/** 1pt of layout rounding tolerance between the two anchors. */
const ANCHOR_EPSILON = 1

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
 * drawn (the sys snapshot leaves both null). Spread it into
 * `focusVisibleStyle` only. Call inside JSX.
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
 * A Tab stop with no box of its own. Tab off either end of the modal lands
 * here and returns to the drag handle, so focus stays in the sheet
 * (guidelines §Modal: the sheet disables the app behind it). Not hidden
 * from assistive technologies: that also removes the stop from the Tab order.
 */
function FocusTrapSentinel(props: { onFocus: () => void }) {
  return (
    <View
      focusable
      onFocus={props.onFocus}
      style={{
        position: 'absolute',
        width: 1,
        height: 1,
        opacity: 0,
        pointerEvents: 'none',
      }}
    />
  )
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
      // The ring is the KEYBOARD cue (`focus-visible:`).
      focusVisibleStyle={dragHandleFocusStyle(tokens)}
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
  // The modal surface mounts when opened and STAYS mounted until its
  // exit animation finishes (SheetSurface reports back via `onExited`).
  const mounted = signal(false)
  /**
   * The anchor state lives HERE so every dismissal REQUEST can read it (the
   * scrim is the surface's, the native attempts are this component's) while the
   * surface keeps re-seeding it per open (a reopened sheet starts at partial
   * again — `SheetSurface` resets both on mount).
   */
  const anchor = signal<'partial' | 'expanded'>('partial')
  /** The natural content height, measured by the surface (`hasPartiallyExpandedState`). */
  const naturalHeight = signal(0)
  /** The partial anchor's height: 50% of the window (guidelines §Modal cap). */
  const partialCap = () => Math.round(windowSize().height * PARTIAL_FRACTION)
  /** Whether the content exceeds the partial anchor. */
  const twoAnchors = () => naturalHeight() > partialCap() + ANCHOR_EPSILON

  // One dismissal path for every attempt: the native layer's Escape, Android
  // back and iOS sheet swipe (routed here by `ModalSurface`'s
  // `onDismissAttempt`), and the family's own scrim press / drag / handle. The
  // caller's `onDismiss` is the gate: without it the attempt is refused and the
  // sheet stays up (androidx's `shouldDismissOnBackPress` default still only
  // ASKS — ModalBottomSheet.kt:193-195).
  const dismiss = () => {
    Keyboard.dismiss()
    props.onDismiss?.()
  }

  /**
   * A dismissal REQUEST — androidx's `settleToDismiss` (ModalBottomSheet.kt:
   * 125-133): "if sheetState.currentValue == Expanded &&
   * sheetState.hasPartiallyExpandedState … sheetState.partialExpand()", else
   * hide. So a request on an EXPANDED two-anchor sheet only collapses it to the
   * partial anchor (no `onDismiss`); everything else dismisses. The collapse is
   * just the anchor write — `SheetSurface`'s rest effect springs the offset onto
   * the new anchor's base (the card keeps its height, so there is no layout to
   * animate here).
   */
  const requestDismiss = () => {
    if (anchor() === 'expanded' && twoAnchors()) {
      anchor.set('partial')
      return
    }
    dismiss()
  }

  // Escape is the ONE native attempt a focused form field can swallow: the
  // platform's input editing consumes the keydown before the modal's cancel, so
  // the family keeps a focus-independent binding (the dialog family's audited
  // rule; when:"always"). Back and the swipe arrive through `ModalSurface`.
  effect(() => {
    if (!modal() || !props.open)
      return
    const unbind = keymap.bind('escape', requestDismiss, { when: 'always' })
    cleanup(unbind)
  })

  // The sheet enters from below on a FRESH open: parked off-screen, then
  // sprung up once the card has measured itself (SheetSurface's first
  // layout — the park is the card's own height, androidx's Hidden anchor,
  // so a sheet taller than the minimum guess still starts fully hidden).
  // A re-open DURING the exit does not re-park: it reverses from where the
  // interrupted slide sits, not with a jump to off-screen.
  effect(() => {
    if (!modal() || !props.open)
      return
    if (!untracked(() => mounted())) {
      // A fresh open starts at the partial anchor with nothing measured yet;
      // the SURFACE owns its animated offset (it mounts parked at MIN_PARK and
      // re-parks at the true hidden offset on its first layout), so no effect
      // outside it can pull the card off its anchor's rest.
      anchor.set('partial')
      naturalHeight.set(0)
      mounted.set(true)
    }
    // A re-open mid-exit: `SheetSurface`'s open effect retargets its own
    // offset from where the interrupted exit sits.
  })

  return (
    <>
      <If when={!modal()}>
        <StandardSheet {...props} />
      </If>
      <If when={modal()}>
        <If when={mounted()}>
          {/* The native modal layer holds the surface for the whole exit (its
              `open` follows `mounted`, not `props.open`), so a close always
              animates out inside it; the sheet supplies the scrim and the card
              and keeps its own outside-press handling. */}
          <ModalSurface
            open={mounted()}
            onDismissAttempt={requestDismiss}
            placement="bottom"
          >
            <SheetSurface
              {...props}
              anchor={anchor}
              naturalHeight={naturalHeight}
              onRequestDismiss={requestDismiss}
              onExited={() => mounted.set(false)}
            />
          </ModalSurface>
        </If>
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
 * The modal sheet surface's props: the sheet's own plus the animated y
 * (owned by BottomSheet, whose open-effect drives the entrance spring)
 * and the unmount report. `{...props}` keeps the sheet's props reactive
 * getters.
 */
type SheetSurfaceProps = BottomSheetProps & {
  /** The owner's anchor state (reset per open by this surface). */
  anchor: import('nsh').Signal<'partial' | 'expanded'>
  /** The owner's measured natural content height. */
  naturalHeight: import('nsh').Signal<number>
  /** A dismissal REQUEST (expand → partial first; androidx settleToDismiss). */
  onRequestDismiss: () => void
  onExited: () => void
}

/**
 * The modal surface: scrim + docked sheet. Mounted fresh per open
 * (BottomSheet's `<If>` re-creates it); the scrim's spring starts from 0
 * and the open-effect below fades it in, so every opening animates. The
 * sheet itself enters by the spring on the passed-in `y`, started from the
 * card's first layout (its measured height is the park).
 */
function SheetSurface(props: SheetSurfaceProps) {
  const tokens = useCompTokens<SheetBottomTokenContract>('sheet.bottom', BOTTOM_SHEET_TOKENS)
  const md = useMaterialTheme()
  // The scrim: one opacity spring on the default-effects token (see
  // createSpringFade; NOT the enter/exit screen pairings, which snap an
  // opacity). Mounted fresh per open; fadeIn() runs from the open-effect
  // below, so mounting never plays a fade by itself.
  const scrim = createSpringFade('defaultEffects', md)

  /**
   * The surface's animated offset (distance translated down from the fully
   * open rest; see the anchor model below). Owned HERE, not by the owner: the
   * surface mounts per open, so the mount IS the fresh-open edge — and no
   * outside effect can overwrite the rest offset.
   */
  const y = createAnimatedValue(MIN_PARK)

  // Exit bookkeeping (dialog.tsx's): `seq` invalidates stale exits — only
  // the LATEST exit may report the unmount. A re-open mid-exit: the
  // open-effect re-springs `y` to rest (interrupting the exit timing), and
  // the scrim's fadeIn() re-targets its own spring — no replay machinery
  // needed.
  const seq = { n: 0 }

  // The sheet's laid-out height: the drag-to-dismiss distance threshold's
  // denominator (header §Drag-to-dismiss), the entrance/exit park and the
  // entrance stretch's mapping. Written by the card's onLayout; zero until
  // the first layout, in which case the distance criterion stays silent
  // (velocity alone can dismiss) and the stretch is off.
  const sheetHeight = signal(0)
  /** Whether the sheet renders its drag handle (the a11y scrim ruling's switch). */
  const hasHandle = () => props.dragHandle !== false

  // ── The anchors (hub §Modal / §Expansion; androidx PartiallyExpanded /
  // Expanded): `partial` is the 50% cap the sheet opens at, `expanded` is its
  // natural content height under the house 80% cap. A sheet whose content fits
  // inside the partial anchor has ONE height — its handle closes (the hub's
  // "… or close the sheet" arm). The STATE lives with the owner (`props.anchor`
  // / `props.naturalHeight`) so the owner's `requestDismiss` can read it; this
  // surface re-seeds it per open (it mounts fresh per open, and a reopened
  // sheet must start at partial again).
  const anchor = props.anchor
  const naturalHeight = props.naturalHeight
  // (The per-open seed — anchor 'partial', naturalHeight 0 — lives in the
  // owner's open effect: this surface mounts DURING the open, and an effect
  // here ran after the first layout and clobbered the measurement it had just
  // taken.)
  /** The partial anchor's VISIBLE height: 50% of the window (the hub's modal cap). */
  const partialCap = () => Math.round(windowSize().height * PARTIAL_FRACTION)
  /** Whether the content exceeds the partial anchor (androidx `hasPartiallyExpandedState`). */
  const twoAnchors = () => naturalHeight() > partialCap() + ANCHOR_EPSILON
  /**
   * The OFFSET model (pinned: BottomSheet.kt:299-308 — "the sheet is a
   * full-height Surface translated by an anchor offset": Expanded
   * `max(0, fullHeight − sheetHeight)`, PartiallyExpanded
   * `fullHeight − visibleHeight`, Hidden `fullHeight`). This family's card is
   * BOTTOM-anchored, so all offsets are measured from the fully-open rest:
   * `expanded = 0`, `partial = naturalHeight − partialCap` (the same distance
   * androidx's anchors carry), `hidden = naturalHeight`. The card keeps its
   * NATURAL height in every state — partial is a downward translate, not a
   * shorter card — so an upward drag slides the sheet up from below and its
   * bottom edge never leaves the screen edge.
   */
  const expandedOffset = () => 0
  const partialOffset = () => (twoAnchors()
    ? Math.max(0, naturalHeight() - partialCap())
    : 0)
  const hiddenOffset = () => Math.max(0, naturalHeight())
  /** One anchor's rest offset (a fresh computation — safe inside a handler). */
  const baseFor = (target: 'partial' | 'expanded') => (target === 'partial'
    ? partialOffset()
    : expandedOffset())
  /** The current anchor's base offset (the "rest" translate). */
  const baseOffset = () => baseFor(anchor())
  /** The anchor offsets the settle rule reads (the REAL positions). */
  const dragAnchors = () => ({
    expanded: expandedOffset(),
    ...(twoAnchors()
      ? {
          partial: partialOffset(),
        }
      : {}),
    hidden: hiddenOffset(),
  })
  /**
   * The LIVE drag offset (relative to the anchor's rest), reset on every pan
   * start so each drag begins at 0. `y` stays the anchor's REST offset —
   * the entrance/exit springs and the anchor switches own it, the pan never
   * writes it.
   */
  const dragY = createAnimatedValue(0)
  /**
   * The rest offset's last/known value: `AnimatedValue` has no synchronous
   * getter, so every write to `y` mirrors its target here and a pan start
   * refreshes it from `y.stop()` (which resolves with the value where the
   * spring froze). The release math needs it to measure from the REAL offset
   * when a gesture takes over a running spring.
   */
  const restMirror = signal(0)
  /** A pointer owns the drag: later layouts must not re-spring the rest. */
  const dragging = signal(false)
  /**
   * The visual translate = the anchor's rest offset + the live drag, clamped
   * into `[expanded, hidden]` by an identity map: an upward drag cannot lift
   * the card above its open rest (no gap under the card) and a downward one
   * cannot slide past fully hidden. nsh's `interpolate` clamps outside its
   * input range; the node algebra runs natively per frame (the entrance
   * stretch below uses the same channel).
   */
  const appliedOffset = () => {
    // A LOWER clamp at 0 and an effectively unbounded upper side: the node's
    // ranges are static (a dynamic `hidden` range would be built from a stale
    // measurement on the first render and stick). The lower bound is the one
    // that matters — the sheet's bottom edge stays on the screen edge — while
    // a downward drag needs no upper clamp: past the hidden anchor the card is
    // fully off-screen and the release takes the dismissal path.
    return y.add(dragY).interpolate({
      inputRange: [0, 1e6],
      outputRange: [0, 1e6],
    })
  }

  /** The dismissal REQUEST (expand → partial first, androidx settleToDismiss). */
  const requestDismiss = () => props.onRequestDismiss()

  // accessibility.md §Initial focus: "The optional drag handle can be focused
  // in the tab order and interacted with using non-touch inputs, such as
  // keyboard or switch controls." The surface mounts fresh per open, and it
  // is the modal's whole content, so moving the screen reader there on the
  // open edge is what makes the handle the first stop a keyboard/switch user
  // meets (the dialog and navigation-drawer precedent). A `dragHandle={false}`
  // sheet has no handle and nothing is moved.
  let handleNode: ViewRef | undefined
  let focusedHandle = false
  let movingFocus = false
  /** Tab off either end of the sheet returns here (accessibility.md: Tab lands on the drag handle). */
  const focusHandle = () => {
    if (movingFocus || handleNode === undefined)
      return
    movingFocus = true
    handleNode.focus()
    setAccessibilityFocus(handleNode)
    movingFocus = false
  }
  effect(() => {
    if (focusedHandle || handleNode === undefined)
      return
    focusedHandle = true
    focusHandle()
  })

  // Set by the first layout: that report parks `y` at the card's own height
  // and springs the entrance (androidx's Hidden anchor, so a sheet taller
  // than MIN_PARK still begins fully off-screen). Once per mount — the
  // surface itself is re-created per open, and a re-open mid-exit keeps this
  // instance (BottomSheet reverses its `y` instead).
  const entered = signal(false)

  /**
   * Moves the REST offset to `target` on the spatial spring (reduced motion
   * lands at once) and mirrors the target for the release math. Every write to
   * `y` goes through here (or the entrance, which parks first).
   */
  const setRest = (target: number, velocityY?: number) => {
    restMirror.set(target)
    void springTo(y, target, {
      ...springPresetFrom(md, 'defaultSpatial'),
      ...(velocityY === undefined
        ? {}
        : { velocity: velocityY }),
    })
  }
  /**
   * Springs the LIVE drag offset back onto the anchor's rest (0). The offset
   * model's motion is this one spatial spring — a height LayoutAnimation would
   * have nothing to animate now that the card keeps its natural height — and
   * reduced motion lands at once (foundation/motion's policy).
   */
  const settleOffset = (velocityY?: number) => springTo(dragY, 0, {
    ...springPresetFrom(md, 'defaultSpatial'),
    ...(velocityY === undefined
      ? {}
      : { velocity: velocityY }),
  })
  /**
   * Switches the resting anchor after a DRAG: the rest SNAPS onto the new
   * anchor's base and the live drag absorbs the whole distance to the released
   * visual offset (`visual − newBase`), then springs to 0 — so the anchor
   * change's motion is the drag's spring and the paint is continuous.
   *
   * The snap is required: a pan start freezes the rest with `y.stop()`, so at a
   * mid-spring takeover the rest rests at `f` (≠ any anchor's base). Springing
   * the rest to `newBase` here would paint `y(f) + dragY` = `2f + released −
   * newBase` at the release instant instead of the released `f + released` — a
   * `f − newBase` jump. (A release from a rested sheet has `f === newBase` and
   * is identical either way; the takeover path is what makes it visible.)
   */
  const setAnchor = (next: 'partial' | 'expanded', released: number, velocityY?: number) => {
    // The REAL offset the finger let go at (`restMirror` is the rest's value,
    // refreshed by the pan start's `stop()` when it interrupted a spring).
    const visual = restMirror() + released
    const newBase = baseFor(next)
    if (next !== anchor())
      anchor.set(next)
    // Snap the rest onto the new base and let the drag carry the continuity.
    y.set(newBase)
    restMirror.set(newBase)
    dragY.set(visual - newBase)
    void settleOffset(velocityY)
  }

  // The handle press (accessibility.md §Dragging "Drag handles should cycle the
  // bottom sheet through available heights when selected"; guidelines §Expansion
  // "Selecting the drag handle should toggle through preset heights or close the
  // sheet"): with two anchors it toggles partial ↔ expanded on the offset spring
  // (reduced motion lands at once); with one it takes the close arm.
  const handlePress = () => {
    if (props.onHandlePress) {
      props.onHandlePress()
      return
    }
    if (!twoAnchors()) {
      requestDismiss()
      return
    }
    const next = anchor() === 'partial'
      ? 'expanded'
      : 'partial'
    anchor.set(next)
    setRest(baseFor(next))
  }

  // Release of a drag: the PINNED settle rule (./geometry.ts — androidx
  // `computeTarget` over the sheet's REAL anchor offsets with SheetDefaults'
  // 56dp positional / 125dp·s⁻¹ velocity thresholds). `dismiss` takes the
  // dismissal-request path; an anchor switch folds the base delta into `y` and
  // springs it to 0; everything else springs back with the release velocity.
  /**
   * A pan START takes the sheet over from whatever the rest spring was doing
   * (androidx `startDragImmediately`): the drag starts at 0 and `y.stop()`
   * freezes the rest where it is, its value mirrored for the release math. Once
   * frozen, the painted offset is `rest + drag` with no moving part under the
   * finger.
   */
  const panStart = () => {
    dragging.set(true)
    dragY.set(0)
    void y.stop().then(({ value }) => restMirror.set(value))
  }
  const panEnd = (e: import('nsh').PanEvent) => {
    dragging.set(false)
    const released = e.value?.y ?? 0
    if (e.cancelled) {
      void settleOffset(e.velocity.y)
      return
    }
    const target = bottomSheetDragTarget({
      anchors: dragAnchors(),
      current: anchor(),
      // The release offset is the REST's real value plus the drag (the rest may
      // have been frozen mid-spring by this gesture).
      offset: restMirror() + released,
      velocityY: e.velocity.y,
    })
    if (target === 'dismiss') {
      dragY.set(0)
      requestDismiss()
      return
    }
    if (target !== 'settle')
      setAnchor(target, released, e.velocity.y)
    else
      setAnchor(anchor(), released, e.velocity.y) // settle onto the current anchor
  }

  /**
   * The REST offset follows its anchor's base. Two things move that base under
   * the surface: (a) an anchor switch the surface did not make itself — the
   * owner's `requestDismiss` collapses an expanded sheet by writing the anchor;
   * (b) DYNAMIC CONTENT — a later layout can change the sheet height (rows
   * load, a section collapses), which moves the partial anchor by the same
   * difference (BottomSheet.kt's `PartiallyExpanded at fullHeight -
   * visibleHeight` is measured from the sheet height). Without this, the
   * painted top edge would drift off the 50% cap (or a request-collapsed sheet
   * would stay fully open). A drag freezes the rest itself, so it is skipped
   * while a pointer owns the gesture, and the first layout's entrance owns the
   * initial rest.
   */
  effect(() => {
    const target = baseFor(anchor())
    if (!entered() || dragging())
      return
    if (Math.abs(target - restMirror()) > 0.5)
      setRest(target)
  })

  effect(() => {
    if (props.open) {
      seq.n++
      scrim.fadeIn() // re-targets an in-flight exit smoothly (one spring)
      // A re-open mid-exit: retarget the offset onto the anchor's rest (the
      // first open parks + springs in the entrance below).
      if (entered())
        setRest(baseOffset())
      return
    }
    const s = seq.n
    // The exit parks at least as deep as the entrance did: the sheet's own
    // height when it is taller than the minimum (a fixed short park would
    // unmount a tall sheet while part of it is still on screen).
    const park = Math.max(MIN_PARK, hiddenOffset())
    void (async () => {
      await Promise.all([
        timingTo(y, park, exitOverlayFrom(md)),
        scrim.fadeOut(),
      ])
      // Only the latest exit unmounts, and only while still closed.
      if (s === seq.n && !props.open)
        props.onExited()
    })()
  })

  // The entrance stretch (androidx SheetDefaults.verticalScaleUp/Down, read
  // off the same min-anchor overflow): the default spatial spring overshoots
  // PAST the rest position, and a plain translate would lift the card's
  // bottom off the screen edge for those frames. Stretch the card DOWN from
  // its top edge by the overflow ((h + |y|) / h) so the bottom stays pinned,
  // and shrink the inner column by the reciprocal (h / (h + |y|)) so the
  // content keeps its aspect ratio. Positive `y` (the exit, a drag) is
  // clamped to no stretch. Read at JSX time: the height lands in onLayout
  // after the mount, and each binding re-runs when it does.
  const entranceScales = () => {
    const restHeight = sheetHeight()
    if (restHeight <= 0)
      return { card: 1, content: 1 }
    // clamp(-y, 0, h) — the overflow past the min anchor.
    const overflow = y.mul(-1).interpolate({
      inputRange: [0, restHeight],
      outputRange: [0, restHeight],
    })
    return {
      card: overflow.div(restHeight).add(1),
      // |y| / (h + |y|), then 1 minus it = h / (h + |y|), the EXACT
      // reciprocal (a linear interpolation of it over the scale would leave
      // a fraction of the content stretch in).
      content: overflow.div(overflow.add(restHeight)).mul(-1).add(1),
    }
  }

  return (
    <>
      <View
        /* Scrim: the hub set has no scrim rows — androidx ScrimDefaults
           applies md.sys.color.scrim @ 0.32. Clicks indication-less. */
        testID={props.testID
          ? `${props.testID}-scrim`
          : undefined}
        style={[
          {
            position: 'absolute',
            left: 0,
            top: 0,
            right: 0,
            bottom: 0,
            backgroundColor: withAlpha(tokens.scrim.color(), tokens.scrim.opacity()),
          },
          scrim.style,
        ]}
        // accessibility.md §Labeling: "Label only the drag handle." WITH a
        // handle, the scrim therefore carries no name — an unnamed full-screen
        // pressable must not become a control, so it is hidden from assistive
        // tech and out of the Tab order (the dialog / search-view scrim ruling):
        // the keyboard table's "Tab | Focus lands on drag handle" holds, and AT
        // users dismiss through the handle button (plus Escape / Android back).
        // WITHOUT a handle (`dragHandle={false}`) the sheet would otherwise have
        // no AT dismissal at all (iOS has no back and the scrim is not exposed),
        // so the scrim becomes the named dismissal control — the drawer's
        // ruling. Sighted users tap it either way.
        accessibilityElementsHidden={hasHandle() || undefined}
        importantForAccessibility={hasHandle()
          ? 'no-hide-descendants'
          : undefined}
        focusable={false}
        role={hasHandle()
          ? undefined
          : 'button'}
        accessibilityLabel={hasHandle()
          ? undefined
          : 'Dismiss sheet'}
        // A dismissal REQUEST: an expanded two-anchor sheet collapses first
        // (androidx settleToDismiss, ModalBottomSheet.kt:125-133).
        onPress={requestDismiss}
      />
      <View
        testID={props.testID}
        // Drag (header §Drag): the pan writes the LIVE drag offset, reset at
        // every start; the anchor's rest offset (`y`) and the entrance /
        // exit springs never mix with it, so a grab cannot corrupt the rest
        // position and the visual is `rest + drag` (clamped).
        pan={{ y: dragY }}
        onPanStart={panStart}
        onPanEnd={panEnd}
        onLayout={({ bounds }) => {
          const measured = bounds.size.height
          sheetHeight.set(measured)
          // The card holds its natural height in every anchor now, so every
          // report IS the sheet height the anchors are derived from (under the
          // 80% cap the measured height is the capped one — the sheet height
          // androidx's anchors use).
          naturalHeight.set(measured)
          if (!entered()) {
            entered.set(true)
            if (!props.open)
              return
            // The rest offset is derived from THIS measurement, not from the
            // signals written just above them (their readers may not see them
            // in the same turn): partial's base is `sheetHeight − partialCap`
            // when the sheet has a partial anchor, expanded's is 0.
            const rest = anchor() === 'partial'
              && measured > partialCap() + ANCHOR_EPSILON
              ? Math.max(0, measured - partialCap())
              : 0
            // Park fully off-screen at the Hidden anchor and spring to the
            // anchor's rest (the offset model's park IS the hidden offset now
            // that `y` is absolute).
            y.set(reduceMotion()
              ? rest
              : measured)
            restMirror.set(rest)
            void springTo(y, rest, springPresetFrom(md, 'defaultSpatial'))
          }
        }}
        class={props.class}
        style={[
          {
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            width: '100%',
            maxWidth: MAX_WIDTH,
            // Both insets are 0, so equal auto margins are what centers the
            // capped sheet: alignSelf does not reach an out-of-flow box.
            marginLeft: 'auto',
            marginRight: 'auto',
            // The card keeps its NATURAL height in every anchor (pinned
            // content-fill model: an anchor is a translate, not a height), under
            // the house 80% cap.
            maxHeight: MAX_HEIGHT,
            ...containerStyle(md, tokens, tokens.docked.modal.container.elevation()),
            ...contentInsets(),
            transformOrigin: 'top',
            transform: [
              // The applied offset = anchor base + live drag, clamped so the
              // sheet's bottom edge never leaves the screen edge (an upward drag
              // slides it up from below rather than lifting it off the bottom).
              {
                translateY: appliedOffset(),
              },
              {
                scaleY: entranceScales().card,
              },
            ],
          },
          props.style,
        ]}
      >
        {/* The card's content, counter-scaled to the stretch above so the
            handle and rows keep their size while the surface fills the gap
            (androidx's Surface > Column: the Column takes
            verticalScaleDown). */}
        <View
          style={{
            flexDirection: 'column',
            flexGrow: 1,
            flexShrink: 1,
            transformOrigin: 'top',
            transform: [
              {
                scaleY: entranceScales().content,
              },
            ],
          }}
        >
          {hasHandle()
            ? <FocusTrapSentinel onFocus={focusHandle} />
            : null}
          {props.dragHandle !== false
            ? (
                <DragHandle
                  label={props.accessibilityLabel ?? 'Drag handle'}
                  testID={props.testID
                    ? `${props.testID}-handle`
                    : undefined}
                  nodeRef={(node) => {
                    handleNode = node
                  }}
                  onPress={handlePress}
                />
              )
            : null}
          {/* The body scrolls inside the anchored height (guidelines §Behavior
              "Bottom sheets should be scrollable when their content exceeds the
              initial viewable height"): the handle above it stays pinned and
              reachable, and a drag started on the sheet still takes the pan. */}
          <Scroll
            testID={props.testID
              ? `${props.testID}-body`
              : undefined}
            style={{ flexGrow: 1, flexShrink: 1 }}
          >
            {props.children}
          </Scroll>
          {hasHandle()
            ? <FocusTrapSentinel onFocus={focusHandle} />
            : null}
        </View>
      </View>
    </>
  )
}
