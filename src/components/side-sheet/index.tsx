/**
 * MD3 side sheets for nsh, rebuilt on the token-data architecture (L1
 * component tokens ./side-sheet/tokens.ts + ./tokens.json +
 * sys.json → L2 ../../foundation/theme.ts → this renderer); button.tsx is the reference
 * layering, navigation-drawer.tsx the overlay/scrim/exit-bookkeeping
 * pattern this file follows.
 *
 * ── Where every value comes from (colors in ./side-sheet/tokens.ts,
 *    non-color data in ./tokens.json; sources cited there) ───
 * - One hub set covers both variants (md.comp.sheet.side / comp.sheet.side,
 *   31 rows): standard dock = `docked.standard.container.{color,elevation}`
 *   (surface @ level0) with `docked.container.shape` (corner none); modal =
 *   `docked.modal.container.{color,elevation,shape}` (surface-container-low
 *   @ level1, the 16dp `large.start` corner on the leading edge); both read
 *   `docked.container.{width,height}` (256dp, 100 percent, capped at the
 *   non-token 400dp max) and `docked.headline.type` (the five typescale
 *   columns + derived aggregate over title-large) with
 *   `docked.headline.color` (on-surface-variant).
 * - The hub set defines NO scrim rows. The modal scrim therefore applies
 *   the repository's androidx ScrimDefaults convention already used by
 *   dialog/bottom-sheet/navigation-drawer: md.sys.color.scrim @ 32%,
 *   published as the `docked.modal.scrim.{color,opacity}` extension.
 * - The deprecated docked.container.color and surface-tint rows are
 *   transcribed-not-applied in the token notes; neither is published as a
 *   component leaf.
 * - The action row's own `docked.action.<hover|focus|pressed>.*` rows are
 *   CONSUMED: the actions stay the library's text Buttons (one renderer), and
 *   the row mounts one nested theme scope whose `comp.button.text.<state>.*`
 *   values ARE these rows (../button/action-theme.ts), so the Button's state
 *   machine paints the sheet's values. The set has no rest label row, so the
 *   rest color/typography stay the Button's own.
 * - Transcribed-not-applied (see ./tokens.ts "Unconsumed rows"):
 *   `docked.focus.indicator.*` (the sheet owns no focusable stop — the
 *   close IconButton and the action Buttons draw their own focus styles),
 *   and `detached.container.shape` (no detached configuration in the API).
 *
 * ── Variants ─────────────────────────────────────────────────────────────
 * - "standard" (inline dock): gated by `open` (default true), permanently
 *   in flow beside the caller's content. No scrim, no Escape, no slide.
 *   The always-present close icon calls onDismiss so the caller can hide it.
 * - "modal" (overlay dock): a 32% scrim with a sheet docked to the
 *   trailing/end edge (the hub guidelines' "usually on the right side to
 *   avoid interference with any navigational components on the left
 *   edge"), sliding in on the overlay enter timing. Scrim tap, Escape
 *   (a when:"always" keymap binding while open), and the close icon all
 *   walk Keyboard.dismiss() → onDismiss. The panel carries role="alert"
 *   (the repository's dialog role, accessibleLabel = headline) and the
 *   scrim is a labeled dismiss target.
 *
 * ── Anatomy & behavior ───────────────────────────────────────────────────
 * Header: optional leading icon slot (name or element), headline,
 * always-present close IconButton (accessibility.md: "Material requires
 * that a close affordance ... is always present"). Body: caller children
 * in an independent vertical Scroll (guidelines: side sheets scroll
 * vertically, never horizontally). Actions: the hub's optional bottom
 * action buttons, rendered as text Buttons with their own ink, hover,
 * focus and disabled semantics, left-aligned with the measurements'
 * top/bottom padding. The close action is the LAST header slot so the
 * focus order starts at the headline/close area (accessibility.md's
 * headline → close → cancel → save diagram).
 *
 * ── Approximations / evidence boundaries ─────────────────────────────────
 * - RTL mirroring is a framework gap (no direction signal reaches a
 *   component — navigation-drawer precedent); the dock assumes LTR.
 * - The hub publishes no focus-indicator thickness/offset values, so
 *   keyboard focus rides the Button/IconButton focus styles (JSON
 *   androidxDelta.focusIndicator).
 * - Geometry (width, paddings, corner radii) is token data asserted by
 *   the focused suite through the resolver and span probes; real bounds
 *   are not readable headlessly (CONVENTIONS engine ruling 3).
 *
 * Reactivity: the component body runs once per mount. `open`, `variant`,
 * the headline/actions and every component-token/system-role read live in
 * JSX expressions or the accessors they call, so live state and theme
 * switches re-resolve.
 */

