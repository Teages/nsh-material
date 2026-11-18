/**
 * Chips — catalog entry.
 *
 * `Chip` exposes assist,
 * filter, input and suggestion token sets, the elevated form (assist /
 * filter / suggestion), a leading icon slot and the general trailing
 * icon slot (the §6 "Filter with leading or trailing icon" row renders
 * both halves: the leading check swap and the trailing icon riding the
 * set's selected/unselected trailing rows). The hub is silent on corner
 * morphing (it pins one static 8dp shape); androidx 37.2.1 supplies the
 * opt-in ChipShapes ladder, demonstrated here on filter, elevated filter
 * and input chips. The chip-group row renders both a single-line and a
 * reflowing group.
 */

import type { FilterChipTokenContract, InputChipTokenContract } from '@teages/native-shell-material'
import type { JSX } from 'nsh'

import type { Entry } from '../../model'
import {
  ASSIST_CHIP_TOKEN_NAME,
  ASSIST_CHIP_TOKENS,
  Chip,
  CHIP_SHAPES,
  chipContainer,
  ChipGroup,
  chipShape,
  FILTER_CHIP_TOKEN_NAME,
  FILTER_CHIP_TOKENS,

  INPUT_CHIP_TOKEN_NAME,
  INPUT_CHIP_TOKENS,

  SUGGESTION_CHIP_TOKEN_NAME,
  SUGGESTION_CHIP_TOKENS,
  typeStyleFrom,
  useCompTokens,
  useMaterialTheme,
} from '@teages/native-shell-material'
import { signal, Text, View } from 'nsh'

