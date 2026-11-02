/**
 * MD3 bottom sheets for nsh, rebuilt on the token-data architecture
 * (L1 ./bottom-sheet/tokens.ts for the COLOR rows + ./tokens.json
 * for the geometry/elevation rows → L2 ../../foundation/theme.ts → this renderer);
 * button.tsx is the reference layering and navigation-drawer.tsx
 * the overlay-machinery precedent this file follows — scrim + exit
 * bookkeeping + drag-to-dismiss + the scoped Escape binding.
 *
 * ── Where every value comes from (both token files cite sources) ────────
 * - One hub set covers BOTH variants (md.comp.sheet.bottom, 13 rows —
 *   "Besides this [the scrim], both variants have the same specs"):
 *   container surface-container-low rounded 28 on the top corners,
 *   resting at elevation level1 whether modal or standard, with a
 *   32×4 on-surface-variant drag handle (22dp padding above and below,
 *   full-width card up to 640dp).
 * - The scrim is NOT in the hub set — androidx ScrimDefaults applies it:
 *   md.sys.color.scrim @ 0.32 (ScrimTokens.ContainerOpacity), modal only.
 * - The drag-handle opacity row (0.4) is DEPRECATED (b/278783477): the
 *   handle renders on-surface-variant at FULL alpha (androidx agrees) —
 *   the legacy build's 40% tint is gone (JSON the prior-build change).
 *
 * ── Variants ─────────────────────────────────────────────────────────────
 * - "modal" (default — the pre-rebuild component exactly): a scrim over
 *   a sheet docked to the bottom edge, entering on the default spatial
 *   spring from below. Dismissal paths — scrim tap, Escape, drag down
 *   past the threshold, default handle press — all walk ONE path:
 *   Keyboard.dismiss() then onDismiss. Content presses never close the
 *   sheet (the caller owns `open`; androidx parity).
 * - "standard": permanently visible INLINE dock (hub standard bottom
 *   sheet — co-exists with the main UI). No scrim, no Escape binding, no
 *   drag machinery (its collapse/expand anchors are the detents gap —
 *   JSON notExposed.detents); `open` is ignored, the caller gates it by
 *   rendering (the navigation-drawer standard ruling). Same container
 *   rows; also rests at level1 (the set's standard elevation row).
 *
 * ── What is deliberately NOT here (JSON notExposed) ──────────────────────
 * Detents/preset heights: androidx anchors Hidden/PartiallyExpanded/
 * Expanded with nested-scroll physics. nsh exposes no window-height
 * signal (no 50%-of-screen anchor), no nested-scroll hand-off between an
 * inner Scroll and the sheet drag, and no multi-anchor settle — so the
 * sheet has ONE content-driven height (cap 80%, the legacy house cap)
 * and the caller's own `<Scroll>` inside. Drag = dismiss or settle-back.
 * The minimized (square) drag shape, the >640dp floating margins and the
 * predictive-back treatment are recorded in the JSON with the same
 * honesty; the focus-indicator rows ride the framework focus state.
 *
 * ── Motion ───────────────────────────────────────────────────────────────
 * Enter: the sheet springs up from 400pt below its resting place on the
 * default spatial spring (androidx showMotion = defaultSpatialSpec; 400
 * is the legacy park — androidx springs from the Hidden anchor). Exit:
 * a timing back to the park plus the scrim fade, both at the motion.ts
 * overlay exit pairing (androidx hideMotion = fastEffectsSpec — JSON
 * androidxDelta.hideMotion); the unmount waits for both (seq-guarded: a
 * stale exit never unmounts a newer surface, a re-open mid-exit replays
 * the entrances). Motions follow the system reduced-motion setting
 * natively (animation.md).
 *
 * ── Drag-to-dismiss (modal) ──────────────────────────────────────────────
 * The card's `y` is pan-bound (`pan={{ y }}`, touch-and-gestures.md), so
 * a drag moves the sheet with the finger on the UI thread — the grab
 * also stops whatever was animating `y` (entrance spring, exit timing)
 * where it is. On release, a downward fling faster than
 * SWIPE_DISMISS_VELOCITY or a drag past SWIPE_DISMISS_DISTANCE of the
 * measured height (both ./motion engineering approximations — androidx's
 * PositionalThreshold 56dp / VelocityThreshold 125dp settle BETWEEN
 * anchors, which we don't have) dismisses through the same path as the
 * scrim tap; the open=false exit then re-times `y` from wherever the
 * drag left it, so the gesture starts no second animation. Anything
 * less — a short drag, an upward drag, a system-cancelled gesture —
 * springs back to rest carrying the release velocity. The gesture lives
 * on the card; content presses and the scrim's plain tap coexist
 * natively with the pan (a tap never activates a drag).
 *
 * ── Drag handle ──────────────────────────────────────────────────────────
 * The hub a11y table makes the handle a labeled BUTTON (Tab focus,
 * Space/Enter) cycling preset heights "or clos[ing] the sheet", with a
 * 48dp hit target. Ours: role button + accessibilityLabel (default
 * "Drag handle" — androidx's contentDescription string), press area
 * 32×48 (the 22/4/22 wrapper IS the a11y page's interactive top strip).
 * Default press: modal → the dismissal path (one content height = no
 * presets to cycle); standard → no-op. `onHandlePress` overrides both.
 * No pressed visuals: the set defines no state-layer rows, and androidx's
 * handle is non-interactive semantics only (JSON
 * androidxDelta.handleInteractivity).
 *
 * ── No ripple ────────────────────────────────────────────────────────────
 * The sheet chrome carries no ripple: md.comp.sheet.bottom has no
 * hover/focus/pressed rows, the scrim clicks indication-less (androidx),
 * and content children bring their own components' press machinery. The
 * single-ripple strategy is therefore respected by absence — no state
 * layers, no overlay children, nothing to double.
 *
 * Keyboard: while a MODAL sheet is open, Escape dismisses through a
 * `keymap` binding on "escape" taking the same path as the scrim tap.
 * The binding passes `when: "always"` — the engine treats every
 * non-typing key as one the focused input may use (keymap.rs
 * `edits_text`'s catch-all), so the DEFAULT would not fire while a
 * focused input (say, a text field in the sheet's content) holds the
 * keyboard focus — and Escape-while-typing is exactly when the sheet
 * must close. The binding is made in an effect keyed on
 * `modal && open` and unbound by its cleanup. It does not fight the
 * framework's own Escape semantics (close the newest nsh/base Dialog,
 * else go back — web.md §Keyboard): this overlay is an in-tree `View`,
 * not an nsh/base Dialog, on no stack, so with no binding active the
 * framework has nothing to close; with the binding active the platform
 * consumes the key (nsh `Keymap` docs).
 *
 * `children` render directly inside the sheet (below the handle); give
 * them your own `<Scroll>` when the content may exceed the 80%-height
 * cap (hub Scrolling).
 */

