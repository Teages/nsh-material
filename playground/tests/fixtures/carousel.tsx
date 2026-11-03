/**
 * Test fixture for tests/components/carousel/carousel.test.tsx — the library's Carousel mounted in
 * every layout, plus probes for the parts the headless API cannot see.
 *
 * EVIDENCE BOUNDARY: `nsh/test` reads
 * text spans only — the rendered item frames, their 28dp corner clipping, the
 * native scroll glide, the parallax translation and the fade-out pixels are
 * visual. So this fixture exposes:
 *   - every item's REAL rendered frame through `onLayout` → a caption text
 *     (`<block>:size:<index>` = "<w>x<h>"), which verifies the component's
 *     resolved keyline widths against the engine's layout;
 *   - the selected index + last pressed item through captions;
 *   - a Show all page (all items, vertically scrolling, with a Back control);
 *   - a width-reactive carousel (the headless viewport can be resized).
 * The pure geometry/parallax/fade math is pinned in carousel.test.tsx.
 */

import type { CarouselItemContext, CarouselLayout, CarouselTokenContract, RoleName } from '@teages/native-shell-material'
import type { JSX, TextStyle } from 'nsh'

import { Carousel, CAROUSEL_TOKEN_NAME, CAROUSEL_TOKENS, carouselColors, useCompTokens, useMaterialTheme } from '@teages/native-shell-material'
import { mount, Scroll, signal, Text, View } from 'nsh'
import { BaselineTheme } from '../../src/baseline-theme'

type BlockId = string

interface DemoItem {
  id: string
  label: string
  background: RoleName
  foreground: RoleName
  aspectRatio?: number
}

/** Six role pairs so the items read as distinct visuals (tokens only). */
const ITEM_ROLES: { background: RoleName, foreground: RoleName }[] = [
  { background: 'primaryContainer', foreground: 'onPrimaryContainer' },
  { background: 'secondaryContainer', foreground: 'onSecondaryContainer' },
  { background: 'tertiaryContainer', foreground: 'onTertiaryContainer' },
  { background: 'surfaceContainerHighest', foreground: 'onSurface' },
  { background: 'errorContainer', foreground: 'onErrorContainer' },
  { background: 'surfaceContainerHigh', foreground: 'onSurface' },
]

const ASPECTS = [
  16 / 9,
  9 / 16,
  1,
  3 / 4,
  16 / 9,
  9 / 16,
]

function makeItems(count: number, withAspects: boolean): DemoItem[] {
  const items: DemoItem[] = []
  for (let index = 0; index < count; index++) {
    const palette = ITEM_ROLES[index % ITEM_ROLES.length]
    items.push({
      id: `item-${index}`,
      label: `Item ${index + 1}`,
      background: palette.background,
      foreground: palette.foreground,
      aspectRatio: withAspects
        ? ASPECTS[index % ASPECTS.length]
        : undefined,
    })
  }
  return items
}

/**
 * One item's content: a token-colored panel whose real frame is reported
 * through onLayout (the headless geometry observable).
 */
function ItemContent(props: {
  block: string
  item: DemoItem
  ctx: CarouselItemContext
  frames: (key: string) => string
  measured: (key: string, value: string) => void
}) {
  const md = useMaterialTheme()
  return (
    <View
      onLayout={bounds =>
        props.measured(
          props.item.id,
          `${Math.round(bounds.size.width)}x${Math.round(bounds.size.height)}`,
        )}
      style={{
        width: '100%',
        height: '100%',
        backgroundColor: md.sys.color[props.item.background](),
        padding: 12,
        justifyContent: 'space-between',
      }}
    >
      <Text
        style={{
          color: md.sys.color[props.item.foreground](),
          fontSize: 16,
          fontWeight: '700',
        }}
      >
        {props.item.label}
      </Text>
      <View>
        <Text
          testID={`${props.block}:size:${props.ctx.index}`}
          style={{
            color: md.sys.color[props.item.foreground](),
            fontSize: 11,
          }}
        >
          {`${props.block} ${props.item.id} ${props.frames(props.item.id)}`}
        </Text>
      </View>
    </View>
  )
}

/**
 * A text probe for one resolved color (spanStyle reads it via
 * `id:<id> >> text:<id>`); the resolved value rides the COLOR.
 */
function Probe(props: { id: string, color: TextStyle['color'] }) {
  return (
    <View testID={props.id}>
      <Text style={{ fontSize: 12, lineHeight: 16, color: props.color }}>
        {props.id}
      </Text>
    </View>
  )
}

/**
 * A carousel whose layout and alignment flip AFTER mount: the component must
 * re-resolve its geometry and re-anchor the focal item, not freeze the
 * mount-time arrangement.
 */
