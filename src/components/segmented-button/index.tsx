/**
 * MD3 Expressive segmented buttons for nsh, rebuilt on the token-data
 * architecture (L1 component tokens ./segmented-button/tokens.ts +
 * ./tokens.json's non-color columns + sys.json → L2
 * ../../foundation/theme.ts → this renderer; ../button/index.tsx is the reference
 * implementation this follows).
 *
 * ── Where every value comes from (segmented-button.json cites sources)
 * ──────────────────────────────────────────────────────────────────────
 * - The hub ships ONE token set, md.comp.outlined-segmented-button, and
 *   marks the component "no longer recommended" (→ connected button
 *   group, rebuilt separately in its own wave). This set is the active
 *   design data; the deprecation status is recorded, not applied.
 * - Size: the hub's only container height is 40dp, and that is the
 *   component's height. It uses label-large text, an 18dp icon token,
 *   corner-full shape, 12dp leading/trailing space (hub minimum + androidx
 *   ContentPadding; the legacy 16px is superseded) and an 8dp icon-label
 *   space.
 * - Colors: COMPONENT TOKENS (md.comp.outlinedSegmentedButton.*) in
 *   ./segmented-button/tokens.ts — the selected container is
 *   secondary-container with on-secondary-container label/icon; UNSELECTED
 *   containers are transparent (no unselected container token; androidx draws
 *   Color.Transparent) — the legacy group's surface fill is dropped (recorded
 *   deviation). The outline row at 1dp forms the group border and the
 *   per-segment border (androidx's per-segment-border overlap derivation; the
 *   hub has no divider row).
 * - Disabled: content (labels, named icons, the check) on-surface @0.38;
 *   the SELECTED container keeps its secondary-container fill at full
 *   opacity (androidx — the hub has no disabled container row); the
 *   outline reads on-surface @0.12, projected onto the shared group
 *   border (all segments disabled) and each segment's own divider (that
 *   segment disabled). The legacy whole-segment 38% fade is replaced by
 *   these token rows; element icons (caller-owned color) still fade at
 *   the disabled content opacity (the `contentOpacity` leaf) to keep the
 *   legacy look.
 * - State layers: each interaction row carries its own state-layer COLOR
 *   (unselected on-surface, selected on-secondary-container) and opacity
 *   (md.sys.state.<state>.state-layer-opacity; the hub's pressed token cites
 *   the FOCUS opacity — numerically equal at 0.1). The per-state label-text
 *   and icon colors are selected by the live interaction signals (their
 *   defaults equal the rest colors by spec; a theme override proves the row
 *   is read). The focus-indicator rows
 *   (`focus.indicator.*`) are wired through `focusRingStyle`: the pinned sys
 *   thickness/offset are null, so no ring is drawn until a theme assigns them.
 *   The source deltas (hub wins, androidx deltas recorded) live in
 *   ./segmented-button/tokens.ts's header.
 *
 * ── Single press-feedback strategy (same as Button) ───────────────────
 * EACH SEGMENT is its own press host: Android draws the native
 * `android.ripple` (the segment's state-layer color at the pressed
 * alpha), every other platform renders the ported ./ripple ink, clipped
 * by the segment's own frame (overflow hidden) and the group's rounded
 * corners (root overflow hidden). Hover/focus are flat state-layer
 * blends on the segment itself — state-layer overlay children are
 * banned (CONVENTIONS.md), so activeStyle carries nothing (this token
 * set defines no pressed shape, unlike buttons).
 *
 * ── Selection semantics (unchanged from the legacy build) ─────────────
 * Single-select groups keep one id selected (pressing selects it, like
 * a radio group); `multiple` toggles ids in the `value` array;
 * `onChange` receives the next array. Disabled segments swallow presses
 * and show the disabled tokens. Each segment reports
 * `accessibilityState.selected` (aria-pressed semantics; the hub's
 * radiogroup/checkbox role guidance is recorded in the JSON's
 * behavior.a11yRoles, not applied — API compatibility).
 *
 * ── Check motion (radio.tsx dot precedent, unchanged) ─────────────────
 * The selected segment's check is resident — it springs in (scale +
 * opacity, SPRING_FAST_EFFECTS, ./motion "selection pops") when the
 * segment selects and fades out over EXIT_OVERLAY when it deselects
 * (the §338 exit pairing). With a leading `icon` the two share one slot
 * (the icon keeps its old hard swap while selected); without one the
 * check occupies its slot only while selected. Values start from the
 * mount state, so a group mounted with a selection doesn't play the
 * entrance.
 *
 * ── Icon contract (Button precedent) ──────────────────────────────────
 * A segment's `icon` accepts an icon NAME (rendered at the 18dp icon
 * token, colored on-surface unselected / the disabled content color) or
 * a JSX element (escape hatch: caller owns size and color; the legacy
 * element-only contract keeps working).
 *
 * Reactivity note: nsh re-evaluates JSX EXPRESSIONS, not component
 * bodies (bodies run once per mount) — every token/props read sits
 * inside a JSX expression or behind a computed; the per-segment state
 * lives in accessor closures inside the Each row (rows persist across
 * selection changes, so each row's ripple instance and the check's
 * animated values persist with it).
 */