import type { JSX } from 'nsh'
import type { IconName } from '../../foundation/icon'

import type { CornerToken, TypeRole } from '../../foundation/theme'
import type { SideSheetTokenContract } from './tokens'
import { cleanup, createMotion, effect, Keyboard, keymap, Scroll, signal, Text, View } from 'nsh'
import { useCompTokens } from '../../foundation/component-tokens'
import { Icon } from '../../foundation/icon'
import { MaterialThemeProvider, useMaterialTheme } from '../../foundation/material-theme'
import { createSpringFade, ENTER_OVERLAY, EXIT_OVERLAY } from '../../foundation/motion'
import { cornerRadius, withAlpha } from '../../foundation/theme'
import { Button, IconButton, textActionThemeOverrides } from '../button'
import { SIDE_SHEET_DEFAULT_WIDTH, SIDE_SHEET_TOKEN_NAME, SIDE_SHEET_TOKENS } from './tokens'

import data from './tokens.json'

export * from './tokens'

/**
 * An icon slot: a name from ./icon (sized + colored by the sheet) or a
 * caller-built element (escape hatch, owns its size and color).
 */
export type SideSheetIcon = IconName | JSX.Element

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
  /** Called by the scrim tap, Escape, or the always-present close icon. */
  onDismiss?: () => void
  /** The hub headline row (title-large, on-surface-variant). */
  headline?: string
  /** Optional leading icon in the header (a name or element). */
  leadingIcon?: SideSheetIcon
  /** Optional bottom action buttons (left-aligned, text buttons). */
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
  onHeaderLayout?: (frame: {
    origin: { x: number, y: number }
    size: { width: number, height: number }
  }) => void
  /**
   * Layout-only classes for the caller (visual overrides go through
   * `style`, which merges after the component's own styles).
   */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
}

/**
 * Typed view over the JSON data (JSON values arrive widened to string;
 * the cast documents the schema, which is ours and reviewed by tests).
 */
interface SideSheetData {
  container: {
    maxWidth: number
  }
  headline: { spaceBelow: number }
  icon: { size: number }
  padding: {
    horizontal: number
    horizontalWithIconStart: number
    betweenTopElements: number
    actionsTop: number
    actionsBottom: number
  }
  action: { typeRole: TypeRole, gap: number }
  divider: { height: number }
}

const D = data as unknown as SideSheetData

/**
 * The applied width: the requested width (default: the docked.container.width
 * token) capped at the hub's non-token 400dp max. Pure data, safe inside JSX;
 * the caller passes the token read so an override reaches the dock.
 */
export function sideSheetWidth(
  requested?: number,
  fallback = SIDE_SHEET_DEFAULT_WIDTH,
): number {
  return Math.min(requested ?? fallback, D.container.maxWidth)
}

/**
 * Renders an icon slot per the icon contract (name → sized + colored
 * Icon; element → untouched).
 */
function renderIconSlot(spec: SideSheetIcon, size: number, color: string): JSX.Element {
  return typeof spec === 'string'
    ? <Icon name={spec as IconName} size={size} color={color} />
    : spec
}

/**
 * The physical leading-corner rounding of the trailing-edge modal dock
 * (hub: `docked.modal.container.shape` = corner.large.start = 16dp on the
 * sheet's start edge). Per-corner radii per CONVENTIONS engine ruling 4; LTR
 * assumed (JSON behavior.rtl).
 */
