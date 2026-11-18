/**
 * MD3 side sheets: a standard inline dock or a modal scrim overlay, both
 * docked to the trailing edge with a headline, an always-present close
 * affordance and optional bottom actions.
 *
 * References:
 * - .agents/skills/material-design/references/components/side-sheets/
 *   {specs,guidelines,accessibility,overview}.md
 * - .agents/skills/material-3/references/androidx-material3/Scrim.kt
 *
 * Compose has no SideSheet implementation in the pinned snapshot: only the
 * 32% modal scrim comes from androidx (ScrimDefaults).
 *
 * accessibility.md: the dock's role is dialog, named by the headline. The
 * modal variant also sits in the native modal layer; Tab sentinels cycle
 * focus inside the sheet when that layer does not keep it there.
 */

import type { Bounds, JSX, ViewRef } from 'nsh'
import type { IconSource } from '../../foundation/icon'

import type { TimingPairing } from '../../foundation/motion'
import type { CornerToken } from '../../foundation/token/keys'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { SideSheetTokenContract } from './tokens'
import { createMotion, effect, Keyboard, Scroll, setAccessibilityFocus, signal, Text, View } from 'nsh'
import { Icon, iconData, iconName, isIconSource } from '../../foundation/icon'
import { ModalSurface } from '../../foundation/modal-surface'
import { createSpringFade, enterOverlayFrom, exitOverlayFrom, specFromCurrent } from '../../foundation/motion'
import { withAlpha } from '../../foundation/style'
import { extendComponents } from '../../foundation/theme/extend'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { MaterialThemeProvider, useMaterialTheme, useMaterialThemeSource } from '../../foundation/token/material-theme'
import { cornerRadiusFrom } from '../../foundation/token/read'
import { Button, IconButton, textActionThemeOverrides } from '../button'
import { SIDE_SHEET_DEFAULT_WIDTH, SIDE_SHEET_TOKEN_NAME, SIDE_SHEET_TOKENS } from './tokens'

export * from './tokens'

/**
 * An icon slot: a name from ./icon (sized + colored by the sheet) or a
 * caller-built element (escape hatch, owns its size and color).
 */
export type SideSheetIcon = IconSource | JSX.Element

/** A bottom action button, rendered as a text button. */
export interface SideSheetAction {
  label: string
  onPress: () => void
  /** Ignores presses and applies the Button disabled tokens. */
  disabled?: boolean
}

export type SideSheetVariant = 'standard' | 'modal'

export interface SideSheetProps {
  /**
   * Whether the sheet shows (standard: gates the inline dock, default
   * true; modal: gates the overlay).
   */
  open?: boolean
  /** "standard" (inline dock) or "modal" (scrim overlay + slide-in). */
  variant: SideSheetVariant
  /**
   * Called by the scrim tap, the always-present close icon, or a native layer
   * close attempt (Escape/back/swipe). Absent = non-dismissible.
   */
  onDismiss?: () => void
  /** The hub headline row (title-large, on-surface-variant). */
  headline?: string
  /** Optional leading icon in the header (a name or element). */
  leadingIcon?: SideSheetIcon
  /**
   * Optional leading action: when set, the leading icon becomes a labelled
   * IconButton and pressing it runs this handler WITHOUT dismissing the sheet
   * (the hub's optional back affordance).
   */
  onLeadingPress?: () => void
  /**
   * The leading action's accessible name (default "Back"). Only meaningful
   * with `onLeadingPress`; a decorative `leadingIcon` stays hidden from AT.
   */
  leadingIconLabel?: string
  /**
   * Optional bottom action buttons (left-aligned, text buttons), rendered
   * and focused in ARRAY order. Pass dismissive actions before the confirming
   * one (the hub's focus order: headline, close, cancel, save).
   */
  actions?: SideSheetAction[]
  /**
   * Draw the optional divider above the action row
   * (`md.comp.sheet.side.docked.divider.color` = outline). Off by default:
   * the hub guidelines make it conditional ("use a divider to separate…").
   */
  divider?: boolean
  /** Requested width in points (default 256, capped at 400 per the hub). */
  width?: number
  /**
   * Sheet body; place your own Scroll inside for long content if needed
   * (a Scroll is already provided).
   */
  children?: JSX.Element
  /**
   * Test id; the modal scrim gets `<testID>-scrim`, the close button
   * `<testID>-close`, actions `<testID>-action-<index>`.
   */
  testID?: string
  /**
   * Measurement hook: reports the header content row's frame after each
   * layout that changes it. The row begins at the header's reactive start
   * padding (24dp, or 16dp while a leading icon is present), so headless
   * tests can observe the icon-insert/remove padding shift (no bounds reads
   * exist in nsh/test — CONVENTIONS engine ruling 3).
   */
  onHeaderLayout?: (e: { bounds: Bounds }) => void
  /**
   * Layout-only classes for the caller (visual overrides go through
   * `style`, which merges after the component's own styles).
   */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
}

