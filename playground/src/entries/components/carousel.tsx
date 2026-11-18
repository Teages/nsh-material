/**
 * Carousel — catalog entry.
 *
 * Six examples, one per checklist row: multi-browse, uncontained, hero (both
 * official alignments), uncontained multi-aspect, the library's `fading`
 * extension, and the accessibility "Show all" solution. Every example mounts
 * the real `Carousel` from src/components/carousel/index.tsx — the geometry (paddings,
 * spacing, item widths, corner 28, snap offsets) comes from the ported
 * AndroidX keyline providers, and the item visuals use the official parallax
 * value through `ctx.parallax` (a natively bound translateX on the colored
 * media layer, with slack so text stays put).
 *
 * `fading` is labelled as a library extension: the pinned Material sources
 * define six carousel layouts and none of them fades; the entry keeps the
 * checklist row while being explicit about it.
 */

import type { CarouselAlignment, CarouselItemContext, CarouselLayout, RoleName } from '@teages/native-shell-material'
import type { JSX } from 'nsh'

import type { Entry } from '../../model'
import {
  Carousel,

  useMaterialTheme,

} from '@teages/native-shell-material'
import { Scroll, signal, Text, View } from 'nsh'

interface CatalogItem {
  id: string
  label: string
  description: string
  /** The label painted when the item is too narrow for `label`. */
  brief: string
  background: RoleName
  foreground: RoleName
  aspectRatio?: number
  aspectLabel?: string
}

const ITEM_ROLES: { background: RoleName, foreground: RoleName }[] = [
  { background: 'primaryContainer', foreground: 'onPrimaryContainer' },
  { background: 'secondaryContainer', foreground: 'onSecondaryContainer' },
  { background: 'tertiaryContainer', foreground: 'onTertiaryContainer' },
  { background: 'surfaceContainerHighest', foreground: 'onSurface' },
  { background: 'errorContainer', foreground: 'onErrorContainer' },
  { background: 'surfaceContainerHigh', foreground: 'onSurface' },
]

const ASPECTS: { aspectRatio: number, aspectLabel: string }[] = [
  { aspectRatio: 16 / 9, aspectLabel: '16:9' },
  { aspectRatio: 9 / 16, aspectLabel: '9:16' },
  { aspectRatio: 1, aspectLabel: '1:1' },
  { aspectRatio: 3 / 4, aspectLabel: '3:4' },
  { aspectRatio: 16 / 9, aspectLabel: '16:9' },
  { aspectRatio: 9 / 16, aspectLabel: '9:16' },
]

const NAMES = [
  ['Alpine lake', 'Landscapes', 'Land'],
  ['Night market', 'City', 'City'],
  ['Studio session', 'Music', 'Music'],
  ['Coastal trail', 'Outdoors', 'Out'],
  ['Street food', 'Food', 'Food'],
  ['Museum light', 'Art', 'Art'],
  ['Desert road', 'Travel', 'Trip'],
  ['Garden study', 'Nature', 'Nature'],
]

/**
 * guidelines.md "Item text": a large item keeps the title and the label, a
 * medium item hides the title, and a small item (40–56dp) does not paint a
 * sentence that would collapse to an ellipsis.
 */
const SMALL_TEXT_MAX_WIDTH = 56
const TITLE_MIN_WIDTH = 148

function makeItems(count: number, withAspects: boolean): CatalogItem[] {
  const items: CatalogItem[] = []
  for (let index = 0; index < count; index++) {
    const palette = ITEM_ROLES[index % ITEM_ROLES.length]
    const name = NAMES[index % NAMES.length]
    const aspect = withAspects
      ? ASPECTS[index % ASPECTS.length]
      : undefined
    items.push({
      id: `item-${index}`,
      label: name[0],
      description: name[1],
      brief: name[2],
      background: palette.background,
      foreground: palette.foreground,
      aspectRatio: aspect?.aspectRatio,
      aspectLabel: aspect?.aspectLabel,
    })
  }
  return items
}

/**
 * One carousel item: a media layer that rides `ctx.parallax` behind the
 * stationary label, on the token container.
 */