import type { JSX, ViewStyle } from 'nsh'
import type { AnimatedColor, ComponentTokenTree } from '../../foundation/component-tokens'

import type { IconName } from '../../foundation/icon'
import type { SegmentedButtonTokenContract } from './tokens'
import { createAnimatedValue, effect, platform, signal, Text, View } from 'nsh'
import { useCompTokens } from '../../foundation/component-tokens'
import { Icon } from '../../foundation/icon'
import { useMaterialTheme } from '../../foundation/material-theme'
import { EXIT_OVERLAY, springPresetFrom } from '../../foundation/motion'
import { createRipple } from '../../foundation/ripple'
import {
  hitSlopForTarget,
  springFrom,
  springTransition,
  stateLayerBackground,
  withAlpha,
} from '../../foundation/theme'
import {
  SEGMENTED_BUTTON_TOKENS,

} from './tokens'
import data from './tokens.json'

export * from './tokens'

/**
 * An icon slot: a name from ./icon (sized + colored by the component)
 * or a caller-built element (caller owns size and color).
 */
export type SegmentedButtonIcon = IconName | JSX.Element

export interface SegmentedButtonOption {
  id: string
  label?: string
  /**
   * Leading icon: a name (recommended — colored per the selection and
   * disabled states) or an element (caller owns its color). Replaced by
   * the selection check while selected.
   */
  icon?: SegmentedButtonIcon
  /** This segment ignores presses and shows the disabled tokens. */
  disabled?: boolean
}

export interface SegmentedButtonProps {
  /** The segments, in order. */
  options: SegmentedButtonOption[]
  /** Selected ids (one of them for single-select, any set with `multiple`). */
  value: string[]
  /** Allow several selected segments at once (default: pick exactly one). */
  multiple?: boolean
  /** Called with the next selection after a press. */
  onChange?: (next: string[]) => void
  /** Extra classes, merged after the component's own (can override). */
  class?: string
  /** Extra style, merged over the component's own. */
  style?: any
  /** Test id of the group; each segment gets `<testID>-<id>`. */
  testID?: string
}

/**
 * Typed view over the JSON data (JSON values arrive widened to string; the
 * cast documents the schema, which is ours and reviewed by tests). The COLOR
 * tables are component tokens (./segmented-button/tokens.ts) — the JSON
 * carries only sizes, shapes, behavior and motion.
 */
interface SizeData {
  leadingSpace: number
  trailingSpace: number
  iconLabelSpace: number
}
const SIZE = data.container as unknown as SizeData

/**
 * Android gets its pressed feedback from the native ripple (see the
 * header); other platforms render the ink.
 */
const IS_ANDROID = platform.os === 'android'

/**
 * One interaction row as the renderer consumes it: the state layer's color
 * plus the opacity the hub keeps on the sys row.
 */
export interface SegmentedButtonLayer {
  color: string
  opacity: number
}

/**
 * The resolved colors of one segment for a selection/disabled state, read
 * from the component token tree (`md.comp.outlinedSegmentedButton.*`) — null
 * container = transparent.
 *
 * This is the SAME resolver the component runs and the same paths a theme's
 * `useTheme().comp.outlinedSegmentedButton.*` reads, so a caller cannot
 * observe a different value than the one painted. `tokens` is REQUIRED (a
 * context read belongs in a component body, not a parameter default) — the
 * component passes the tree it bound in its body. Pure data: call it inside
 * JSX/computed when it must be reactive (each token read is tracked).
 *
 * `outline` is the border color for that segment (the disabled row composes
 * its color with its own `.opacity`). `labelOpacity`/`iconOpacity` are the
 * disabled leaves; element icons fade at `iconOpacity`, while the token
 * colors are composed here with `withAlpha` (the hub keeps color and opacity
 * as separate rows). The per-state label-text / icon colors are selected by
 * `interaction` (the renderer tracks hover/focus/press with signals); their
 * defaults equal the resting row, so only a theme override proves the live
 * row is read.
 *
 * Exported because the headless tests can only read TEXT spans (spanStyle):
 * the fixture binds probe Texts to this same resolver — the CDP probe is the
 * visual cross-check.
 */