/** The hub's measurements table: 400dp max width, 24dp sides, 16dp with icon. */
const MAX_WIDTH = 400
const PADDING_H = 24
const PADDING_H_WITH_ICON = 16
/** Padding between the icon, headline and close (specs "Padding between top elements"). */
const HEADER_GAP = 12
/** Body padding above and below the content; the measurements table does not list it. */
const BODY_PADDING_V = 12
/** 16dp above and 24dp below the action row, 8dp between actions. */
const ACTIONS_PADDING_TOP = 16
const ACTIONS_PADDING_BOTTOM = 24
const ACTION_GAP = 8
/**
 * The close control is the small icon button (40dp) with a 24dp glyph
 * centered in it. The measurement figure puts that glyph 24dp from the top
 * and end edges, so the button's margin is 16dp.
 */
const ICON_SIZE = 24
const CLOSE_BUTTON_SIZE = 40
const GLYPH_EDGE = 24
const HEADER_EDGE = GLYPH_EDGE - (CLOSE_BUTTON_SIZE - ICON_SIZE) / 2
/**
 * Keyboard focus ring. specs.md `docked.focus.indicator` is secondary, 3dp
 * thick, 2dp outside. The pinned `md.sys.state.focusIndicator` rows are
 * null, so the ring is these classes (`outline-<n>` is solid). The
 * control's `color` is secondary so the ring's currentColor matches;
 * labels and glyphs set their own color.
 */
/**
 * The keyboard's ring on a sheet control: `focus-visible:`, so a focus the
 * open pass moves after a tap shows no ring.
 */
const FOCUS_RING_CLASS = 'focus-visible:outline-3 focus-visible:outline-offset-2'
/** Engineering constant: the 1dp hairline above the action row. */
const DIVIDER_HEIGHT = 1

/**
 * The applied width: the requested width (default: the docked.container.width
 * token) capped at the hub's non-token 400dp max. Pure data, safe inside JSX;
 * the caller passes the token read so an override reaches the dock.
 */
export function sideSheetWidth(
  requested?: number,
  fallback = SIDE_SHEET_DEFAULT_WIDTH,
): number {
  return Math.min(requested ?? fallback, MAX_WIDTH)
}

/**
 * Renders an icon slot per the icon contract (name → sized + colored
 * Icon; element → untouched).
 */
function renderIconSlot(spec: SideSheetIcon, size: number, color: string): JSX.Element {
  return isIconSource(spec)
    ? <Icon name={iconName(spec)} icon={iconData(spec)} size={size} color={color} />
    : spec
}

/**
 * The physical leading-corner rounding of the trailing-edge modal dock
 * (hub: `docked.modal.container.shape` = corner.large.start = 16dp on the
 * sheet's start edge), applied to the physical corners; LTR assumed.
 */
