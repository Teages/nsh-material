/**
 * The scroll field's host: the one `adjustable` element with its a11y surface, its focus/hover state
 * layers, its focus ring, the pressed ink and the row stack the wheel mounts around its position —
 * or, in `input` mode, the paired text entry in the same container (the spec's active field).
 *
 * References:
 * - .agents/skills/material-implementation/source/androidx-material3/ScrollField.kt
 * - .agents/skills/material-implementation/source/androidx-material3/Ripple.kt
 * - .agents/skills/material-design/references/components/scroll-fields/specs.md (§States, §Anatomy)
 */

import type { ViewStyle } from 'nsh'
import type { ScrollFieldGesture } from './gesture'
import type { ScrollFieldInput } from './input'
import type { ScrollFieldSteppers } from './keys'
import type { ScrollFieldModel } from './model'
import type { ScrollFieldWheel } from './wheel'

import { View } from 'nsh'
import { Input } from 'nsh/base'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { typeStyleFrom } from '../../foundation/token/read'
import { scrollFieldValueText } from './a11y'
import { scrollFieldActiveStyle, scrollFieldFill, scrollFieldStateFill } from './data'
import { DRAG_SLOP } from './gesture'
import { scrollFieldRowWindow } from './layout'
import { renderScrollFieldRow } from './row'

const INPUT_TYPE_ROLE = 'displayLarge'
const INPUT_TYPE_SET = 'emphasized'