/**
 * The live interaction whose label/icon rows paint (hub names
 * `hovered`/`focused`/`pressed`).
 */
export type SegmentedButtonInteraction = 'rest' | 'hover' | 'focus' | 'pressed'

export function segmentedButtonColors(
  state: {
    selected?: boolean
    disabled?: boolean
    interaction?: SegmentedButtonInteraction
  },
  tokens: ComponentTokenTree<SegmentedButtonTokenContract>,
): {
  container: string | null
  labelText: string
  icon: string
  /**
   * The per-segment `borderLeftColor` is a STATIC style channel, so the
   * resolver reports the outline's static color; the group border reads the
   * animated node directly (`groupOutlineColor`).
   */
  outline: string
  labelOpacity: number
  iconOpacity: number
  hover: SegmentedButtonLayer
  focus: SegmentedButtonLayer
  pressed: SegmentedButtonLayer
} {
  const enabled = state.selected ? tokens.selected : tokens.unselected
  const layers = (row: typeof enabled) => ({
    hover: {
      color: row.hover.stateLayer.color(),
      opacity: tokens.hover.stateLayer.opacity(),
    },
    focus: {
      color: row.focus.stateLayer.color(),
      opacity: tokens.focus.stateLayer.opacity(),
    },
    pressed: {
      color: row.pressed.stateLayer.color(),
      opacity: tokens.pressed.stateLayer.opacity(),
    },
  })
  const disabledOutline = () =>
    withAlpha(tokens.disabled.outline.color(), tokens.disabled.outline.opacity())
  if (state.disabled) {
    return {
      // androidx DisabledActiveContainerColor: selected keeps its fill,
      // unselected stays transparent (the hub has no disabled container row).
      container: state.selected
        ? tokens.disabled.container.color()
        : null,
      labelText: withAlpha(tokens.disabled.labelText.color(), tokens.disabled.labelText.opacity()),
      icon: withAlpha(tokens.disabled.icon.color(), tokens.disabled.icon.opacity()),
      outline: disabledOutline(),
      labelOpacity: tokens.disabled.labelText.opacity(),
      iconOpacity: tokens.disabled.icon.opacity(),
      // Unused while disabled (the engine skips hover/focus/active); reported
      // for completeness.
      ...layers(enabled),
    }
  }
  const interaction = state.interaction ?? 'rest'
  const contentRow = interaction === 'rest'
    ? enabled
    : enabled[interaction]
  return {
    container: enabled.container.color(),
    labelText: contentRow.labelText.color(),
    icon: contentRow.icon.color(),
    outline: tokens.outline.color() as string,
    labelOpacity: 1,
    iconOpacity: 1,
    ...layers(enabled),
  }
}

/**
 * Renders an icon slot per the icon contract (name → sized + colored Icon;
 * element → untouched).
 */
function renderIconSlot(
  spec: SegmentedButtonIcon | undefined,
  size: number,
  color: string,
): JSX.Element | null {
  if (spec === undefined)
    return null
  return typeof spec === 'string'
    ? <Icon name={spec as IconName} size={size} color={color} />
    : spec
}

/**
 * The group outline: the outline row while any segment is enabled; the
 * disabled row (on-surface @0.12) when ALL are — the shared border projects
 * the per-segment token (see ./segmented-button/tokens.ts's projection note).
 */
function groupOutlineColor(
  allDisabled: boolean,
  tokens: ComponentTokenTree<SegmentedButtonTokenContract>,
): AnimatedColor {
  return allDisabled
    ? withAlpha(tokens.disabled.outline.color(), tokens.disabled.outline.opacity())
    : tokens.outline.color()
}

/**
 * The hub's `focus.indicator.*` ring as an nsh OUTLINE (the native channel for
 * a line outside the border — the Switch precedent). The pinned snapshots
 * publish no numeric thickness/offset, so the sys rows read null and no ring
 * is drawn; a theme that assigns them gets a real ring here.
 */
export function segmentedButtonFocusIndicator(
  tokens: ComponentTokenTree<SegmentedButtonTokenContract>,
): ViewStyle {
  const thickness = tokens.focus.indicator.thickness()
  const offset = tokens.focus.indicator.outline.offset()
  if (thickness === null || offset === null)
    return {}
  return {
    outlineWidth: thickness,
    outlineColor: tokens.focus.indicator.color(),
    outlineOffset: offset,
    outlineStyle: 'solid',
  }
}

