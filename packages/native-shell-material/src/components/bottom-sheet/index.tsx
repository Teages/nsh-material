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
 * No detents: nsh exposes no window-height signal, no nested-scroll hand-off
 * between an inner Scroll and the sheet drag, and no multi-anchor settle, so
 * the sheet has ONE content-driven height and drag means dismiss-or-settle.
 */

import type { JSX, ViewStyle } from 'nsh'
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
  signal,
  untracked,
  View,
} from 'nsh'
import {
  createSpringFade,
  exitOverlayFrom,
  springPresetFrom,
  springTo,
  SWIPE_DISMISS_DISTANCE,
  SWIPE_DISMISS_VELOCITY,
  timingTo,
} from '../../foundation/motion'
import { hitSlopForTarget, withAlpha } from '../../foundation/style'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { cornerRadiusFrom } from '../../foundation/token/read'
import {
  BOTTOM_SHEET_TOKENS,

  sheetFocusIndicator,
} from './tokens'

export * from './tokens'

/**
 * The minimum park, in points below the bottom edge: where the card mounts
 * before it has measured itself (its own height takes over on the first
 * layout — androidx springs from the Hidden anchor, the sheet's full
 * height), and the exit's floor for a sheet shorter than this.
 */
const MIN_PARK = 400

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

/** The hub's measurements table: full width up to 640dp. */
const MAX_WIDTH = 640
/** House cap: the hub caps the INITIAL position only; no detent machinery. */
const MAX_HEIGHT = '80%'
/** House continuity: the legacy 16dp content inset (androidx pads nothing). */
const CONTENT_PADDING_H = 16
/** The measurements row: 22dp above and below the 32×4 handle. */
const HANDLE_PADDING_V = 22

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
  const md = useMaterialTheme()
  const tokens = useCompTokens<SheetBottomTokenContract>('sheet.bottom', BOTTOM_SHEET_TOKENS)
  return (
    <View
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
      focusStyle={sheetFocusIndicator(tokens)}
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
  // The reading scope for the enter spring (sys.motion.spring overrides).
  const md = useMaterialTheme()

  // The modal surface mounts when opened and STAYS mounted until its
  // exit animation finishes (SheetSurface reports back via `onExited`).
  const y = createAnimatedValue(MIN_PARK)
  const mounted = signal(false)

  // Escape closes a MODAL sheet while open, on the scrim-tap path. Scoped to
  // `modal && open` so the standard dock never binds. when:"always" because
  // the default drops Escape while a focused input holds the keyboard.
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
      // The entrance is a vertical slide: reduced motion starts it at rest
      // (the scrim's opacity fade still plays — foundation/motion's policy).
      y.set(reduceMotion()
        ? 0
        : MIN_PARK)
      mounted.set(true)
      return
    }
    void springTo(y, 0, springPresetFrom(md, 'defaultSpatial'))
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
 * ruling). No scrim, no Escape, no drag machinery (data
 * notExposed.detents); onDismiss has no path here.
 */
function StandardSheet(props: BottomSheetProps) {
  const md = useMaterialTheme()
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
          maxWidth: MAX_WIDTH,
          alignSelf: 'center',
          ...containerStyle(md, tokens, tokens.docked.standard.container.elevation()),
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

  // Set by the first layout: that report parks `y` at the card's own height
  // and springs the entrance (androidx's Hidden anchor, so a sheet taller
  // than MIN_PARK still begins fully off-screen). Once per mount — the
  // surface itself is re-created per open, and a re-open mid-exit keeps this
  // instance (BottomSheet reverses its `y` instead).
  let entered = false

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

  // Release of a drag-to-dismiss: a downward fling past SWIPE_DISMISS_VELOCITY
  // or a drag past SWIPE_DISMISS_DISTANCE of the measured height commits
  // (engineering constants — the spec sets no numbers) through the scrim-tap
  // path; the open=false exit then re-times `y` from the dragged position, so
  // no competing animation starts here. Anything less springs back to rest
  // with the release velocity.
  const panEnd = (e: import('nsh').PanEvent) => {
    const settle = () => springTo(props.y, 0, {
      ...springPresetFrom(md, 'defaultSpatial'),
      velocity: e.velocity.y,
    })
    if (e.cancelled)
      return settle()
    const dragged = sheetHeight() > 0 && (e.value?.y ?? 0) > sheetHeight() * SWIPE_DISMISS_DISTANCE
    if (dragged || e.velocity.y > SWIPE_DISMISS_VELOCITY) {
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
    // The exit parks at least as deep as the entrance did: the sheet's own
    // height when it is taller than the minimum (a fixed short park would
    // unmount a tall sheet while part of it is still on screen).
    const park = Math.max(MIN_PARK, sheetHeight())
    void (async () => {
      await Promise.all([
        timingTo(props.y, park, exitOverlayFrom(md)),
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
    const overflow = props.y.mul(-1).interpolate({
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
        onLayout={({ bounds }) => {
          sheetHeight.set(bounds.size.height)
          if (!entered) {
            entered = true
            if (!props.open)
              return
            props.y.set(reduceMotion()
              ? 0
              : bounds.size.height)
            void springTo(props.y, 0, springPresetFrom(md, 'defaultSpatial'))
          }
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
            maxWidth: MAX_WIDTH,
            // Both insets are 0, so equal auto margins are what centers the
            // capped sheet: alignSelf does not reach an out-of-flow box.
            marginLeft: 'auto',
            marginRight: 'auto',
            maxHeight: MAX_HEIGHT,
            ...containerStyle(md, tokens, tokens.docked.modal.container.elevation()),
            ...contentInsets(),
            transformOrigin: 'top',
            transform: [
              { translateY: props.y },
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
      </View>
    </>
  )
}
