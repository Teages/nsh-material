/**
 * MD3 Expressive radio button + radio group: a 20dp glyph with its state layer,
 * single-select group rows, and the labelled 48dp row.
 *
 * The family is split by layer: `types` (public props), `data` (resolvers over the token tree),
 * `geometry`/`layout` (pure value and placement math), `model` (signals + the reads they combine
 * with), `gesture` (pointer input) and one file per rendered layer (`glyph`, `control`, `row`,
 * `group-row`). This file binds the contexts, composes those layers and preserves the public surface.
 *
 * References:
 * - .agents/skills/material-design/references/components/radio-button/{specs,accessibility,guidelines}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{RadioButton.kt,ListItem.kt,
 *   tokens/RadioButtonTokens.kt}
 */

import type { RadioTokenContract } from './tokens'
import type { RadioGroupProps, RadioProps } from './types'
import { platform, View } from 'nsh'
import { rovingFocus } from '../../foundation/roving-focus'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { RadioControl } from './control'
import { createRadioGesture } from './gesture'
import { RadioGroupRow } from './group-row'
import { createRadioModel } from './model'
import { RadioRow } from './row'
import { RADIO_TOKENS } from './tokens'

export { radioColors } from './data'
export type { RadioColors, RadioColorsState } from './data'
export * from './tokens'
export type { RadioGroupOption, RadioGroupProps, RadioProps } from './types'

/** iOS: the one platform that cannot carry a labeled radiogroup (see its `label`). */
const IS_IOS = platform.os === 'ios'

/** A single radio button (see the header). */
export function Radio(props: RadioProps) {
  /** The Radio's own tokens; the defaults live in the definition. */
  const tokens = useCompTokens<RadioTokenContract>('radioButton', RADIO_TOKENS)
  const model = createRadioModel(props, tokens)
  const gesture = createRadioGesture(model)
  const label = props.label

  // The Material radio ROW (`label` given): ONE control, label inside.
  if (label) {
    return (
      <RadioRow model={model} />
    )
  }

  return (
    <RadioControl model={model} gesture={gesture} />
  )
}

/**
 * A single-select group of radios: `role="radiogroup"` with one `role="radio"` row
 * per option. Hover, focus and pressed paint the 40dp circle's state layer — a
 * ripple on the row would dye the label. ONE Tab stop (foundation/roving-focus),
 * arrows move the focus and select.
 */
export function RadioGroup(props: RadioGroupProps) {
  /** The rows read the same token tree the bare Radio does (one context lookup). */
  const tokens = useCompTokens<RadioTokenContract>('radioButton', RADIO_TOKENS)
  /**
   * PLATFORM LIMIT(nsh): the hub's Shift+Tab clause needs an entry direction nsh
   * does not expose (`focusable` is a boolean stop, no tab-index channel), so both
   * directions land on the group's one stop. Remove when nsh exposes it.
   */
  const roving = rovingFocus({
    count: () => props.options.length,
    orientation: 'vertical',
    disabled: index => props.options[index]?.disabled === true,
    initial: () => props.options.findIndex(option => option.id === props.value),
    onActivate: (index) => {
      const option = props.options[index]
      if (option !== undefined && option.disabled !== true && option.id !== props.value)
        props.onChange?.(option.id)
    },
  })
  return (
    <View
      role="radiogroup"
      accessibilityLabel={IS_IOS ? undefined : props.label}
      testID={props.testID}
      class={props.class}
      style={[
        { flexDirection: 'column' },
        props.style,
      ]}
    >
      <Each of={props.options} key={o => o.id}>
        {(o, index) => (
          <RadioGroupRow
            option={o}
            index={index}
            group={props}
            roving={roving}
            tokens={tokens}
          />
        )}
      </Each>
    </View>
  )
}
