`Card` groups the content and actions about one subject in a filled, elevated or outlined container.

## Usage

```tsx
import { Text, View } from 'nsh'
import { Card } from 'nsh-material'

function StaticCard() {
  return (
    <Card variant="outlined" class="w-72">
      <View class="flex-col gap-1">
        <Text>Weekly notes</Text>
        <Text>Three drafts need review.</Text>
      </View>
    </Card>
  )
}
```

```tsx
import { Text, View } from 'nsh'
import { Card } from 'nsh-material'

function ActionableCard() {
  return (
    <Card
      variant="filled"
      onPress={() => openBrief()}
      onLongPress={() => showActions()}
      role="button"
    >
      <View class="flex-col gap-1">
        <Text>Project brief</Text>
        <Text>Edited yesterday</Text>
      </View>
    </Card>
  )
}
```

## Behavior

- `variant` picks `"filled"` (default), `"elevated"` or `"outlined"`.
- Supplying `onPress` makes the card a press host; without it the card is a static, role-less surface.
- `onLongPress` is the single-pointer alternative to a drag or swipe: the caller opens its own menu there, and a long press never fires `onPress` as well.
- `role` picks the press host's role: `"button"` (default) or `"link"`. It is ignored on a static card.
- `actions` adds caller-owned accessibility actions shaped as `{ name, label?, onPress }`; they are inert while `disabled`.
- `disabled` blocks presses and applies the variant's disabled treatment.

## Accessibility

- A pressable card is one accessibility element named by its content, so it must not contain buttons, links or other actionable children. Use a static card when the content includes actions.
- A static card stays role-less; hide purely decorative media from assistive tech in the caller's content.
- `role` distinguishes a button from a link for actionable cards.
- `actions` are exposed on iOS and Android only; keep `onLongPress` or a visible menu/button as the alternative on other platforms.
