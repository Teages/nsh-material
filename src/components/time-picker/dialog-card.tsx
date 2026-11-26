/**
 * The time dialog's card: the headline, the draft line in both clocks, either picker bound to the
 * draft, the quick-pick chips and the action row.
 *
 * References:
 * - .agents/skills/material-design/references/components/time-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {TimePicker,TimePickerDialog,ScrollField}.kt, tokens/{TimePicker,TimeInput}Tokens.kt
 */

import type { TimePickerDialogModel } from './dialog-model'

import { Text, View } from 'nsh'
import { nowTime } from '../../foundation/time'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { cornerRadiusFrom } from '../../foundation/token/read'
import { Chip } from '../chip'
import { CARD_MIN_WIDTH, CARD_PADDING } from './constants'
import { TimePickerDialogActions } from './dialog-actions'
import { TimeInput } from './input'
import { TimePicker } from './picker'

// Quick picks: unambiguous 24h labels regardless of the dialog's clock (the
// draft line renders the current clock's form). No official rows.
const QUICK_PICKS: { label: string, time: string | undefined, id: string }[] = [
  { label: 'Now', time: undefined, id: 'now' }, // resolved at press time
  { label: '09:00', time: '09:00', id: '0900' },
  { label: '12:00', time: '12:00', id: '1200' },
  { label: '18:00', time: '18:00', id: '1800' },
]

export function TimePickerDialogCard(props: { model: TimePickerDialogModel }) {
  const md = useMaterialTheme()
  const m = props.model
  return (
    <View
      testID={m.props.testID}
      role="group"
      accessibilityLabel={m.props.headline ?? 'Select time'}
      focusable={false}
      class={m.props.class}
      style={[
        {
          alignSelf: 'center',
          minWidth: CARD_MIN_WIDTH,
          flexDirection: 'column',
          rowGap: 16,
          paddingTop: CARD_PADDING,
          paddingLeft: CARD_PADDING,
          paddingRight: CARD_PADDING,
          paddingBottom: CARD_PADDING,
          borderRadius: cornerRadiusFrom(md, m.tokens.container.shape(), CARD_MIN_WIDTH),
          backgroundColor: m.tokens.container.color(),
          ...(m.tokens.container.elevation().boxShadow
            ? { boxShadow: m.tokens.container.elevation().boxShadow }
            : {}),
        },
        m.card.style,
        m.props.style,
      ]}
    >
      <View testID={m.props.testID
        ? `${m.props.testID}-headline`
        : undefined}
      >
        <Text style={[
          m.dialogTokens.headline.type(),
          {
            color: m.tokens.dialog.title(),
          },
        ]}
        >
          {m.props.headline ?? 'Select time'}
        </Text>
      </View>
      <View testID={m.props.testID
        ? `${m.props.testID}-draft`
        : undefined}
      >
        <Text
          style={[
            m.dialogTokens.supportingText.type(),
            {
              color: m.tokens.dialog.supportingText(),
            },
          ]}
        >
          {m.draftText()}
        </Text>
      </View>
      <If when={m.dialMode()}>
        {/* The dial can express a complete time only, so nothing can be
           invalid: confirm stays enabled (draftValid starts true; only the
           input path flips it). The dial mounts as `<testID>-clock` so its
           number ids (`<testID>-clock-dial-hour-7`) never collide with the
           card's own testID. Its active display field reports the native
           ref for the initial-focus pass. */}
        <TimePicker
          value={m.draft()}
          onChange={next => m.draft.set(next)}
          variant={m.props.variant}
          activeFieldRef={(node) => {
            m.setFirstNode(node)
          }}
          testID={m.props.testID
            ? `${m.props.testID}-clock`
            : undefined}
        />
      </If>
      <If when={!m.dialMode()}>
        {/* The input picker: the explicit `mode="input"` and the
           CONSTRAINED-viewport fallback (guidelines.md §Adaptive design /
           §Density: use an input picker, never density or scrolling on a
           dial that cannot fit — the thresholds above). Its visible-buffer
           validity gates confirm exactly like the standalone input mode;
           the hour field reports the initial-focus ref. */}
        <TimeInput
          value={m.draft()}
          onChange={next => m.draft.set(next)}
          onValidityChange={valid => m.draftValid.set(valid)}
          variant={m.props.variant}
          minuteStep={m.props.minuteStep}
          initialFocusRef={(node) => {
            m.setFirstNode(node)
          }}
          testID={m.props.testID
            ? `${m.props.testID}-input`
            : undefined}
        />
      </If>
      <View style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        columnGap: 8,
        rowGap: 8,
      }}
      >
        {QUICK_PICKS.map(pick => (
          <Chip
            variant="suggestion"
            label={pick.label}
            onPress={() => m.draft.set(pick.time ?? nowTime())}
            testID={m.props.testID
              ? `${m.props.testID}-${pick.id}`
              : undefined}
          />
        ))}
      </View>
      <TimePickerDialogActions model={m} />
    </View>
  )
}