import type { JSX, ViewStyle } from 'nsh'
import type { ComponentTokenTree } from '../../foundation/component-tokens'
import type { ElevationRow } from '../../foundation/material-theme'
import type { SheetBottomTokenContract } from './tokens'
import {
  cleanup,
  createAnimatedValue,
  effect,
  Keyboard,
  keymap,
  signal,
  View,
} from 'nsh'
import { useCompTokens } from '../../foundation/component-tokens'
import { useMaterialTheme } from '../../foundation/material-theme'
import {
  createSpringFade,
  EXIT_OVERLAY,
  springPresetFrom,
  SWIPE_DISMISS_DISTANCE,
  SWIPE_DISMISS_VELOCITY,
} from '../../foundation/motion'
import { cornerRadius, hitSlopForTarget, withAlpha } from '../../foundation/theme'
import {
  BOTTOM_SHEET_TOKENS,

  sheetFocusIndicator,
} from './tokens'
import sheetData from './tokens.json'

export * from './tokens'

/**
 * Where the sheet rests before its entrance, in points below the bottom
 * edge (the legacy park; androidx springs from the Hidden anchor).
 */
const OFFSCREEN = 400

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
   * Overrides the handle press. Default: modal walks the dismissal
   * path; standard is a no-op.
   */
  onHandlePress?: () => void
  /** The sheet's content, laid out below the drag handle. */
  children?: JSX.Element
  testID?: string
  /** Extra classes for the sheet card, merged after the component's own. */
  class?: string
  /** Style passthrough for the sheet card. */
  style?: any
}

/**
 * Typed view over the JSON data (JSON values arrive widened to string;
 * the cast documents the schema, which is ours and reviewed by tests).
 */
interface ContainerData {
  maxWidth: number
  maxHeight: string
  contentPaddingHorizontal: number
}
/**
 * The handle's non-token rows: the 22dp vertical padding and the clamp radius
 * (its width/height/color are `md.comp.sheet.bottom.docked.drag-handle.*`
 * tokens — the JSON records only the sources for those).
 */
interface DragHandleData {
  verticalPadding: number
  shapeRadius: number
}
interface Data {
  container: ContainerData
  dragHandle: DragHandleData
}

const SHEET = sheetData as Data

/**
 * The container style shared by both sheets: the container color/shape rows,
 * the extra-large TOP-corner rounding (per-corner radii — CONVENTIONS engine
 * ruling 4) and the variant's level-1 elevation row.
 */
