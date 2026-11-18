/**
 * MD3 bottom sheets: one container row set for both variants — a modal scrim
 * overlay and a standard inline dock, each with a draggable 32×4 handle.
 *
 * References:
 * - .agents/skills/material-design/references/components/bottom-sheets/
 *   {specs,guidelines,accessibility,overview}.md
 * - .agents/skills/material-3/references/androidx-material3/
 *   {ModalBottomSheet,BottomSheet,SheetDefaults}.kt, tokens/{SheetBottom,Scrim}Tokens.kt
 *
 * UNIMPLEMENTED(role, platform limitation): nsh's AccessibilityRole has no
 * `dialog`/`alertdialog` and the hub names no container role, so a modal surface has
 * no role to declare. REJECTED(nsh/base Sheet, 0.6.0): its motion is fixed inside the
 * crate and takes no spec, so it would replace the theme's expressive spring.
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

/** The minimum park, in points below the bottom edge (before the card has measured itself). */
const MIN_PARK = 400

/** The partial anchor: 50% of the window (guidelines.md §Modal caps the initial position there). */
const PARTIAL_FRACTION = 0.5
/** 1pt of layout rounding tolerance between the two anchors. */
const ANCHOR_EPSILON = 1

export type BottomSheetVariant = 'modal' | 'standard'