function Caption(props: { testID?: string, children?: JSX.Element }) {
  const md = useMaterialTheme()
  return (
    <View testID={props.testID}>
      <Text style={{
        ...typeStyleFrom(md, 'bodySmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >
        {props.children}
      </Text>
    </View>
  )
}

function Row(props: { children?: JSX.Element }) {
  return <View class="flex-row flex-wrap items-center gap-3">{props.children}</View>
}

function AssistChipDemo() {
  const presses = signal(0)
  return (
    <View class="flex-col gap-3">
      <Row>
        <Chip
          variant="assist"
          label="Add to calendar"
          icon="event"
          onPress={() => presses.update(n => n + 1)}
          testID="demo-chip-assist"
        />
      </Row>
      <Caption testID="demo-chip-assist-caption">Assist pressed: {presses()}</Caption>
    </View>
  )
}

function ElevatedAssistChipDemo() {
  const presses = signal(0)
  return (
    <View class="flex-col gap-3">
      <Row>
        <Chip
          variant="assist"
          elevated
          label="Open map"
          icon="home"
          onPress={() => presses.update(n => n + 1)}
          testID="demo-chip-elevated-assist"
        />
      </Row>
      <Caption testID="demo-chip-elevated-assist-caption">
        Elevated assist pressed: {presses()}
      </Caption>
    </View>
  )
}

function FilterChipDemo() {
  const sale = signal(true)
  const free = signal(false)
  return (
    <View class="flex-col gap-3">
      <ChipGroup
        testID="demo-chip-filter-group"
        items={[
          {
            id: 'sale',
            variant: 'filter',
            label: 'On sale',
            selected: sale(),
            onPress: () => sale.update(v => !v),
            testID: 'demo-chip-filter-1',
          },
          {
            id: 'free',
            variant: 'filter',
            label: 'Free delivery',
            selected: free(),
            onPress: () => free.update(v => !v),
            testID: 'demo-chip-filter-2',
          },
        ]}
      />
      <Caption testID="demo-chip-filter-caption">
        On sale: {sale()
          ? 'selected'
          : 'off'} · Free delivery: {free()
          ? 'selected'
          : 'off'}
      </Caption>
    </View>
  )
}

function CornerMorphingChipDemo() {
  const filter = signal(false)
  const elevated = signal(false)
  const input = signal(false)
  const trees = {
    assist: useCompTokens(ASSIST_CHIP_TOKEN_NAME, ASSIST_CHIP_TOKENS),
    filter: useCompTokens<FilterChipTokenContract>(FILTER_CHIP_TOKEN_NAME, FILTER_CHIP_TOKENS),
    input: useCompTokens<InputChipTokenContract>(INPUT_CHIP_TOKEN_NAME, INPUT_CHIP_TOKENS),
    suggestion: useCompTokens(SUGGESTION_CHIP_TOKEN_NAME, SUGGESTION_CHIP_TOKENS),
  }
  // The variant's own container.{shape,height} token rows (md.comp.filterChip.*
  // / md.comp.inputChip.*) — the morph ladder resolves "full" against them.
  const filterContainer = chipContainer(trees, 'filter')
  const inputContainer = chipContainer(trees, 'input')
  // The reading scope the shape ladder resolves its corner tokens in.
  const md = useMaterialTheme()
  const radius = (variant: 'filter' | 'input', selected: boolean) =>
    chipShape(
      md,
      { variant, selected, shapes: CHIP_SHAPES },
      variant === 'filter'
        ? filterContainer
        : inputContainer,
    ).radius
  return (
    <View class="flex-col gap-3">
      <ChipGroup
        testID="demo-chip-corner-morph-group"
        items={[
          {
            id: 'filter',
            variant: 'filter',
            label: 'Corner morph',
            selected: filter(),
            shapes: CHIP_SHAPES,
            onPress: () => filter.update(v => !v),
            testID: 'demo-chip-corner-morph',
          },
          {
            id: 'elevated',
            variant: 'filter',
            elevated: true,
            label: 'Elevated morph',
            selected: elevated(),
            shapes: CHIP_SHAPES,
            onPress: () => elevated.update(v => !v),
            testID: 'demo-chip-corner-morph-elevated',
          },
          {
            id: 'input',
            variant: 'input',
            label: 'morph@example.com',
            selected: input(),
            shapes: CHIP_SHAPES,
            onPress: () => input.update(v => !v),
            testID: 'demo-chip-corner-morph-input',
          },
        ]}
      />
      <Caption testID="demo-chip-corner-morph-caption">
        Corner morph: {filter()
          ? 'selected'
          : 'unselected'} · target {radius('filter', filter())}dp · pressed 8dp
      </Caption>
      <Caption testID="demo-chip-corner-morph-elevated-caption">
        Elevated morph: {elevated()
          ? 'selected'
          : 'unselected'} · target {radius('filter', elevated())}dp
      </Caption>
      <Caption testID="demo-chip-corner-morph-input-caption">
        Input morph: {input()
          ? 'selected'
          : 'unselected'} · target {radius('input', input())}dp
      </Caption>
    </View>
  )
}

function ElevatedFilterChipDemo() {
  const sale = signal(true)
  const free = signal(false)
  return (
    <View class="flex-col gap-3">
      <ChipGroup
        testID="demo-chip-elevated-filter-group"
        items={[
          {
            id: 'sale',
            variant: 'filter',
            elevated: true,
            label: 'On sale',
            selected: sale(),
            onPress: () => sale.update(v => !v),
            testID: 'demo-chip-elevated-filter-1',
          },
          {
            id: 'free',
            variant: 'filter',
            elevated: true,
            label: 'Free delivery',
            selected: free(),
            onPress: () => free.update(v => !v),
            testID: 'demo-chip-elevated-filter-2',
          },
        ]}
      />
      <Caption testID="demo-chip-elevated-filter-caption">
        Elevated — On sale: {sale()
          ? 'selected'
          : 'off'} · Free delivery:{' '}
        {free()
          ? 'selected'
          : 'off'}
      </Caption>
    </View>
  )
}

function FilterLeadingIconChipDemo() {
  const starred = signal(true)
  return (
    <View class="flex-col gap-3">
      <Row>
        <Chip
          variant="filter"
          label="Starred"
          icon="star"
          selected={starred()}
          onPress={() => starred.update(v => !v)}
          testID="demo-chip-filter-icon"
        />
      </Row>
      <Caption testID="demo-chip-filter-icon-caption">
        Leading icon: {starred()
          ? 'a check replaces the star while selected'
          : 'the star shows'}
      </Caption>
    </View>
  )
}

function FilterTrailingIconChipDemo() {
  const starred = signal(true)
  const removed = signal(0)
  return (
    <View class="flex-col gap-3">
      <Row>
        <Chip
          variant="filter"
          label="Starred"
          selected={starred()}
          onPress={() => starred.update(v => !v)}
          onDelete={() => removed.update(n => n + 1)}
          testID="demo-chip-filter-trailing"
        />
      </Row>
      <Caption testID="demo-chip-filter-trailing-caption">
        Selection: {starred()
          ? 'selected'
          : 'unselected'} · Remove pressed: {removed()}
      </Caption>
    </View>
  )
}

function InputChipDemo() {
  const recipients = ['alice@example.com', 'bob@example.com', 'carol@example.com']
  const index = signal(0)
  const removed = signal(0)
  return (
    <View class="flex-col gap-3">
      <Row>
        <Chip
          variant="input"
          label={recipients[index()]}
          onDelete={() => {
            removed.update(n => n + 1)
            index.update(i => (i + 1) % recipients.length)
          }}
          testID="demo-chip-input"
        />
      </Row>
      <Caption testID="demo-chip-input-caption">Recipients removed: {removed()}</Caption>
    </View>
  )
}

function InputAvatarChipDemo() {
  const md = useMaterialTheme()
  const index = signal(0)
  const people = ['Ada Lovelace', 'Grace Hopper', 'Alan Turing']
  return (
    <View class="flex-col gap-3">
      <Row>
        <Chip
          variant="input"
          label={people[index()]}
          avatar={(
            <View
              style={{
                width: '100%',
                height: '100%',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: md.sys.color.primary(),
              }}
            >
              <Text style={{
                ...typeStyleFrom(md, 'labelSmall'),
                color: md.sys.color.onPrimary(),
              }}
              >{people[index()].charAt(0)}
              </Text>
            </View>
          )}
          onDelete={() => index.update(i => (i + 1) % people.length)}
          testID="demo-chip-input-avatar"
        />
      </Row>
      <Caption>24dp avatar, 12dp corners, 4dp from the leading edge.</Caption>
    </View>
  )
}

function SuggestionChipDemo() {
  const presses = signal(0)
  return (
    <View class="flex-col gap-3">
      <Row>
        <Chip
          variant="suggestion"
          label="Sounds good!"
          onPress={() => presses.update(n => n + 1)}
          testID="demo-chip-suggestion"
        />
      </Row>
      <Caption testID="demo-chip-suggestion-caption">Suggestion pressed: {presses()}</Caption>
    </View>
  )
}

function ElevatedSuggestionChipDemo() {
  const presses = signal(0)
  return (
    <View class="flex-col gap-3">
      <Row>
        <Chip
          variant="suggestion"
          elevated
          label="Maybe later"
          onPress={() => presses.update(n => n + 1)}
          testID="demo-chip-elevated-suggestion"
        />
      </Row>
      <Caption testID="demo-chip-elevated-suggestion-caption">
        Elevated suggestion pressed: {presses()}
      </Caption>
    </View>
  )
}

function ChipGroupDemo() {
  const md = useMaterialTheme()
  const filters = signal<Record<string, boolean>>({ sale: true, free: false, pickup: false })
  const toggle = (id: string) => () =>
    filters.update(current => ({ ...current, [id]: !current[id] }))
  const many = [
    'News',
    'Sports',
    'Culture',
    'Technology',
    'Science',
    'Travel',
    'Food',
    'Music',
  ]
  return (
    <View class="flex-col gap-4">
      <View>
        <Text style={{
          ...typeStyleFrom(md, 'labelMedium'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        >Single line
        </Text>
        <ChipGroup
          class="mt-2"
          testID="demo-chip-group-line"
          items={[
            {
              id: 'sale',
              variant: 'filter',
              label: 'On sale',
              selected: filters().sale,
              onPress: toggle('sale'),
              testID: 'demo-chip-group-sale',
            },
            {
              id: 'free',
              variant: 'filter',
              label: 'Free delivery',
              selected: filters().free,
              onPress: toggle('free'),
              testID: 'demo-chip-group-free',
            },
            {
              id: 'pickup',
              variant: 'filter',
              label: 'Pickup',
              selected: filters().pickup,
              onPress: toggle('pickup'),
              testID: 'demo-chip-group-pickup',
            },
          ]}
        />
      </View>
      <View>
        <Text style={{
          ...typeStyleFrom(md, 'labelMedium'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        >Reflow
        </Text>
        <ChipGroup
          class="mt-2"
          testID="demo-chip-group-reflow"
          items={many.map(label => ({
            id: label,
            variant: 'suggestion' as const,
            label,
            testID: `demo-chip-group-${label}`,
          }))}
        />
      </View>
      <Caption testID="demo-chip-group-caption">
        Single line: {['sale', 'free', 'pickup'].filter(id => filters()[id]).length} selected ·
        reflow shows eight suggestions
      </Caption>
    </View>
  )
}

export const entry: Entry = {
  id: 'chips',
  section: 'components',
  group: 'Selection',
  title: 'Chips',
  description:
    'Chips help people enter information, make selections, filter content, or trigger actions.',
  spec: 'components/chips',
  examples: [
    {
      id: 'assist',
      title: 'Assist',
      source: 'catalog',
      Demo: AssistChipDemo,
    },
    {
      id: 'elevated-assist',
      title: 'Elevated assist',
      source: 'catalog',
      Demo: ElevatedAssistChipDemo,
    },
    {
      id: 'filter',
      title: 'Filter',
      source: 'catalog',
      Demo: FilterChipDemo,
    },
    {
      id: 'elevated-filter',
      title: 'Elevated filter',
      source: 'catalog',
      Demo: ElevatedFilterChipDemo,
    },
    {
      id: 'filter-with-leading-icon',
      title: 'Filter with leading icon',
      description: 'The checkmark swapped for a leading icon.',
      source: 'catalog',
      Demo: FilterLeadingIconChipDemo,
    },
    {
      id: 'filter-with-trailing-icon',
      title: 'Filter with trailing icon',
      description: 'Selection and Remove are separate controls.',
      source: 'catalog',
      Demo: FilterTrailingIconChipDemo,
    },
    {
      id: 'input',
      title: 'Input',
      source: 'catalog',
      Demo: InputChipDemo,
    },
    {
      id: 'input-with-avatar',
      title: 'Input with avatar',
      source: 'catalog',
      Demo: InputAvatarChipDemo,
    },
    {
      id: 'suggestion',
      title: 'Suggestion',
      source: 'catalog',
      Demo: SuggestionChipDemo,
    },
    {
      id: 'elevated-suggestion',
      title: 'Elevated suggestion',
      source: 'catalog',
      Demo: ElevatedSuggestionChipDemo,
    },
    {
      id: 'corner-morphing',
      title: 'Corner morphing',
      description: 'A filter chip morphs its corner radius between unselected, selected and pressed states.',
      source: 'catalog',
      Demo: CornerMorphingChipDemo,
    },
    {
      id: 'chip-group',
      title: 'Chip group',
      description: 'A single-line group, and a group that reflows onto more lines.',
      source: 'catalog',
      Demo: ChipGroupDemo,
    },
  ],
}