/**
 * A segment's leading slot: the selection check is resident (radio.tsx
 * dot precedent) — scale + opacity spring in when the segment selects
 * (SPRING_FAST_EFFECTS — ./motion "selection pops") and fade out over
 * EXIT_OVERLAY when it deselects (§338 exit pairing). Rendered once per
 * segment row (Each rows persist across selection changes), with values
 * started from the mount state so a group mounted selected doesn't play
 * the entrance (animation.md §Animated values). With a leading `icon`
 * the two share one slot — the icon keeps its hard swap (unmounts while
 * selected, exactly the old ternary) while the absolute check layer
 * springs in over it; the slot keeps the icon token's metrics (18dp), so
 * resting widths match the old check-or-icon ternary. Without an `icon`
 * the check occupies its slot only while selected, exactly as before
 * (its entrance still plays there — the layer mounts reading the 0
 * value, then the effect springs it). A disabled element icon fades at
 * the content opacity (it owns its color); named icons arrive
 * pre-colored.
 */
function SegmentLead(props: {
  selected: boolean
  iconSize: number
  icon?: JSX.Element | null
  checkColor: string
  disabled: boolean
  disabledOpacity: number
}) {
  const md = useMaterialTheme()
  const checkScale = createAnimatedValue(props.selected ? 1 : 0)
  const checkOpacity = createAnimatedValue(props.selected ? 1 : 0)
  effect(() => {
    if (props.selected) {
      checkScale.spring(1, springPresetFrom(md, 'fastEffects'))
      checkOpacity.spring(1, springPresetFrom(md, 'fastEffects'))
    }
    else {
      checkScale.timing(0, EXIT_OVERLAY)
      checkOpacity.timing(0, EXIT_OVERLAY)
    }
  })
  return props.icon
    ? (
        <View
          style={{
            position: 'relative',
            minWidth: props.iconSize,
            minHeight: props.iconSize,
            flexShrink: 0,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <If when={!props.selected}>
            {props.disabled
              ? (
                  <View style={{ opacity: props.disabledOpacity }}>{props.icon}</View>
                )
              : (
                  props.icon
                )}
          </If>
          <View
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: checkOpacity,
              transform: [
                { scale: checkScale },
              ],
            }}
          >
            <Icon name="check" size={props.iconSize} color={props.checkColor} />
          </View>
        </View>
      )
    : (
        <If when={props.selected}>
          <View style={{
            opacity: checkOpacity,
            transform: [
              { scale: checkScale },
            ],
          }}
          >
            <Icon name="check" size={props.iconSize} color={props.checkColor} />
          </View>
        </If>
      )
}

