`Carousel` scrolls a row of items on and off screen. Layouts are keylines over a measured viewport: multi-browse, uncontained, hero, multi-aspect, full-screen and fading.

## Usage

```tsx
import { Text, View } from 'nsh'
import { Carousel } from 'nsh-material'

const slides = [
  { id: 'lake', title: 'Alpine lake' },
  { id: 'market', title: 'Night market' },
  { id: 'studio', title: 'Studio session' },
]

function FeaturedSlides() {
  return (
    <Carousel
      items={slides}
      layout="multi-browse"
      itemHeight={180}
      itemLabel={item => item.title}
      header={<Text>Featured</Text>}
      showAll={{
        label: 'Show all',
        onPress: () => openAll()
      }}
      onItemPress={item => openSlide(item)}
      renderItem={(item, ctx) => (
        <View style={{ flex: 1, padding: 12 }}>
          {ctx.width >= 120
            ? <Text>{item.title}</Text>
            : null}
        </View>
      )}
    />
  )
}
```

## Behavior

### Layouts and orientation

- `layout` is one of `"multi-browse"` (a large item and a small one), `"uncontained"` (uniform items flowing past the edge), `"hero"` (one large item, `alignment="start"` or `"center"`), `"multi-aspect"` (each width follows the item's aspect ratio), `"full-screen"` (one item at a time) or `"fading"` (multi-browse keylines with a scroll-linked alpha as items leave; a library extension).
- `orientation` picks `"horizontal"` or `"vertical"`. Every layout defaults to horizontal except `"full-screen"`, which defaults to vertical; setting `orientation` overrides either default.

### Items and show all

- `renderItem(item, ctx)` receives the item's visible `width`, `height`, `selected` focal state, `keylineSize`, `parallax` translation and fade `alpha` where applicable. Width changes continuously while scrolling, so read it where the item paints rather than once at setup.
- A large item keeps its title and label, a medium item hides the title, and a small item (40–56dp) paints no sentence that would collapse to an ellipsis.
- `showAll` renders a way to reach off-row items: the header's trailing arrow button (which also scrolls the row to the end) when a `header` is present, or a trailing text button under the row otherwise. Its press calls `showAll.onPress()` so the caller opens a dedicated, vertically scrolling page of all items.
- `outlinedItems`, `disabledItems`, `onIndexChange` and `onItemFocus` cover item styling and selection reporting.

## Accessibility

- The container is a named `group` — `accessibilityLabel` overrides the default `"Carousel, N items"` — which keeps its items reachable on every platform.
- Each item is a `button` labelled through `itemLabel`, formatted with its position ("…, 2 of 8").
- While an item holds focus, Left/Right move focus and selection on a horizontal carousel and Up/Down on a vertical one. `onItemFocus` reports the focused index or `undefined` when focus leaves.
- Provide `showAll` so every item can be reached without a horizontal gesture.