function containerStyle(
  tokens: ComponentTokenTree<SheetBottomTokenContract>,
  elevation: ElevationRow,
): ViewStyle {
  const r = cornerRadius(tokens.docked.container.shape(), SHEET.container.maxWidth)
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

/**
 * The content insets (JSON the prior-build change: the horizontal
 * house continuity only — androidx pads nothing, the caller's content
 * reaches the bottom edge).
 */
function contentInsets(): ViewStyle {
  return {
    paddingLeft: SHEET.container.contentPaddingHorizontal,
    paddingRight: SHEET.container.contentPaddingHorizontal,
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
}) {
  const tokens = useCompTokens<SheetBottomTokenContract>('sheet.bottom', BOTTOM_SHEET_TOKENS)
  const h = SHEET.dragHandle
  return (
    <View
      role="button"
      accessibilityLabel={props.label}
      testID={props.testID}
      hitSlop={hitSlopForTarget(
        tokens.docked.dragHandle.width(),
        tokens.docked.dragHandle.height() + h.verticalPadding * 2,
      )}
      onPress={props.onPress}
      style={{
        alignSelf: 'center',
        paddingTop: h.verticalPadding,
        paddingBottom: h.verticalPadding,
      }}
      focusStyle={sheetFocusIndicator(tokens)}
    >
      <View
        style={{
          width: tokens.docked.dragHandle.width(),
          height: tokens.docked.dragHandle.height(),
          borderRadius: cornerRadius('full', tokens.docked.dragHandle.height()),
          backgroundColor: tokens.docked.dragHandle.color(),
        }}
      />
    </View>
  )
}

export function BottomSheet(props: BottomSheetProps) {
  const modal = () => (props.variant ?? 'modal') === 'modal'
  // The reading scope for the enter spring (sys.motion.spring overrides).
  const md = useMaterialTheme()

  // The modal surface mounts when opened and STAYS mounted until its
  // exit animation finishes (SheetSurface reports back via `onExited`).
  const y = createAnimatedValue(OFFSCREEN)
  const mounted = signal(false)

  // Escape closes a MODAL sheet while open — the same path as the scrim
  // tap. Binding is scoped to `modal && open` (effect + cleanup): the
  // standard dock (no dismissal machinery) and a closed sheet never
  // bind; see the header note for why it cannot double-fire with the
  // framework's own Escape behavior. when:"always" (see the header): the
  // default would drop Escape while a focused input holds the keyboard
  // focus — keymap.rs `edits_text` treats every non-typing key, Escape
  // included, as one it may use.
  effect(() => {
    if (!modal() || !props.open)
      return
    const unbind = keymap.bind(
      'escape',
      () => {
        Keyboard.dismiss()
        props.onDismiss?.()
      },
      { when: 'always' },
    )
    cleanup(unbind)
  })

  // The sheet enters from below whenever it opens: parked off-screen, then
  // sprung up. (No park on close — the exit's timing animation ends at the
  // park position, and a re-open re-parks first anyway.)
  effect(() => {
    if (!modal() || !props.open)
      return
    y.set(OFFSCREEN)
    y.spring(0, springPresetFrom(md, 'defaultSpatial'))
    mounted.set(true)
  })

  return (
    <>
      <If when={!modal()}>
        <StandardSheet {...props} />
      </If>
      <If when={modal()}>
        <If when={mounted()}>
          <SheetSurface {...props} y={y} onExited={() => mounted.set(false)} />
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
 * ruling). No scrim, no Escape, no drag machinery (JSON
 * notExposed.detents); onDismiss has no path here.
 */
function StandardSheet(props: BottomSheetProps) {
  const tokens = useCompTokens<SheetBottomTokenContract>('sheet.bottom', BOTTOM_SHEET_TOKENS)
  const handlePress = () => {
    // No default dismissal exists for an inline dock (nothing to
    // dismiss) — only an explicit override speaks.
    props.onHandlePress?.()
  }
  return (
    <View
      testID={props.testID}
      class={props.class}
      style={[
        {
          width: '100%',
          maxWidth: SHEET.container.maxWidth,
          alignSelf: 'center',
          ...containerStyle(tokens, tokens.docked.standard.container.elevation()),
          ...contentInsets(),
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
      {props.children}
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
  y: import('nsh').AnimatedValue
  onExited: () => void
}

/**
 * The modal surface: scrim + docked sheet. Mounted fresh per open
 * (BottomSheet's `<If>` re-creates it); the scrim's spring starts from 0
 * and the open-effect below fades it in, so every opening animates. The
 * sheet itself enters by the spring on the passed-in `y` (BottomSheet's
 * open-effect).
 */
function SheetSurface(props: SheetSurfaceProps) {
  const tokens = useCompTokens<SheetBottomTokenContract>('sheet.bottom', BOTTOM_SHEET_TOKENS)
  const md = useMaterialTheme()
  // The scrim: one opacity spring on the default-effects token (see
  // createSpringFade; NOT the enter/exit screen pairings, which snap an
  // opacity). Mounted fresh per open; fadeIn() runs from the open-effect
  // below, so mounting never plays a fade by itself.
  const scrim = createSpringFade('defaultEffects', md)

  // Exit bookkeeping (dialog.tsx's): `seq` invalidates stale exits — only
  // the LATEST exit may report the unmount. A re-open mid-exit: the
  // open-effect has re-parked and re-sprung `y` (interrupting the exit
  // timing), and the scrim's fadeIn() re-targets its own spring — no
  // replay machinery needed.
  const seq = { n: 0 }

  // The sheet's laid-out height, for the drag-to-dismiss distance
  // threshold (header §Drag-to-dismiss). Written by the card's onLayout;
  // a plain local — read only inside the gesture handler, no rendering
  // depends on it. Zero until the first layout, in which case the
  // distance criterion stays silent and velocity alone can dismiss.
  let sheetHeight = 0

  // The handle press: the caller's override, else the hub's
  // "toggle through preset heights or close" arm with one content
  // height — close, through the same path as the scrim tap.
  const handlePress = () => {
    if (props.onHandlePress) {
      props.onHandlePress()
      return
    }
    Keyboard.dismiss()
    props.onDismiss?.()
  }

  // Release of a drag-to-dismiss. The pan binding (below) already stopped
  // whatever was animating `y` at grab and followed the finger on the UI
  // thread; this decides between settling back and dismissing. Thresholds
  // are engineering approximations (./motion — the spec sets no numbers):
  // a downward fling past SWIPE_DISMISS_VELOCITY (points/second) or a drag
  // past SWIPE_DISMISS_DISTANCE of the measured height commits. The
  // dismissal walks the SAME path as the scrim tap (Keyboard.dismiss() +
  // onDismiss): the open=false exit below re-times `y` to the off-screen
  // park from the dragged position, so no competing animation starts here
  // (a decay would double-drive `y` against that timing). Anything less —
  // including a system-cancelled drag (a scroll view took the touches) —
  // springs back to rest on the default spatial spring with the release
  // velocity.
  const panEnd = (e: import('nsh').PanEvent) => {
    const settle = () => props.y.spring(0, {
      ...springPresetFrom(md, 'defaultSpatial'),
      velocity: e.velocityY,
    })
    if (e.cancelled)
      return settle()
    const dragged = sheetHeight > 0 && (e.valueY ?? 0) > sheetHeight * SWIPE_DISMISS_DISTANCE
    if (dragged || e.velocityY > SWIPE_DISMISS_VELOCITY) {
      Keyboard.dismiss()
      props.onDismiss?.()
      return
    }
    settle()
  }

  effect(() => {
    if (props.open) {
      seq.n++
      scrim.fadeIn() // re-targets an in-flight exit smoothly (one spring)
      return
    }
    const s = seq.n
    void (async () => {
      await Promise.all([
        props.y.timing(OFFSCREEN, {
          duration: EXIT_OVERLAY.duration,
          easing: EXIT_OVERLAY.easing,
        }),
        scrim.fadeOut(),
      ])
      // Only the latest exit unmounts, and only while still closed.
      if (s === seq.n && !props.open)
        props.onExited()
    })()
  })

  return (
    <>
      <View
        /* Scrim: md.sys.color.scrim @ 0.32 — the hub set has no scrim
           rows; androidx ScrimDefaults (BottomSheetDefaults.ScrimColor =
           ScrimTokens.ContainerColor.copy(ContainerOpacity = 0.32f)).
           Clicks indication-less (androidx Scrim) — no ripple here. */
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
            zIndex: 50,
            backgroundColor: withAlpha(tokens.scrim.color(), tokens.scrim.opacity()),
          },
          scrim.style,
        ]}
        onPress={() => {
          Keyboard.dismiss()
          props.onDismiss?.()
        }}
      />
      <View
        testID={props.testID}
        // Drag-to-dismiss (header §Drag-to-dismiss): pan-bound `y` — the
        // same value the entrance spring and the exit timing drive, so a
        // grab mid-animation takes over from where the animation is.
        pan={{ y: props.y }}
        onPanEnd={panEnd}
        onLayout={(bounds) => {
          sheetHeight = bounds.size.height
        }}
        class={props.class}
        style={[
          {
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            zIndex: 50,
            width: '100%',
            maxWidth: SHEET.container.maxWidth,
            alignSelf: 'center',
            maxHeight: SHEET.container.maxHeight,
            ...containerStyle(tokens, tokens.docked.modal.container.elevation()),
            ...contentInsets(),
            transform: [
              { translateY: props.y },
            ],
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
        {props.children}
      </View>
    </>
  )
}