/** A connected group of selectable segments (single- or multi-select). */
export function SegmentedButton(props: SegmentedButtonProps) {
  /**
   * The Segmented Button's own component tokens
   * (md.comp.outlinedSegmentedButton.*), bound to the nearest theme. Bound
   * here, in the body, because a context lookup happens once; this is also why
   * an UNREGISTERED segmented button still renders: the defaults live in the
   * component's definition, not in the app's theme.
   */
  const tokens = useCompTokens<SegmentedButtonTokenContract>(
    'outlinedSegmentedButton',
    SEGMENTED_BUTTON_TOKENS,
  )
  const md = useMaterialTheme()

  // The hub publishes ONE container geometry (40dp) at the ROOT row; the JSON
  // keeps only the Measurements-table spaces.

  /**
   * The symmetric hitSlop would push a segment's touch target into its
   * neighbors (the group is connected), so the 48dp target is lifted
   * VERTICALLY only (the 40dp container gains 4pt top/bottom).
   */
  const verticalSlop = (height: number): { top: number, bottom: number } | undefined => {
    const v = hitSlopForTarget(height, height)
    return v === undefined
      ? undefined
      : { top: v, bottom: v }
  }

  return (
    <View
      testID={props.testID}
      class={props.class}
      style={[
        {
          flexDirection: 'row',
          alignItems: 'stretch',
          alignSelf: 'flex-start',
          // Clips the end segments' ink at the pill's rounded corners.
          overflow: 'hidden',
          borderRadius: tokens.container.shape(),
          borderWidth: tokens.outline.width(),
          borderColor: groupOutlineColor(
            props.options.every(o => o.disabled === true),
            tokens,
          ),
          // No group fill: unselected containers are transparent per the
          // token set (see ./segmented-button/tokens.ts's unselected note).
        },
        props.style,
      ]}
    >
      <Each of={props.options} key={o => o.id}>
        {(o, index) => {
          // Per-row state — runs once per row; rows persist across
          // selection changes, so the ripple instance and the segment's
          // accessor closures live for the row's lifetime.
          const ripple = createRipple()
          const segDisabled = () => o().disabled === true
          const segSelected = () => props.value.includes(o().id)
          /** The live interaction for the per-state label/icon rows. */
          const hovered = signal(false)
          const focused = signal(false)
          const pressed = signal(false)
          const interaction = (): SegmentedButtonInteraction =>
            segDisabled()
              ? 'rest'
              : pressed()
                ? 'pressed'
                : focused()
                  ? 'focus'
                  : hovered()
                    ? 'hover'
                    : 'rest'
          const colors = () =>
            segmentedButtonColors(
              {
                selected: segSelected(),
                disabled: segDisabled(),
                interaction: interaction(),
              },
              tokens,
            )
          /**
           * The flat state-layer composite for one interaction row
           * (theme helper: the selected segment's opaque container gets a
           * pre-blended background, the transparent unselected one a
           * semi-transparent layer color over the parent).
           */
          const layered = (layer: SegmentedButtonLayer): string =>
            stateLayerBackground(colors().container, layer.color, layer.opacity)

          return (
            <View
              role="button"
              disabled={segDisabled()}
              accessibilityState={{
                selected: segSelected(),
              }}
              testID={props.testID
                ? `${props.testID}-${o().id}`
                : o().id}
              hitSlop={verticalSlop(tokens.container.height())}
              onPress={() => {
                if (segDisabled())
                  return
                const id = o().id
                if (props.multiple) {
                  const current = props.value
                  props.onChange?.(
                    current.includes(id)
                      ? current.filter(v => v !== id)
                      : [...current, id],
                  )
                }
                else {
                  props.onChange?.([id])
                }
              }}
              onTouchStart={(e) => {
                if (!segDisabled())
                  ripple.touchProps.onTouchStart(e)
              }}
              onHoverMove={ripple.touchProps.onHoverMove}
              onHoverIn={() => {
                if (!segDisabled())
                  hovered.set(true)
              }}
              onHoverOut={() => {
                hovered.set(false)
                ripple.touchProps.onHoverOut()
              }}
              onFocus={() => {
                if (!segDisabled())
                  focused.set(true)
              }}
              onBlur={() => focused.set(false)}
              onPressDown={() => {
                if (segDisabled())
                  return
                pressed.set(true)
                ripple.touchProps.onPressDown()
              }}
              onPressUp={() => {
                pressed.set(false)
                ripple.touchProps.onPressUp()
              }}
              onLayout={ripple.touchProps.onLayout}
              android={{
                ripple: {
                  color: withAlpha(colors().pressed.color, colors().pressed.opacity),
                  foreground: true,
                },
              }}
              style={[
                {
                  height: tokens.container.height(),
                  paddingLeft: SIZE.leadingSpace,
                  paddingRight: SIZE.trailingSpace,
                  columnGap: SIZE.iconLabelSpace,
                  minWidth: data.behavior.minSegmentWidth,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  // The 1dp inter-segment border (the left segment's own
                  // border piece; none on the first). androidx draws each
                  // segment's own outline border and overlaps them; the hub has
                  // no divider row.
                  borderLeftWidth: index() > 0
                    ? tokens.outline.width()
                    : 0,
                  borderLeftColor: colors().outline,
                  backgroundColor: colors().container ?? undefined,
                  transitionProperty: 'backgroundColor',
                  ...springTransition(springFrom(md, 'fastEffects')),
                  // Clips this segment's ink to its own (rectangular)
                  // frame; the group's corners clip the ends.
                  overflow: 'hidden',
                },
              ]}
              hoverStyle={{
                backgroundColor: layered(colors().hover),
              }}
              focusStyle={{
                backgroundColor: layered(colors().focus),
                ...segmentedButtonFocusIndicator(tokens),
              }}
            >
              {/* The pressed ink (non-Android): clipped by this segment's
                  own frame; color = the segment's state-layer color,
                  selection-aware. */}
              {IS_ANDROID
                ? null
                : ripple.ink(colors().pressed.color)}
              <SegmentLead
                selected={segSelected()}
                iconSize={tokens.withIcon.icon.size()}
                icon={renderIconSlot(
                  o().icon,
                  tokens.withIcon.icon.size(),
                  colors().icon,
                )}
                checkColor={colors().icon}
                disabled={segDisabled()}
                disabledOpacity={colors().iconOpacity}
              />
              {o().label != null
                ? (
                    <Text style={[
                      tokens.labelText.type(),
                      { color: colors().labelText },
                    ]}
                    >
                      {o().label}
                    </Text>
                  )
                : null}
            </View>
          )
        }}
      </Each>
    </View>
  )
}