function DynamicBlock() {
  const LAYOUTS: CarouselLayout[] = ['multi-browse', 'hero', 'uncontained']
  const layoutIndex = signal(0)
  const centered = signal(false)
  const index = signal(0)
  const frames = signal<Record<string, string>>({})
  const measured = (key: string, value: string) =>
    frames.update(current =>
      current[key] === value
        ? current
        : { ...current, [key]: value },
    )
  const framesFor = (key: string) => frames()[key] ?? 'unmeasured'
  const items = makeItems(6, false)
  const layout = () => LAYOUTS[layoutIndex()]
  const alignment = () => (centered()
    ? 'center'
    : 'start')
  return (
    <View style={{ width: '100%', flexDirection: 'column', rowGap: 4 }}>
      <Text testID="dyn:name">{`layout ${layout()} align ${alignment()}`}</Text>
      <View
        role="button"
        testID="dyn:layout"
        onPress={() =>
          layoutIndex.update(current => (current + 1) % LAYOUTS.length)}
        style={{ padding: 8 }}
      >
        <Text>Change layout</Text>
      </View>
      <View
        role="button"
        testID="dyn:align"
        onPress={() => centered.update(current => !current)}
        style={{ padding: 8 }}
      >
        <Text>Change alignment</Text>
      </View>
      <Carousel
        testID="dyn"
        items={items}
        layout={layout()}
        alignment={alignment()}
        itemHeight={160}
        itemWidth={280}
        renderItem={(item, ctx) => (
          <ItemContent
            block="dyn"
            item={item}
            ctx={ctx}
            frames={framesFor}
            measured={measured}
          />
        )}
        onIndexChange={next => index.set(next)}
        itemLabel={item => item.label}
      />
      <Text testID="dyn:caption">{`dyn index ${index()}`}</Text>
    </View>
  )
}

/**
 * One carousel block: its carousel, its captions, and (optionally) the
 * Show all page the button opens.
 */
