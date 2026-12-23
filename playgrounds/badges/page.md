`Badge` and `BadgeSlot` mark notifications, counts or status on navigation items and icons.

## Usage

```tsx
import { View } from 'nsh'
import { Badge, BadgeSlot } from 'nsh-material'

function InboxBadges() {
  return (
    <View class="flex-row gap-6">
      <Badge count={12}>
        <View class="h-6 w-6" />
      </Badge>
      <BadgeSlot>
        <Badge count={3} />
      </BadgeSlot>
    </View>
  )
}
```

## Behavior

- **Content**: a badge with neither a `count` nor a `label` renders the 6dp dot. A `count` renders the large pill and is capped at `999+`. A short text `label` also renders the large pill and wins over `count`; `dot` forces the dot. A zero count stays hidden unless `showZero` is set.
- **Placement**: a badge pins to its host's top-trailing corner. The measurements are written from the leading and bottom edges: the dot keeps a 6dp inset and a pill grows outward, while the count pill keeps its 12dp horizontal and 14dp vertical offsets. When the badge is built outside the element it belongs to, `pin` pins it to the box it is placed in instead of wrapping a child.
- **Icon placement**: common placement rides the icon, not the tap target around it. A 24dp relative box holds the icon, and `BadgeSlot` sits on its corner — the same placement the navigation chrome uses. A pill can hang past the icon's trailing edge, so a host that clips its content crops a pinned badge; a wide pill needs a host that does not clip.
- **Standalone**: a badge with neither children nor `pin` renders on its own, centered.
- **Count formatting**: a negative count is clamped to 0, and any count above 999 renders as `999+`.

## Accessibility

- The badge is exposed as text with a spoken label. By default it mirrors the visible label or count, and a dot announces `"New notification"`.
- Use `accessibilityLabel` when the badge needs a more specific announcement than the drawn content.
- `BadgeSlot` and pinned badges use pointer-transparent layers so the host stays the press target.