function leadingShape(
  md: BaseTheme,
  shape: CornerToken,
  minSide: number,
): { borderTopLeftRadius: number, borderBottomLeftRadius: number } {
  const r = cornerRadiusFrom(md, shape, minSide)
  return { borderTopLeftRadius: r, borderBottomLeftRadius: r }
}

/**
 * The width-stable dock shell shared by both variants. `modal` selects
 * the modal container rows + leading-corner shape.
 */
function SideSheetDock(props: SideSheetProps & { modal: boolean, children?: JSX.Element }) {
  const md = useMaterialTheme()
  const tokens = useCompTokens<SideSheetTokenContract>(SIDE_SHEET_TOKEN_NAME, SIDE_SHEET_TOKENS)
  return (
    <View
      role="dialog"
      accessibilityLabel={props.headline ?? 'Side sheet'}
      testID={props.testID}
      class={props.class}
      style={[
        {
          // docked.container.{width,height}; the token width is the default
          // the caller's `width` prop overrides (both capped at MAX_WIDTH).
          width: sideSheetWidth(props.width, tokens.docked.container.width()),
          height: tokens.docked.container.height(),
          alignSelf: 'stretch',
          flexDirection: 'column',
          backgroundColor: props.modal
            ? tokens.docked.modal.container.color()
            : tokens.docked.standard.container.color(),
          // docked.(modal|standard).container.elevation — the whole row.
          boxShadow:
            (props.modal
              ? tokens.docked.modal.container.elevation()
              : tokens.docked.standard.container.elevation()
            ).boxShadow ?? undefined,
          // docked.modal.container.shape (leading corners) vs the shared
          // docked.container.shape on the standard dock.
          ...(props.modal
            ? leadingShape(
                md,
                tokens.docked.modal.container.shape(),
                tokens.docked.container.width(),
              )
            : {
                borderRadius: cornerRadiusFrom(
                  md,
                  tokens.docked.container.shape(),
                  tokens.docked.container.width(),
                ),
              }),
          overflow: 'hidden',
        },
        props.style,
      ]}
    >
      {props.children}
    </View>
  )
}