function Block(props: {
  id: BlockId
  title: string
  layout: CarouselLayout
  count: number
  alignment?: 'start' | 'center'
  aspects?: boolean
  itemHeight?: number
  preferredItemWidth?: number
  itemWidth?: number
  withShowAll?: boolean
  fading?: boolean
  width?: number
  /** The hub's optional with-outline item variant (default: off). */
  outlinedItems?: boolean | ((item: DemoItem, index: number) => boolean)
  /** The hub's per-item disabled state (default: none disabled). */
  disabledItems?: (item: DemoItem, index: number) => boolean
}) {
  const md = useMaterialTheme()
  const index = signal(0)
  const presses = signal('none')
  const frames = signal<Record<string, string>>({})
  const measured = (key: string, value: string) =>
    frames.update(current =>
      current[key] === value
        ? current
        : { ...current, [key]: value },
    )
  const framesFor = (key: string) => frames()[key] ?? 'unmeasured'
  const showAllOpen = signal(false)
  const items = makeItems(props.count, props.aspects === true)
  const renderItem = (item: DemoItem, ctx: CarouselItemContext): JSX.Element => (
    <ItemContent
      block={props.id}
      item={item}
      ctx={ctx}
      frames={framesFor}
      measured={measured}
    />
  )

  return (
    <View
      style={{
        width: props.width ?? '100%',
        flexDirection: 'column',
        rowGap: 4,
        paddingBottom: 8,
      }}
    >
      <Text style={{ fontSize: 14, fontWeight: '700' }}>{props.title}</Text>
      <If when={!showAllOpen()}>
        <View style={{ flexDirection: 'column', rowGap: 4 }}>
          <Carousel
            testID={props.id}
            items={items}
            layout={props.layout}
            alignment={props.alignment}
            renderItem={renderItem}
            onItemPress={(_item, pressed) => presses.set(`${pressed}`)}
            onIndexChange={next => index.set(next)}
            showAll={
              props.withShowAll
                ? {
                    label: 'Show all',
                    onPress: () => showAllOpen.set(true),
                  }
                : undefined
            }
            fading={props.fading}
            outlinedItems={props.outlinedItems}
            disabledItems={props.disabledItems}
            itemHeight={props.itemHeight}
            preferredItemWidth={props.preferredItemWidth}
            itemWidth={props.itemWidth}
            itemLabel={item => item.label}
          />
          <Text testID={`${props.id}:caption`}>
            {`${props.id} index ${index()} pressed ${presses()}`}
          </Text>
        </View>
      </If>
      <If when={showAllOpen()}>
        <View style={{ flexDirection: 'column', rowGap: 6 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text
              testID={`${props.id}:show-all-page`}
              style={{ fontSize: 16, fontWeight: '700', flex: 1 }}
            >
              {`All ${items.length} items`}
            </Text>
            <View
              role="button"
              accessibilityLabel="Back"
              testID={`${props.id}:back`}
              onPress={() => showAllOpen.set(false)}
              style={{ padding: 8 }}
            >
              <Text>Back</Text>
            </View>
          </View>
          <Scroll testID={`${props.id}:show-all-scroll`} style={{ height: 220 }}>
            <View style={{ flexDirection: 'column', rowGap: 8 }}>
              {items.map(item => (
                <View
                  testID={`${props.id}:all:${item.id}`}
                  style={{
                    height: 56,
                    borderRadius: 12,
                    padding: 12,
                    justifyContent: 'center',
                    backgroundColor: md.sys.color[item.background](),
                  }}
                >
                  <Text
                    style={{
                      color: md.sys.color[item.foreground](),
                      fontSize: 14,
                    }}
                  >
                    {item.label}
                  </Text>
                </View>
              ))}
            </View>
          </Scroll>
        </View>
      </If>
    </View>
  )
}

function CarouselFixture() {
  const md = useMaterialTheme()
  const tokens = useCompTokens<CarouselTokenContract>(CAROUSEL_TOKEN_NAME, CAROUSEL_TOKENS)
  return (
    <Scroll style={{
      flex: 1,
      backgroundColor: md.sys.color.surface(),
    }}
    >
      <View style={{ flexDirection: 'column', rowGap: 14, padding: 0 }}>
        <Probe id="probe-item" color={carouselColors(md, tokens).item} />
        <Probe id="probe-content" color={carouselColors(md, tokens).hoverContent} />
        <Probe id="probe-focus-content" color={carouselColors(md, tokens).focusContent} />
        <Probe id="probe-hover" color={carouselColors(md, tokens).hoverLayer} />
        <Probe id="probe-focus" color={carouselColors(md, tokens).focusLayer} />
        <Probe id="probe-ripple" color={carouselColors(md, tokens).pressedRipple} />
        <Probe id="probe-outline" color={carouselColors(md, tokens).outline} />
        <Probe id="probe-outline-hover" color={carouselColors(md, tokens).outlineHover} />
        <Probe id="probe-outline-focus" color={carouselColors(md, tokens).outlineFocus} />
        <Probe id="probe-outline-pressed" color={carouselColors(md, tokens).outlinePressed} />
        <Probe id="probe-outline-disabled" color={carouselColors(md, tokens).outlineDisabled} />
        <Probe id="probe-disabled-container" color={carouselColors(md, tokens).disabledContainer} />
        {/* The state ELEVATION rows as text (the shadow channel has no span
            field): hover is the lifting level1 row, focus/pressed are level0
            emitted as "none" so they cancel a hover lift. */}
        <Text testID="probe-shadows">
          {`${carouselColors(md, tokens).hoverShadow}|${carouselColors(md, tokens).focusShadow}|${carouselColors(md, tokens).pressedShadow}`}
        </Text>
        <Block
          id="mb"
          title="Multi-browse"
          layout="multi-browse"
          count={8}
          withShowAll
        />
        <Block
          id="unc"
          title="Uncontained"
          layout="uncontained"
          count={6}
          itemWidth={280}
        />
        <Block
          id="hero-start"
          title="Hero (start)"
          layout="hero"
          count={6}
          itemHeight={160}
        />
        <Block
          id="hero-center"
          title="Hero (center)"
          layout="hero"
          alignment="center"
          count={6}
          itemHeight={160}
        />
        <Block
          id="aspect"
          title="Multi-aspect"
          layout="multi-aspect"
          count={5}
          aspects
          itemHeight={180}
        />
        <Block
          id="fade"
          title="Fading"
          layout="fading"
          count={6}
          itemHeight={160}
        />
        {/* The hub's optional with-outline VARIANT on every item, with item 2
            disabled (the per-item disabled rows paint through the same
            opt-in). The default blocks above keep the default look. */}
        <Block
          id="states"
          title="Outlined items (item 3 disabled)"
          layout="multi-browse"
          count={5}
          itemHeight={120}
          outlinedItems
          disabledItems={(_item, index) => index === 2}
        />
        <DynamicBlock />
        <Block
          id="narrow"
          title="Narrow host (width-reactive)"
          layout="multi-browse"
          count={6}
          width={280}
          itemHeight={120}
        />
      </View>
    </Scroll>
  )
}

mount(() => (
  <BaselineTheme>
    <CarouselFixture />
  </BaselineTheme>
))