export interface BottomSheetProps {
  /** Modal: whether the sheet shows. Standard: ignored (gate it by rendering). */
  open: boolean
  /** `"modal"` (default): scrim overlay + docked sheet with dismissal. `"standard"`: inline dock. */
  variant?: BottomSheetVariant
  /** Modal: called on a scrim tap, Escape, a drag past the threshold, or the handle press. */
  onDismiss?: () => void
  /** Show the drag handle (default true — the hub marks it optional). */
  dragHandle?: boolean
  /** The drag handle's screen-reader label (default "Drag handle"). */
  accessibilityLabel?: string
  /** Overrides the handle press (default: modal dismisses or cycles anchors; standard toggles). */
  onHandlePress?: () => void
  /** STANDARD only: the dock's collapsed (peek) height (androidx `sheetPeekHeight`, default 56dp). */
  peekHeight?: number
  /** STANDARD only: the controlled anchor — `true` expanded, `false` collapsed. */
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
/** specs.md “Enabled › Focus indicator”: secondary, 3dp thick, 2dp outside (the sys rows are null). */
const FOCUS_RING_THICKNESS = 3
const FOCUS_RING_OFFSET = 2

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

function contentInsets(): ViewStyle {
  return {
    paddingLeft: CONTENT_PADDING_H,
    paddingRight: CONTENT_PADDING_H,
  }
}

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

/** A Tab stop with no box of its own: Tab off either end of the modal lands here and returns. */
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

/** The drag handle: the 32×4 pill centered by a 22/22 wrapper whose 32×48 frame is the press host. */
function DragHandle(props: {
  label: string
  testID?: string
  onPress: () => void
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
  const mounted = signal(false)
  /** The anchor state lives HERE so every dismissal REQUEST can read it; the surface re-seeds it per open. */
  const anchor = signal<'partial' | 'expanded'>('partial')
  const naturalHeight = signal(0)
  const partialCap = () => Math.round(windowSize().height * PARTIAL_FRACTION)
  const twoAnchors = () => naturalHeight() > partialCap() + ANCHOR_EPSILON

  // One dismissal path for every attempt: the native layer's Escape, Android back and iOS
  // sheet swipe, and the family's own scrim press / drag / handle. `onDismiss` is the gate.
  const dismiss = () => {
    Keyboard.dismiss()
    props.onDismiss?.()
  }

  /** A dismissal REQUEST — androidx's `settleToDismiss`: an EXPANDED two-anchor sheet only collapses. */
  const requestDismiss = () => {
    if (anchor() === 'expanded' && twoAnchors()) {
      anchor.set('partial')
      return
    }
    dismiss()
  }

  // Escape is the ONE native attempt a focused form field can swallow, so the family keeps a
  // focus-independent binding. Back and the swipe arrive through `ModalSurface`.
  effect(() => {
    if (!modal() || !props.open)
      return
    const unbind = keymap.bind('escape', requestDismiss, { when: 'always' })
    cleanup(unbind)
  })

  // The sheet enters from below on a FRESH open: parked off-screen, then sprung up once the
  // card has measured itself. A re-open DURING the exit reverses from where the slide sits.
  effect(() => {
    if (!modal() || !props.open)
      return
    if (!untracked(() => mounted())) {
      anchor.set('partial')
      naturalHeight.set(0)
      mounted.set(true)
    }
  })

  return (
    <>
      <If when={!modal()}>
        <StandardSheet {...props} />
      </If>
      <If when={modal()}>
        <If when={mounted()}>
          {/* The native modal layer holds the surface for the whole exit (`open` follows
              `mounted`), so a close always animates out inside it. */}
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

/** The standard sheet: a permanently visible inline dock, full width up to 640dp. */
function StandardSheet(props: BottomSheetProps) {
  const md = useMaterialTheme()
  const tokens = useCompTokens<SheetBottomTokenContract>('sheet.bottom', BOTTOM_SHEET_TOKENS)
  /** The collapsed (peek) anchor; invalid values (absent, non-finite, ≤ 0) leave the dock one-anchored. */
  const peek = () => {
    const value = props.peekHeight
    return typeof value === 'number' && Number.isFinite(value) && value > 0
      ? value
      : undefined
  }
  const anchored = () => peek() !== undefined
  const internalExpanded = signal(false)
  const isExpanded = () => anchored() && (props.expanded ?? internalExpanded())
  const bodyNatural = signal(0)
  const handleBlock = tokens.docked.dragHandle.height() + HANDLE_PADDING_V * 2
  /** Whether a partial anchor exists at all: androidx builds it only when `peekHeightPx != sheetHeight`. */
  const twoAnchors = () =>
    anchored() && handleBlock + bodyNatural() > (peek() ?? 0) + ANCHOR_EPSILON

  const askExpanded = (next: boolean) => {
    if (!anchored() || next === isExpanded())
      return
    if (props.expanded === undefined)
      internalExpanded.set(next)
    props.onExpandedChange?.(next)
  }
  const handlePress = () => {
    if (props.onHandlePress) {
      props.onHandlePress()
      return
    }
    if (!twoAnchors())
      return
    askExpanded(!isExpanded())
  }

  /**
   * The dock's own drag: the SAME pinned 56dp/125dp·s⁻¹ rule as the modal. The inline dock has
   * no Hidden anchor, so a downward drag settles instead of dismissing. Height cannot bind an
   * animated value, so the live drag is a plain offset (`lift`).
   */
  const dragY = createAnimatedValue(0)
  const lift = signal(0)
  let touchStartY = 0
  const collapsedHeight = () => peek() ?? 0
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
    lift.set(touchStartY - pageY)
  }

  const dragAnchors = () => {
    const open = 0
    const peekValue = peek() ?? 0
    return {
      expanded: open,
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
      offset: currentOffset() + (y ?? 0),
      velocityY: e.velocity.y,
    })
    if (target === 'expanded')
      askExpanded(true)
    else if (target === 'partial')
      askExpanded(false)
  }

  return (
    <View
      testID={props.testID}
      class={props.class}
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
                // Both anchors are an explicit height, so the frame changes in the same turn.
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

type SheetSurfaceProps = BottomSheetProps & {
  anchor: import('nsh').Signal<'partial' | 'expanded'>
  naturalHeight: import('nsh').Signal<number>
  onRequestDismiss: () => void
  onExited: () => void
}

/**
 * The modal surface: scrim + docked sheet. Mounted fresh per open; the scrim fades in and the
 * sheet enters by the spring on `y` from the card's first layout.
 */
function SheetSurface(props: SheetSurfaceProps) {
  const tokens = useCompTokens<SheetBottomTokenContract>('sheet.bottom', BOTTOM_SHEET_TOKENS)
  const md = useMaterialTheme()
  // The scrim: one opacity spring on the default-effects token (NOT the enter/exit screen
  // pairings, which snap an opacity).
  const scrim = createSpringFade('defaultEffects', md)

  const y = createAnimatedValue(MIN_PARK)

  // Exit bookkeeping: `seq` invalidates stale exits — only the LATEST exit may report the unmount.
  const seq = { n: 0 }

  // The sheet's laid-out height: the drag threshold's denominator, the entrance/exit park and
  // the entrance stretch's mapping.
  const sheetHeight = signal(0)
  const hasHandle = () => props.dragHandle !== false

  // The anchors: `partial` is the 50% cap the sheet opens at, `expanded` its natural content
  // height under the house 80% cap. The STATE lives with the owner so `requestDismiss` can read it.
  const anchor = props.anchor
  const naturalHeight = props.naturalHeight
  // (The per-open seed lives in the owner's open effect: an effect here ran after the first
  // layout and clobbered the measurement.)
  const partialCap = () => Math.round(windowSize().height * PARTIAL_FRACTION)
  const twoAnchors = () => naturalHeight() > partialCap() + ANCHOR_EPSILON
  /**
   * The OFFSET model (pinned: BottomSheet.kt:299-308): the card is BOTTOM-anchored, so all
   * offsets are measured from the fully-open rest — `expanded = 0`, `partial = naturalHeight
   * − partialCap`, `hidden = naturalHeight`.
   */
  const expandedOffset = () => 0
  const partialOffset = () => (twoAnchors()
    ? Math.max(0, naturalHeight() - partialCap())
    : 0)
  const hiddenOffset = () => Math.max(0, naturalHeight())
  const baseFor = (target: 'partial' | 'expanded') => (target === 'partial'
    ? partialOffset()
    : expandedOffset())
  const baseOffset = () => baseFor(anchor())
  const dragAnchors = () => ({
    expanded: expandedOffset(),
    ...(twoAnchors()
      ? {
          partial: partialOffset(),
        }
      : {}),
    hidden: hiddenOffset(),
  })
  const dragY = createAnimatedValue(0)
  /**
   * The rest offset's last/known value: `AnimatedValue` has no synchronous getter, so every write
   * to `y` mirrors its target here and a pan start refreshes it.
   */
  const restMirror = signal(0)
  const dragging = signal(false)
  /** The visual translate = the anchor's rest offset + the live drag, clamped into `[expanded, hidden]`. */
  const appliedOffset = () => {
    // A LOWER clamp at 0 and an effectively unbounded upper side: the node's ranges are static.
    return y.add(dragY).interpolate({
      inputRange: [0, 1e6],
      outputRange: [0, 1e6],
    })
  }

  const requestDismiss = () => props.onRequestDismiss()

  // accessibility.md §Initial focus: the drag handle can be focused in the tab order. The surface
  // mounts fresh per open and is the modal's whole content, so the handle is the first stop.
  let handleNode: ViewRef | undefined
  let focusedHandle = false
  let movingFocus = false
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

  const entered = signal(false)

  const setRest = (target: number, velocityY?: number) => {
    restMirror.set(target)
    void springTo(y, target, {
      ...springPresetFrom(md, 'defaultSpatial'),
      ...(velocityY === undefined
        ? {}
        : { velocity: velocityY }),
    })
  }
  const settleOffset = (velocityY?: number) => springTo(dragY, 0, {
    ...springPresetFrom(md, 'defaultSpatial'),
    ...(velocityY === undefined
      ? {}
      : { velocity: velocityY }),
  })
  /**
   * Switches the resting anchor after a DRAG: the rest SNAPS onto the new anchor's base and the
   * live drag absorbs the distance to the released visual offset, then springs to 0. The snap is
   * required — a pan start freezes the rest with `y.stop()`, so springing the rest to `newBase`
   * would paint a `f − newBase` jump.
   */
  const setAnchor = (next: 'partial' | 'expanded', released: number, velocityY?: number) => {
    const visual = restMirror() + released
    const newBase = baseFor(next)
    if (next !== anchor())
      anchor.set(next)
    y.set(newBase)
    restMirror.set(newBase)
    dragY.set(visual - newBase)
    void settleOffset(velocityY)
  }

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

  /** A pan START takes the sheet over from whatever the rest spring was doing (`y.stop()` freezes it). */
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
   * The REST offset follows its anchor's base. Two things move that base: an anchor switch the
   * surface did not make itself (the owner's `requestDismiss`), and DYNAMIC CONTENT (a later
   * layout changes the sheet height, which moves the partial anchor).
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
      if (entered())
        setRest(baseOffset())
      return
    }
    const s = seq.n
    // The exit parks at least as deep as the entrance did: a fixed short park would unmount a
    // tall sheet while part of it is still on screen.
    const park = Math.max(MIN_PARK, hiddenOffset())
    void (async () => {
      await Promise.all([
        timingTo(y, park, exitOverlayFrom(md)),
        scrim.fadeOut(),
      ])
      if (s === seq.n && !props.open)
        props.onExited()
    })()
  })

  // The entrance stretch (androidx SheetDefaults.verticalScaleUp/Down): the spatial spring
  // overshoots PAST the rest, and a plain translate would lift the card's bottom off the screen
  // edge. Stretch the card DOWN from its top edge by the overflow and shrink the inner column.
  const entranceScales = () => {
    const restHeight = sheetHeight()
    if (restHeight <= 0)
      return { card: 1, content: 1 }
    const overflow = y.mul(-1).interpolate({
      inputRange: [0, restHeight],
      outputRange: [0, restHeight],
    })
    return {
      card: overflow.div(restHeight).add(1),
      content: overflow.div(overflow.add(restHeight)).mul(-1).add(1),
    }
  }

  return (
    <>
      <View
        /* Scrim: the hub set has no scrim rows — androidx ScrimDefaults applies md.sys.color.scrim @ 0.32. */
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
        // accessibility.md §Labeling: "Label only the drag handle." WITH a handle the scrim
        // carries no name and is hidden from assistive tech; WITHOUT one it is the dismissal control.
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
        onPress={requestDismiss}
      />
      <View
        testID={props.testID}
        pan={{ y: dragY }}
        onPanStart={panStart}
        onPanEnd={panEnd}
        onLayout={({ bounds }) => {
          const measured = bounds.size.height
          sheetHeight.set(measured)
          naturalHeight.set(measured)
          if (!entered()) {
            entered.set(true)
            if (!props.open)
              return
            const rest = anchor() === 'partial'
              && measured > partialCap() + ANCHOR_EPSILON
              ? Math.max(0, measured - partialCap())
              : 0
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
            marginLeft: 'auto',
            marginRight: 'auto',
            maxHeight: MAX_HEIGHT,
            ...containerStyle(md, tokens, tokens.docked.modal.container.elevation()),
            ...contentInsets(),
            transformOrigin: 'top',
            transform: [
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
        {/* The card's content, counter-scaled to the stretch above so the handle and rows keep
            their size while the surface fills the gap. */}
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
          {/* The body scrolls inside the anchored height: the handle above it stays pinned and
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