/**
 * A Tab stop with no box of its own. Shift+Tab off the first control and
 * Tab off the last land here and move to the other end, so focus stays in
 * the modal sheet. Not hidden from assistive technologies: that also
 * removes the stop from the Tab order.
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

/** The header + scrollable body + bottom actions shared by both variants. */
function SideSheetContent(props: SideSheetProps & {
  closeRef?: (node: ViewRef) => void
  /** Cycle Tab inside the sheet (the modal overlay). */
  trapFocus?: boolean
}) {
  const tokens = useCompTokens<SideSheetTokenContract>(SIDE_SHEET_TOKEN_NAME, SIDE_SHEET_TOKENS)
  const themeSource = useMaterialThemeSource()
  const md = useMaterialTheme()
  // Refs assigned from JSX callbacks. The body runs once; the closures
  // below read the current nodes when Tab arrives.
  let leadingNode: ViewRef | undefined
  let closeNode: ViewRef | undefined
  const actionNodes: Array<ViewRef | undefined> = []
  const focusRing = () => ({
    color: md.sys.color.secondary(),
  })
  const focusFirst = () => {
    if (props.onLeadingPress !== undefined && leadingNode !== undefined) {
      leadingNode.focus()
      return
    }
    closeNode?.focus()
  }
  const focusLast = () => {
    const actions = props.actions ?? []
    for (let i = actions.length - 1; i >= 0; i--) {
      const node = actionNodes[i]
      if (node !== undefined && actions[i]?.disabled !== true) {
        node.focus()
        return
      }
    }
    closeNode?.focus()
  }
  return (
    <>
      {props.trapFocus === true
        ? <FocusTrapSentinel onFocus={focusLast} />
        : null}
      {/* The header must read props.leadingIcon INSIDE JSX: a body-level
          `const hasIcon = ...` freezes on the first render (component
          bodies run once), so a live undefined→icon→undefined toggle would
          neither add/remove the slot nor re-resolve the 16/24 start pad. */}
      <View
        style={{
          paddingLeft:
            props.leadingIcon != null
              ? PADDING_H_WITH_ICON
              : PADDING_H,
          // Glyph 24dp from the end: the 40dp button insets the 24dp glyph by 8dp.
          paddingRight: HEADER_EDGE,
          paddingTop: HEADER_EDGE,
        }}
      >
        <View
          onLayout={props.onHeaderLayout}
          style={{
            alignSelf: 'stretch',
            flexDirection: 'row',
            alignItems: 'center',
            columnGap: HEADER_GAP,
          }}
        >
          {props.leadingIcon != null
            ? props.onLeadingPress !== undefined
              ? (
                  <IconButton
                    ref={(node) => {
                      leadingNode = node
                    }}
                    variant="standard"
                    size="sm"
                    icon={renderIconSlot(props.leadingIcon, ICON_SIZE, tokens.docked.headline.color() as string)}
                    accessibilityLabel={props.leadingIconLabel ?? 'Back'}
                    onPress={() => {
                      Keyboard.dismiss()
                      props.onLeadingPress?.()
                    }}
                    class={FOCUS_RING_CLASS}
                    style={focusRing()}
                    testID={props.testID
                      ? `${props.testID}-icon`
                      : undefined}
                  />
                )
              : (
                  <View
                    testID={props.testID
                      ? `${props.testID}-icon`
                      : undefined}
                    accessibilityElementsHidden
                    importantForAccessibility="no-hide-descendants"
                    style={{
                      width: ICON_SIZE,
                      height: ICON_SIZE,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {/* The hub publishes NO icon row: the recorded engineering
                    default (on-surface-variant) rides docked.headline.color so
                    a caller override applies. The Icon paints through its
                    Canvas (a static slot), hence the cast. */}
                    {renderIconSlot(props.leadingIcon, ICON_SIZE, tokens.docked.headline.color() as string)}
                  </View>
                )
            : null}
          {props.headline != null
            ? (
                <View
                  testID={props.testID
                    ? `${props.testID}-headline`
                    : undefined}
                  style={{ flex: 1, minWidth: 0 }}
                >
                  <Text
                    style={[
                      tokens.docked.headline.type(),
                      {
                        color: tokens.docked.headline.color(),
                      },
                    ]}
                  >
                    {props.headline}
                  </Text>
                </View>
              )
            : (
                <View style={{ flex: 1 }} />
              )}
          {/* accessibility.md: a close affordance is ALWAYS present. */}
          <IconButton
            // Always a function: the compiler writes anything a ref is not (a
            // signal or a function) back into `props`, which is read-only.
            ref={(node) => {
              closeNode = node
              props.closeRef?.(node)
            }}
            variant="standard"
            size="sm"
            icon={<Icon name="close" size={ICON_SIZE} color={tokens.docked.headline.color() as string} />}
            accessibilityLabel="Close side sheet"
            onPress={() => {
              Keyboard.dismiss()
              props.onDismiss?.()
            }}
            class={FOCUS_RING_CLASS}
            style={focusRing()}
            testID={props.testID
              ? `${props.testID}-close`
              : undefined}
          />
        </View>
      </View>
      <Scroll style={{ flex: 1 }}>
        <View
          style={{
            paddingLeft: PADDING_H,
            paddingRight: PADDING_H,
            paddingTop: BODY_PADDING_V,
            paddingBottom: BODY_PADDING_V,
          }}
        >
          {props.children}
        </View>
      </Scroll>
      {props.divider === true
        ? (
            <View
              testID={props.testID
                ? `${props.testID}-divider`
                : undefined}
              style={{
                height: DIVIDER_HEIGHT,
                backgroundColor: tokens.docked.divider.color(),
              }}
            />
          )
        : null}
      {props.actions && props.actions.length > 0
        ? (
      // The docked set's OWN action rows projected into the nested scope the
      // hosted text Buttons resolve in (../button/action-theme.ts). The hub
      // publishes no REST label row, so `label` is omitted: the Button's text
      // variant color stays at rest and only the interaction rows are the
      // sheet's.
            <MaterialThemeProvider
              reference={themeSource.reference()}
              system={themeSource.system()}
              components={extendComponents(themeSource.components(), textActionThemeOverrides({
                hover: {
                  labelText: {
                    color: tokens.docked.action.hover.labelText.color(),
                  },
                  stateLayer: {
                    color: tokens.docked.action.hover.stateLayer.color(),
                    opacity: tokens.docked.action.hover.stateLayer.opacity(),
                  },
                },
                focus: {
                  labelText: {
                    color: tokens.docked.action.focus.labelText.color(),
                  },
                  stateLayer: {
                    color: tokens.docked.action.focus.stateLayer.color(),
                    opacity: tokens.docked.action.focus.stateLayer.opacity(),
                  },
                },
                pressed: {
                  labelText: {
                    color: tokens.docked.action.pressed.labelText.color(),
                  },
                  stateLayer: {
                    color: tokens.docked.action.pressed.stateLayer.color(),
                    opacity: tokens.docked.action.pressed.stateLayer.opacity(),
                  },
                },
              }))}
            >
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  columnGap: ACTION_GAP,
                  paddingLeft: PADDING_H,
                  paddingRight: PADDING_H,
                  paddingTop: ACTIONS_PADDING_TOP,
                  paddingBottom: ACTIONS_PADDING_BOTTOM,
                }}
              >
                {props.actions.map((action, i) => (
                  <Button
                    ref={(node) => {
                      actionNodes[i] = node
                    }}
                    variant="text"
                    size="sm"
                    label={action.label}
                    disabled={action.disabled}
                    onPress={action.onPress}
                    class={FOCUS_RING_CLASS}
                    style={focusRing()}
                    testID={props.testID
                      ? `${props.testID}-action-${i}`
                      : undefined}
                  />
                ))}
              </View>
            </MaterialThemeProvider>
          )
        : null}
      {props.trapFocus === true
        ? <FocusTrapSentinel onFocus={focusFirst} />
        : null}
    </>
  )
}

