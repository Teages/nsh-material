/**
 * The joined text fields: outlined fields edge-to-edge as one control with a coordinated border
 * state, each field keeping its own label, input and caret.
 *
 * References:
 * - .agents/skills/material-design/references/components/text-fields/{specs,guidelines}.md
 * - .agents/skills/material-implementation/source/androidx-material3/OutlinedTextField.kt
 */

import type { ConnectedEdge, ConnectedTextFieldsProps, TextFieldColorState } from './types'

import { signal, View } from 'nsh'
import { TextField } from './text-field'

/**
 * Joins outlined fields into one control: each keeps its Canvas border and squares its seam
 * corners, and every field that is not first omits its left edge, so each seam carries the one
 * divider line its left-hand neighbour strokes (`seamEdges`) whatever the border's width; the group
 * coordinates the BORDER state only — labels, inputs and carets stay per-field. Disabled is
 * coordinated (and the border dimmed) only when every field is disabled.
 */
export function ConnectedTextFields(props: ConnectedTextFieldsProps) {
  const focusCount = signal(0)
  // Read once, as the composition's declaration: re-reading the array in the children list would
  // rebuild every field when a getter inside it re-evaluated, dropping the input that holds the
  // keyboard focus mid-edit. A live field carries its own getter, which the spread keeps.
  const fields = props.fields
  // The ring's state stays live (a caller flipping error/disabled restyles it) and feeds the draw
  // bindings, never the children list.
  const outlineState = (): TextFieldColorState => ({
    focused: focusCount() > 0,
    error: props.fields.some(f => f.error === true),
    disabled: props.fields.every(f => f.disabled === true),
  })
  return (
    <View
      testID={props.testID}
      class={props.class}
      style={[
        { flexDirection: 'row', alignItems: 'stretch' },
        props.style,
      ]}
    >
      {fields.map((field, i) => {
        const count = fields.length
        const edge: ConnectedEdge | undefined
          = count <= 1
            ? undefined
            : i === 0
              ? 'start'
              : i === count - 1
                ? 'end'
                : 'middle'
        return (
          <TextField
            {...field}
            variant="outlined"
            supportingText={undefined}
            maxChars={undefined}
            connected={edge}
            outlineState={outlineState()}
            onFocusChange={next => focusCount.set(focusCount() + (next
              ? 1
              : -1))}
            style={[
              { flex: 1 },
              field.style,
            ]}
          />
        )
      })}
    </View>
  )
}
