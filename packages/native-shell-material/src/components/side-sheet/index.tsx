/**
 * MD3 side sheets: a standard inline dock or a modal scrim overlay, docked to
 * the trailing edge with a headline, always-present close and optional actions.
 *
 * References:
 * - .agents/skills/material-design/references/components/side-sheets/
 *   {specs,guidelines,accessibility,overview}.md
 * - .agents/skills/material-3/references/androidx-material3/Scrim.kt
 *
 * No Compose SideSheet exists in the pinned snapshot (only the scrim does);
 * accessibility.md: the dock is a `dialog` named by the headline.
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

/** An icon slot: a name (sized/colored by the sheet) or a caller element. */
export type SideSheetIcon = IconSource | JSX.Element

/** A bottom action button, rendered as a text button. */
export interface SideSheetAction {
  label: string
  onPress: () => void
  disabled?: boolean
}

export type SideSheetVariant = 'standard' | 'modal'

export interface SideSheetProps {
  open?: boolean
  /** "standard" (inline dock) or "modal" (scrim overlay + slide-in). */
  variant: SideSheetVariant
  /** Scrim tap, the close icon or a native close attempt. Absent = non-dismissible. */
  onDismiss?: () => void
  /** title-large, on-surface-variant. */
  headline?: string
  leadingIcon?: SideSheetIcon
  /** With a handler the leading icon becomes a labelled button that does NOT dismiss. */
  onLeadingPress?: () => void
  /** Default "Back"; only meaningful with `onLeadingPress`. */
  leadingIconLabel?: string
  /** Left-aligned text buttons, rendered and focused in ARRAY order (dismissive first). */
  actions?: SideSheetAction[]
  /** The optional divider above the action row (outline). */
  divider?: boolean
  /** Points; default 256, capped at 400. */
  width?: number
  children?: JSX.Element
  /** The scrim gets `<testID>-scrim`, close `<testID>-close`, actions `-action-<n>`. */
  testID?: string
  /** The header content row's frame, so the icon-insert/remove padding shift is observable. */
  onHeaderLayout?: (e: { bounds: Bounds }) => void
  class?: string
  style?: any
}

/** The hub's measurements table: 400dp max width, 24dp sides, 16dp with icon. */
const MAX_WIDTH = 400
const PADDING_H = 24
const PADDING_H_WITH_ICON = 16
/** Padding between the icon, headline and close. */
const HEADER_GAP = 12
/** Not in the measurements table. */
const BODY_PADDING_V = 12
const ACTIONS_PADDING_TOP = 16
const ACTIONS_PADDING_BOTTOM = 24
const ACTION_GAP = 8
// The 40dp button centers a 24dp glyph; the figure puts the glyph 24dp from
// the edges, so the button's margin is 16dp.
const ICON_SIZE = 24
const CLOSE_BUTTON_SIZE = 40
const GLYPH_EDGE = 24
const HEADER_EDGE = GLYPH_EDGE - (CLOSE_BUTTON_SIZE - ICON_SIZE) / 2
/**
 * NOTE: `md.sys.state.focusIndicator` is null in the pinned theme, so the ring
 * lives in these classes. `focus-visible:` keeps a tap-moved focus ringless.
 */
const FOCUS_RING_CLASS = 'focus-visible:outline-3 focus-visible:outline-offset-2'
const DIVIDER_HEIGHT = 1

/** The requested width (default: the container.width token) capped at the hub's 400dp max. */
export function sideSheetWidth(
  requested?: number,
  fallback = SIDE_SHEET_DEFAULT_WIDTH,
): number {
  return Math.min(requested ?? fallback, MAX_WIDTH)
}

function renderIconSlot(spec: SideSheetIcon, size: number, color: string): JSX.Element {
  return isIconSource(spec)
    ? <Icon name={iconName(spec)} icon={iconData(spec)} size={size} color={color} />
    : spec
}

/**
 * NOTE: the hub's `corner.large.start` has no axis in our shape tokens, so this
 * rounds the physically leading corners (LTR only).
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
 * A Tab stop with no box: Shift+Tab off the first control and Tab off the last
 * wrap. Not hidden from assistive tech — that would drop it from the Tab order.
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
      // The docked set's action rows projected into the hosted text Buttons'
      // scope. The hub publishes no REST label row, so `label` is omitted and
      // rest keeps the Button's text-variant color.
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

/** The modal overlay: 32% scrim + the sheet docked to the trailing edge. */
function SideSheetOverlay(props: SideSheetProps & { onExited: () => void }) {
  const tokens = useCompTokens<SideSheetTokenContract>(SIDE_SHEET_TOKEN_NAME, SIDE_SHEET_TOKENS)
  const md = useMaterialTheme()
  const open = () => props.open ?? true
  // An accessor: future exits use the current width (the entrance keeps the mounted one).
  const w = () => sideSheetWidth(props.width, tokens.docked.container.width())
  const scrim = createSpringFade('defaultEffects', md)
  const panel = createMotion({
    enter: panelEnter(enterOverlayFrom(md), w()),
  })
  // The native focus scope needs a focus inside on open: the close button.
  const closeNode = signal<ViewRef | undefined>(undefined)
  effect(() => {
    const node = closeNode()
    if (!open() || node === undefined)
      return
    node.focus()
    setAccessibilityFocus(node)
  })

  // One gate for the native layer and the scrim; `onDismiss` absent = non-dismissible.
  const dismiss = () => {
    if (!open())
      return
    Keyboard.dismiss()
    props.onDismiss?.()
  }

  // A re-open mid-exit reverses from the held progress; `seq` lets only the
  // LATEST exit report the unmount.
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

/** The modal sheet's off-screen park: its full width past the trailing edge. */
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

/** Side sheets: a standard inline dock or a modal scrim overlay. */
export function SideSheet(props: SideSheetProps) {
  const variant = () => props.variant
  const open = () => props.open ?? true
  const modal = () => variant() === 'modal'

  // The modal overlay stays mounted through its exit (the overlay reports via onExited).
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