/**
 * The modal overlay: 32% scrim + the sheet docked to the trailing edge,
 * mounted fresh per open so the entrance plays. Mirrors the drawer's
 * exit bookkeeping (seq-guarded unmount; a re-open mid-exit a re-open then reverses from the held progress,
 * specFromCurrent).
 */
function SideSheetOverlay(props: SideSheetProps & { onExited: () => void }) {
  const tokens = useCompTokens<SideSheetTokenContract>(SIDE_SHEET_TOKEN_NAME, SIDE_SHEET_TOKENS)
  const md = useMaterialTheme()
  const open = () => props.open ?? true
  // Accessor, not a frozen value: the exit and re-open read the current
  // requested width. The INITIAL entrance distance is necessarily the width
  // mounted with (panelEnter below); a width change mid-open re-lays the
  // dock through SideSheetDock's JSX read and future exits use the new width.
  const w = () => sideSheetWidth(props.width, tokens.docked.container.width())
  const scrim = createSpringFade('defaultEffects', md)
  const panel = createMotion({
    enter: panelEnter(enterOverlayFrom(md), w()),
  })
  // The native modal layer's focus scope needs a focus INSIDE it on open:
  // move both the keyboard and screen-reader focus to the always-present
  // close button (the hub's first action after the headline; the dialog
  // precedent).
  const closeNode = signal<ViewRef | undefined>(undefined)
  effect(() => {
    const node = closeNode()
    if (!open() || node === undefined)
      return
    node.focus()
    setAccessibilityFocus(node)
  })

  // One dismissal gate for the native layer and the family's scrim. The
  // native Dialog owns Escape/back/swipe and the modal focus scope; the
  // family still decides whether the attempt closes (onDismiss absent =
  // non-dismissible).
  const dismiss = () => {
    if (!open())
      return
    Keyboard.dismiss()
    props.onDismiss?.()
  }

  // Exit bookkeeping (dialog/drawer precedent): `exiting` marks an exit in
  // flight (a re-open then reverses from the held progress); `seq` invalidates stale exits
  // so only the LATEST exit may report the unmount.
  let exiting = false
  const seq = { n: 0 }
  effect(() => {
    if (open()) {
      seq.n++
      scrim.fadeIn()
      if (exiting) {
        exiting = false
        void (async () => {
          panel.play(await specFromCurrent(panel, panelEnter(enterOverlayFrom(md), w())))
        })()
      }
      return
    }
    exiting = true
    const s = seq.n
    void (async () => {
      await Promise.all([
        panel.play(await specFromCurrent(panel, panelExit(exitOverlayFrom(md), w()))),
        scrim.fadeOut(),
      ])
      if (s === seq.n && !open())
        props.onExited()
    })()
  })

  return (
    <ModalSurface
      open
      onDismissAttempt={dismiss}
      placement="side-end"
    >
      <>
        <View
          testID={props.testID
            ? `${props.testID}-scrim`
            : undefined}
          focusable={false}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={[
            {
              position: 'absolute',
              left: 0,
              top: 0,
              right: 0,
              bottom: 0,
              // docked.modal.scrim.{color,opacity} — the androidx ScrimDefaults
              // extension composed at read time (no hub scrim row exists).
              backgroundColor: withAlpha(
                tokens.docked.modal.scrim.color(),
                tokens.docked.modal.scrim.opacity(),
              ),
            },
            scrim.style,
          ]}
          onPress={dismiss}
        />
        <View
          style={[
            {
              position: 'absolute',
              right: 0,
              top: 0,
              bottom: 0,
            },
            panel.style,
          ]}
        >
          <SideSheetDock {...props} modal>
            <SideSheetContent {...props} trapFocus onDismiss={dismiss} closeRef={node => closeNode.set(node)} />
          </SideSheetDock>
        </View>
      </>
    </ModalSurface>
  )
}