export function ScrollFieldField(props: {
  model: ScrollFieldModel
  gesture: ScrollFieldGesture
  wheel: ScrollFieldWheel
  steppers: ScrollFieldSteppers
  input: ScrollFieldInput
}) {
  const md = useMaterialTheme()
  const m = props.model
  const g = props.gesture
  const p = m.props
  /** The paired text entry shows instead of the wheel (the caller's mode, or the field's own). */
  const inputMode = () => m.mode() === 'input'
  /** The state the container's fill resolves for (press rides the ripple, not the layer). */
  const state = () => ({
    enabled: m.enabled(),
    focused: m.focused(),
    hovered: m.hovered(),
  })
  const fill = () => scrollFieldFill(m.overrides(), m.colors(), md, state())
  /** A hover/focus surface: the resting fill under one state layer. */
  const stateFill = (interaction: 'focus' | 'hover') =>
    scrollFieldStateFill(m.overrides(), m.colors(), md, m.enabled(), interaction)
  /** The active field's frame: the spec's `active.container.outline`, value and caret rows. */
  const active = () => scrollFieldActiveStyle(m.tokens, m.enabled())
  /** The keyboard's ring: `focused.indicator`, its thickness drawn `outer-offset` outside the box. */
  const focusRing = (): ViewStyle => {
    const indicator = m.tokens.focus.indicator()
    if (indicator.thickness === null || indicator.thickness <= 0)
      return {}
    return {
      outlineWidth: indicator.thickness,
      outlineStyle: 'solid',
      outlineColor: indicator.color,
      outlineOffset: indicator.outerOffset ?? 0,
    }
  }
  /** The entry's type: the selected row's, as the active value it edits. */
  const inputStyle = () => {
    const frame = active()
    return {
      width: '100%' as const,
      backgroundColor: 'transparent',
      textAlign: 'center' as const,
      ...typeStyleFrom(
        md,
        p.selectedTypeRole ?? INPUT_TYPE_ROLE,
        p.selectedTypeSet ?? INPUT_TYPE_SET,
      ),
      color: frame.valueColor,
      caretColor: frame.caretColor,
    }
  }

  return (
    <View
      ref={(node) => {
        m.fieldNode.node = node
      }}
      role={inputMode()
        ? undefined
        : 'adjustable'}
      disabled={p.disabled}
      // TODO(nsh): non-pressable views miss Tab focus — remove when adjustable views are keyboard focusable by default.
      focusable={!inputMode() && m.enabled()}
      // In `input` mode the entry inside is the one named, focusable element: the box around it
      // is the press target that focuses it, not a Tab stop or an element of its own.
      accessible={inputMode()
        ? false
        : undefined}
      onPress={inputMode() && m.enabled()
        ? () => m.inputNode.node?.focus()
        : undefined}
      accessibilityLabel={inputMode()
        ? undefined
        : p.accessibilityLabel}
      // TODO(nsh): one spoken value must carry both label and position — remove
      // when the bridges announce the option and numeric range separately.
      accessibilityValue={inputMode()
        ? undefined
        : {
            min: 0,
            max: m.count() - 1,
            now: m.index(),
            text: p.formatValueText
              ? p.formatValueText(m.index(), m.count(), m.labelAt(m.index()))
              : scrollFieldValueText(m.labelAt(m.index()), m.index(), m.count()),
          }}
      // Increment and decrement adapt Compose’s setProgress to nsh adjustable actions.
      accessibilityActions={inputMode()
        ? undefined
        : [
            { name: 'increment' },
            { name: 'decrement' },
          ]}
      onAccessibilityAction={(e) => {
        if (p.disabled)
          return
        if (e.actionName === 'increment')
          props.steppers.step(1)
        else if (e.actionName === 'decrement')
          props.steppers.step(-1)
      }}
      testID={p.testID}
      class={p.class}
      onFocus={() => m.focused.set(true)}
      onBlur={() => {
        m.focused.set(false)
      }}
      onMouseEnter={() => {
        if (m.enabled())
          m.hovered.set(true)
      }}
      onMouseLeave={() => m.hovered.set(false)}
      // The text entry takes the touches itself; the wheel's drag has nothing to follow.
      panActivation={inputMode()
        ? undefined
        : { activeOffsetY: DRAG_SLOP, failOffsetX: 40 }}
      onStartShouldSetResponder={() => m.enabled() && !inputMode()}
      onTouchStartCapture={inputMode()
        ? undefined
        : g.onTouchStart}
      onResponderGrant={g.onResponderGrant}
      onResponderMove={g.onResponderMove}
      onResponderRelease={g.onResponderRelease}
      onResponderTerminate={g.onResponderTerminate}
      onLayout={m.ripple.touchProps.onLayout}
      hoverStyle={{
        backgroundColor: stateFill('hover'),
      }}
      // The layer follows the focus WITHIN the box: the wheel's own, or the text entry's inside it.
      focusWithinStyle={{
        backgroundColor: stateFill('focus'),
      }}
      focusVisibleStyle={focusRing()}
      style={[
        {
          width: m.boxW(),
          height: m.boxH(),
          borderRadius: m.radius(),
          backgroundColor: fill(),
          overflow: 'hidden',
        },
        inputMode()
          ? {
              // The entry sits centred in the box, framed by the spec's `active.container.outline`.
              cursor: m.enabled()
                ? 'text'
                : undefined,
              borderWidth: active().outline.width,
              borderColor: active().outline.color,
              alignItems: 'center',
              justifyContent: 'center',
            }
          : null,
        p.style,
      ]}
    >
      {m.ripple.ink({
        color: md.sys.color.onSurface(),
        opacity: md.sys.state.pressed.stateLayerOpacity(),
      })}
      {inputMode()
        ? (
            <Input
              ref={(node) => {
                m.inputNode.node = node
              }}
              value={m.inputText()}
              onChange={({ value }) => props.input.edit(value)}
              onSubmit={() => props.input.commit()}
              onFocus={() => m.inputFocused.set(true)}
              onBlur={() => {
                m.inputFocused.set(false)
                props.input.commit()
              }}
              // The entry arrives by a key press or the caller's toggle: it takes the focus, its text selected.
              autoFocus
              selectTextOnFocus
              submitBehavior="submit"
              placeholder={m.labelAt(m.index())}
              keyboardType={p.values === undefined
                ? 'number-pad'
                : 'default'}
              disabled={p.disabled}
              accessibilityLabel={p.accessibilityLabel}
              testID={p.testID !== undefined
                ? `${p.testID}-input`
                : undefined}
              style={inputStyle()}
            />
          )
        : scrollFieldRowWindow(m.displayIndex(), m.count(), m.boxH(), m.itemH(), m.looping())
            .map(row => renderScrollFieldRow({
              model: m,
              gesture: g,
              wheel: props.wheel,
              row,
              md,
            }))}
    </View>
  )
}
