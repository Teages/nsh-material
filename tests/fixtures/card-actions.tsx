/**
 * Focus-order fixture for the Card family
 * (`tests/components/card/card.test.tsx`): one directly actionable card
 * followed by two non-actionable cards with a Button each.
 *
 * The actionable card is ONE Tab stop, named by its content
 * (accessibility.md §Labeling elements: an actionable card is an element with
 * the button/link role). The non-actionable cards are pure containers with no
 * role and no Tab stop, while each Button inside stays a stop
 * (§Focus: "For non-actionable cards, the card itself is not a tab stop.
 * However, every actionable element in the card is a tab stop").
 */

import { mount, signal, Text, View } from 'nsh'
import { Button, Card } from '../../src/index'
import { BaselineTheme } from './test-theme'

const presses = signal(0)
const first = signal(0)
const second = signal(0)
const linkPresses = signal(0)

const caption = { fontSize: 16, lineHeight: 24, color: '#1d1b20' }

function CardFocusScreen() {
  return (
    <View style={{ padding: 24, rowGap: 12, backgroundColor: '#ffffff' }}>
      <Card
        onPress={() => presses.update(n => n + 1)}
        testID="kb-card-action"
      >
        <Text style={caption}>Pressable card</Text>
      </Card>
      <Card testID="kb-card-static-a">
        <Text style={caption}>Static card A</Text>
        <Button
          variant="text"
          size="sm"
          label="First action"
          testID="kb-card-static-a-button"
          onPress={() => first.update(n => n + 1)}
        />
      </Card>
      <Card testID="kb-card-static-b">
        <Text style={caption}>Static card B</Text>
        <Button
          variant="text"
          size="sm"
          label="Second action"
          testID="kb-card-static-b-button"
          onPress={() => second.update(n => n + 1)}
        />
      </Card>
      {/* The role CHOICE (cards/accessibility.md §Labeling elements: "Directly
          actionable cards can have the button or link role"): the same
          actionable card, declared a link. Last in tree order, so the Tab
          walk above is unchanged. */}
      <Card
        role="link"
        onPress={() => linkPresses.update(n => n + 1)}
        testID="kb-card-link"
      >
        <Text style={caption}>Link card</Text>
      </Card>
      {/* Caller-styled layout containers: class/style child-layout utilities must
          reach direct children across Card's disabled-opacity content wrapper. */}
      <Card
        variant="filled"
        class="flex-row items-start gap-3"
        style={{ width: 240 }}
        testID="layout-card-row"
      >
        <View testID="layout-row-lead" style={{ width: 24, height: 24 }} />
        <View testID="layout-row-body" class="flex-1" style={{ height: 24 }} />
      </Card>
      <Card
        variant="filled"
        disabled
        class="flex-col gap-3"
        testID="layout-card-disabled-col"
      >
        <View testID="layout-col-a" style={{ width: 40, height: 20 }} />
        <View testID="layout-col-b" style={{ width: 40, height: 20 }} />
      </Card>
      <Text testID="kb-card-counters" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
        {`presses:${presses()} first:${first()} second:${second()} link:${linkPresses()}`}
      </Text>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <CardFocusScreen />
  </BaselineTheme>
))