/**
 * Off-screen park for the modal sheet: its full width past the trailing
 * edge (the sheet slides in from the right).
 */
const offscreen = (width: number) => width

function panelEnter(timing: TimingPairing, width: number): import('nsh').MotionSpec {
  return {
    duration: timing.duration,
    easing: timing.easing,
    keyframes: {
      translateX: [
        offscreen(width),
        0,
      ],
    },
  }
}

function panelExit(timing: TimingPairing, width: number): import('nsh').MotionSpec {
  return {
    duration: timing.duration,
    easing: timing.easing,
    keyframes: {
      translateX: [
        0,
        offscreen(width),
      ],
    },
  }
}

/**
 * Side sheets: standard inline dock or modal scrim overlay.
 *
 * Reactivity + press feedback follow the drawer/button precedents: colors
 * resolve inside JSX, action presses are the Button's own machinery.
 */
export function SideSheet(props: SideSheetProps) {
  const variant = () => props.variant
  const open = () => props.open ?? true
  const modal = () => variant() === 'modal'

  // The modal overlay mounts on open and STAYS mounted through its exit
  // (the overlay reports via onExited).
  const mounted = signal(false)
  effect(() => {
    if (modal() && open())
      mounted.set(true)
  })

  return (
    <>
      <If when={!modal() && open()}>
        <SideSheetDock {...props} modal={false}>
          <SideSheetContent {...props} />
        </SideSheetDock>
      </If>
      <If when={modal()}>
        <If when={mounted()}>
          <SideSheetOverlay {...props} onExited={() => mounted.set(false)} />
        </If>
      </If>
    </>
  )
}