function ItemContent(props: {
  item: CatalogItem
  ctx: CarouselItemContext
  showGeometry?: boolean
}) {
  const md = useMaterialTheme()
  // Read inside JSX: the item width changes every scroll frame, and a read
  // during setup would freeze the first frame's copy.
  const showText = () => props.ctx.width > SMALL_TEXT_MAX_WIDTH
  const showTitle = () => props.ctx.width >= TITLE_MIN_WIDTH
  return (
    <View style={{ width: '100%', height: '100%', overflow: 'hidden' }}>
      {/* The parallax media layer: 160dp of slack on each side so the
          scroll-linked translation never exposes an edge. */}
      <View
        style={{
          position: 'absolute',
          left: -160,
          right: -160,
          top: 0,
          bottom: 0,
          backgroundColor: md.sys.color[props.item.background](),
          transform: [
            { translateX: props.ctx.parallax ?? 0 },
          ],
        }}
      />
      <View
        style={{
          flex: 1,
          padding: showTitle()
            ? 12
            : 8,
          justifyContent: 'space-between',
        }}
      >
        <If when={showText()}>
          <View style={{ flexDirection: 'column' }}>
            <If when={showTitle()}>
              <Text
                style={{
                  color: md.sys.color[props.item.foreground](),
                  fontSize: 16,
                  fontWeight: '700',
                  numberOfLines: 1,
                }}
              >
                {props.item.label}
              </Text>
              <Text
                style={{
                  color: md.sys.color[props.item.foreground](),
                  fontSize: 12,
                  numberOfLines: 1,
                }}
              >
                {props.item.description}
              </Text>
            </If>
            <If when={!showTitle()}>
              <Text
                style={{
                  color: md.sys.color[props.item.foreground](),
                  fontSize: 12,
                  fontWeight: '700',
                  numberOfLines: 1,
                }}
              >
                {props.item.brief}
              </Text>
            </If>
          </View>
        </If>
        <If when={props.showGeometry === true}>
          {/* Trailing, so a leading peek of the next item does not show the
              first glyphs of this measurement caption. */}
          <View style={{ width: '100%', alignItems: 'flex-end' }}>
            <Text
              testID={`demo-carousel-item-geometry-${props.ctx.index}`}
              style={{
                color: md.sys.color[props.item.foreground](),
                fontSize: 11,
              }}
            >
              {`${props.item.aspectLabel ?? 'item'} ${props.ctx.width}×${props.ctx.height}`}
            </Text>
          </View>
        </If>
      </View>
    </View>
  )
}

/**
 * The dedicated vertically-scrolling page of all items (accessibility.md's
 * recommended Show all solution), with its own back control.
 */
function ShowAllPage(props: {
  id: string
  items: CatalogItem[]
  onBack: () => void
}) {
  const md = useMaterialTheme()
  return (
    <View style={{ flexDirection: 'column', rowGap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View
          role="button"
          accessibilityLabel="Back"
          testID={`${props.id}-show-all-back`}
          onPress={props.onBack}
          style={{
            minWidth: 48,
            minHeight: 48,
            paddingHorizontal: 12,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text style={{
            color: md.sys.color.primary(),
            fontSize: 14,
            fontWeight: '700',
          }}
          >
            Back
          </Text>
        </View>
        <Text
          testID={`${props.id}-show-all-page`}
          style={{ flex: 1, fontSize: 18, fontWeight: '700' }}
        >
          {`All ${props.items.length} items`}
        </Text>
      </View>
      <Scroll testID={`${props.id}-show-all-scroll`} style={{ height: 320 }}>
        <View style={{ flexDirection: 'column', rowGap: 8 }}>
          {props.items.map((item, index) => (
            <View
              testID={`${props.id}-show-all-item-${index}`}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
                padding: 12,
                borderRadius: 12,
                backgroundColor: md.sys.color.surfaceContainerHigh(),
              }}
            >
              <View
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  backgroundColor: md.sys.color[item.background](),
                }}
              />
              <View style={{ flex: 1, flexDirection: 'column' }}>
                <Text style={{ fontSize: 14, fontWeight: '700' }}>
                  {`${index + 1}. ${item.label}`}
                </Text>
                <Text style={{
                  fontSize: 12,
                  color: md.sys.color.onSurfaceVariant(),
                }}
                >
                  {item.description}
                </Text>
              </View>
            </View>
          ))}
        </View>
      </Scroll>
    </View>
  )
}

interface DemoProps {
  id: string
  layout: CarouselLayout
  count: number
  alignment?: CarouselAlignment
  aspects?: boolean
  fading?: boolean
  itemHeight?: number
  itemWidth?: number
  preferredItemWidth?: number
  showGeometry?: boolean
  withShowAll?: boolean
  note?: string
}

/**
 * One demo: the real Carousel, its selection/press caption, and the Show all
 * page when the example asks for it.
 */