function leadingShape(
  shape: CornerToken,
  minSide: number,
): { borderTopLeftRadius: number, borderBottomLeftRadius: number } {
  const r = cornerRadius(shape, minSide)
  return { borderTopLeftRadius: r, borderBottomLeftRadius: r }
}

/**
 * The width-stable dock shell shared by both variants. `modal` selects
 * the modal container rows + leading-corner shape.
 */
function SideSheetDock(props: SideSheetProps & { modal: boolean, children?: JSX.Element }) {
  const tokens = useCompTokens<SideSheetTokenContract>(SIDE_SHEET_TOKEN_NAME, SIDE_SHEET_TOKENS)
  return (
    <View
      role={props.modal ? 'alert' : 'none'}
      accessibilityLabel={props.modal
        ? (props.headline ?? 'Side sheet')
        : undefined}
      testID={props.testID}
      class={props.class}
      style={[
        {
          // docked.container.{width,height}; the token width is the default
          // the caller's `width` prop overrides (both capped at 400dp).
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
                tokens.docked.modal.container.shape(),
                tokens.docked.container.width(),
              )
            : {
                borderRadius: cornerRadius(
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

/** The header + scrollable body + bottom actions shared by both variants. */
function SideSheetContent(props: SideSheetProps) {
  const tokens = useCompTokens<SideSheetTokenContract>(SIDE_SHEET_TOKEN_NAME, SIDE_SHEET_TOKENS)
  return (
    <>
      {/* The header must read props.leadingIcon INSIDE JSX: a body-level
          `const hasIcon = ...` freezes on the first render (component
          bodies run once), so a live undefined→icon→undefined toggle would
          neither add/remove the slot nor re-resolve the 16/24 start pad. */}
      <View
        style={{
          paddingLeft:
            props.leadingIcon != null
              ? D.padding.horizontalWithIconStart
              : D.padding.horizontal,
          paddingRight: 8,
          paddingTop: 8,
        }}
      >
        <View
          onLayout={props.onHeaderLayout}
          style={{
            alignSelf: 'stretch',
            flexDirection: 'row',
            alignItems: 'center',
            columnGap: 8,
          }}
        >
          {props.leadingIcon != null
            ? (
                <View
                  testID={props.testID
                    ? `${props.testID}-icon`
                    : undefined}
                  style={{
                    width: D.icon.size,
                    height: D.icon.size,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {/* The hub publishes NO icon row: this is the recorded
                  engineering default (on-surface-variant), still read from
                  the theme scope so a caller override applies. */}
                  {/* The leaf is AnimatedColor for the Text/background channels; the Icon
                  paints through its Canvas (a static color slot), hence the cast. */}
                  {renderIconSlot(props.leadingIcon, D.icon.size, tokens.docked.headline.color() as string)}
                </View>
              )
            : null}
          {props.headline != null
            ? (
                <View
                  testID={props.testID
                    ? `${props.testID}-headline`
                    : undefined}
                  style={{ flex: 1, minWidth: 0, paddingBottom: D.headline.spaceBelow }}
                >
                  <Text
                    numberOfLines={1}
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
            variant="standard"
            size="sm"
            icon={<Icon name="close" size={24} color={tokens.docked.headline.color() as string} />}
            accessibilityLabel="Close side sheet"
            onPress={() => {
              Keyboard.dismiss()
              props.onDismiss?.()
            }}
            testID={props.testID
              ? `${props.testID}-close`
              : undefined}
          />
        </View>
      </View>
      <Scroll style={{ flex: 1 }}>
        <View
          style={{
            paddingLeft: D.padding.horizontal,
            paddingRight: D.padding.horizontal,
            paddingTop: D.padding.betweenTopElements,
            paddingBottom: D.padding.betweenTopElements,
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
                height: D.divider.height,
                backgroundColor: tokens.docked.divider.color(),
              }}
            />
          )
        : null}
      {props.actions && props.actions.length > 0
        ? (
      // The docked set's OWN action rows
      // (md.comp.sheet.side.docked.action.<state>.*) projected into the
      // nested scope the hosted text Buttons resolve in — the dialog's
      // mechanism (../button/action-theme.ts). The hub publishes no REST
      // label row for this set, so `label` is omitted: the Button's text
      // variant color stays at rest, and only the interaction rows (label
      // color + state-layer color/opacity) are the sheet's.
            <MaterialThemeProvider
              overrides={textActionThemeOverrides({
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
              })}
            >
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  columnGap: D.action.gap,
                  paddingLeft: D.padding.horizontal,
                  paddingRight: D.padding.horizontal,
                  paddingTop: D.padding.actionsTop,
                  paddingBottom: D.padding.actionsBottom,
                }}
              >
                {props.actions.map((action, i) => (
                  <Button
                    variant="text"
                    size="sm"
                    label={action.label}
                    disabled={action.disabled}
                    onPress={action.onPress}
                    testID={props.testID
                      ? `${props.testID}-action-${i}`
                      : undefined}
                  />
                ))}
              </View>
            </MaterialThemeProvider>
          )
        : null}
    </>
  )
}

/**
 * The modal overlay: 32% scrim + the sheet docked to the trailing edge,
 * mounted fresh per open so the entrance replays. Mirrors the drawer's
 * exit bookkeeping (seq-guarded unmount; a re-open mid-exit replays).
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
    enter: panelEnter(w()),
  })

  // Escape: same path as the scrim tap. when:"always" keeps it alive while
  // a focused input holds the keyboard (dialog/drawer precedent).
  effect(() => {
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

  // Exit bookkeeping (dialog/drawer precedent): `exiting` marks an exit in
  // flight (a re-open replays the entrance); `seq` invalidates stale exits
  // so only the LATEST exit may report the unmount.
  let exiting = false
  const seq = { n: 0 }
  effect(() => {
    if (open()) {
      seq.n++
      scrim.fadeIn()
      if (exiting) {
        exiting = false
        void panel.play(panelEnter(w()))
      }
      return
    }
    exiting = true
    const s = seq.n
    void (async () => {
      const from = await panel.translateX.getValue()
      await Promise.all([
        panel.play(panelExit(w(), from)),
        scrim.fadeOut(),
      ])
      if (s === seq.n && !open())
        props.onExited()
    })()
  })

  return (
    <>
      <View
        role="button"
        accessibilityLabel="Dismiss side sheet"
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
            // docked.modal.scrim.{color,opacity} — the androidx ScrimDefaults
            // extension composed at read time (no hub scrim row exists).
            backgroundColor: withAlpha(
              tokens.docked.modal.scrim.color(),
              tokens.docked.modal.scrim.opacity(),
            ),
          },
          scrim.style,
        ]}
        onPress={() => {
          Keyboard.dismiss()
          props.onDismiss?.()
        }}
      />
      <View
        style={[
          {
            position: 'absolute',
            right: 0,
            top: 0,
            bottom: 0,
            zIndex: 50,
          },
          panel.style,
        ]}
      >
        <SideSheetDock {...props} modal>
          <SideSheetContent {...props} />
        </SideSheetDock>
      </View>
    </>
  )
}

/**
 * Off-screen park for the modal sheet: its full width past the trailing
 * edge (the sheet slides in from the right).
 */
const offscreen = (width: number) => width

function panelEnter(width: number): import('nsh').MotionSpec {
  return {
    duration: ENTER_OVERLAY.duration,
    easing: ENTER_OVERLAY.easing,
    keyframes: {
      translateX: [
        offscreen(width),
        0,
      ],
    },
  }
}

function panelExit(width: number, from = 0): import('nsh').MotionSpec {
  return {
    duration: EXIT_OVERLAY.duration,
    easing: EXIT_OVERLAY.easing,
    keyframes: {
      translateX: [
        from,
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