function CarouselDemo(props: DemoProps) {
  const md = useMaterialTheme()
  const selected = signal(0)
  const pressed = signal('none')
  const showAllOpen = signal(false)
  const items = makeItems(props.count, props.aspects === true)
  const renderItem = (item: CatalogItem, ctx: CarouselItemContext): JSX.Element => (
    <ItemContent item={item} ctx={ctx} showGeometry={props.showGeometry} />
  )

  return (
    <View style={{ width: '100%', flexDirection: 'column', rowGap: 8 }}>
      <If when={!showAllOpen()}>
        <View style={{ width: '100%', flexDirection: 'column', rowGap: 4 }}>
          <Carousel
            testID={props.id}
            items={items}
            layout={props.layout}
            alignment={props.alignment}
            fading={props.fading}
            itemHeight={props.itemHeight}
            itemWidth={props.itemWidth}
            preferredItemWidth={props.preferredItemWidth}
            renderItem={renderItem}
            onIndexChange={index => selected.set(index)}
            onItemPress={item => pressed.set(item.label)}
            itemLabel={item => item.label}
            showAll={
              props.withShowAll
                ? {
                    label: 'Show all',
                    onPress: () => showAllOpen.set(true),
                  }
                : undefined
            }
          />
          <Text
            testID={`${props.id}-caption`}
            style={{
              fontSize: 12,
              color: md.sys.color.onSurfaceVariant(),
            }}
          >
            {`Selected: ${selected() + 1} of ${items.length} · Last press: ${pressed()}`}
          </Text>
          {props.note != null
            ? (
                <Text style={{
                  fontSize: 12,
                  color: md.sys.color.onSurfaceVariant(),
                }}
                >
                  {props.note}
                </Text>
              )
            : null}
        </View>
      </If>
      <If when={showAllOpen()}>
        <ShowAllPage
          id={props.id}
          items={items}
          onBack={() => showAllOpen.set(false)}
        />
      </If>
    </View>
  )
}

function MultiBrowseDemo() {
  return <CarouselDemo id="demo-carousel-multi-browse" layout="multi-browse" count={8} />
}

function UncontainedDemo() {
  return (
    <CarouselDemo
      id="demo-carousel-uncontained"
      layout="uncontained"
      count={7}
      itemWidth={260}
      note="Default scrolling: items flow past the edge at a single size."
    />
  )
}

function HeroDemo() {
  return (
    <View style={{ width: '100%', flexDirection: 'column', rowGap: 16 }}>
      <CarouselDemo
        id="demo-carousel-hero-start"
        layout="hero"
        count={6}
        itemHeight={170}
        note="Start-aligned hero: one large item with a small preview."
      />
      <CarouselDemo
        id="demo-carousel-hero-center"
        layout="hero"
        alignment="center"
        count={6}
        itemHeight={170}
        note="Center-aligned hero: the large item is centered between two smalls."
      />
    </View>
  )
}

function MultiAspectDemo() {
  return (
    <CarouselDemo
      id="demo-carousel-multi-aspect"
      layout="multi-aspect"
      count={6}
      aspects
      itemHeight={170}
      showGeometry
      note="Widths derive from each item's aspect ratio, from 9:16 to 16:9."
    />
  )
}

function FadingDemo() {
  return (
    <CarouselDemo
      id="demo-carousel-fading"
      layout="fading"
      count={7}
      itemHeight={170}
      note="Library extension: the multi-browse keylines plus a scroll-linked alpha as items leave."
    />
  )
}

function WithShowAllDemo() {
  return (
    <CarouselDemo
      id="demo-carousel-with-show-all"
      layout="multi-browse"
      count={8}
      withShowAll
      note="The Show all button opens a dedicated vertically scrolling page of every item."
    />
  )
}

export const entry: Entry = {
  id: 'carousel',
  section: 'components',
  group: 'Containment',
  title: 'Carousel',
  description: 'Carousels show a collection of items that can be scrolled on and off the screen.',
  spec: 'components/carousel',
  examples: [
    {
      id: 'multi-browse',
      title: 'Multi-browse',
      source: 'spec',
      Demo: MultiBrowseDemo,
    },
    {
      id: 'uncontained',
      title: 'Uncontained',
      source: 'spec',
      Demo: UncontainedDemo,
    },
    {
      id: 'hero',
      title: 'Hero',
      source: 'spec',
      Demo: HeroDemo,
    },
    {
      id: 'multi-aspect',
      title: 'Multi-aspect',
      source: 'spec',
      Demo: MultiAspectDemo,
    },
    {
      id: 'fading',
      title: 'Fading',
      source: 'spec',
      Demo: FadingDemo,
    },
    {
      id: 'with-show-all',
      title: 'With "show all"',
      source: 'spec',
      Demo: WithShowAllDemo,
    },
  ],
}
