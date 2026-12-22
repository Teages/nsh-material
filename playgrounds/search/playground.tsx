/**
 * Search — the playground: `SearchBar` in place and `SearchView` behind a
 * trigger, one `component` knob selecting which. The query is the text the
 * subject starts with (the caller owns it) and the view's open flag is the
 * trigger's, so `query` remounts and `constrainWidth` remounts because
 * `SearchBar` picks its measuring structure at mount.
 */

import type { ViewRef } from 'nsh'
import { signal, View } from 'nsh'
import { Button, List, ListItem, SearchBar, SearchView } from 'nsh-material'
import { choice, definePlayground, text, toggle } from '../kit'
import { demoIcon } from '../kit/icons'
import { entry } from './entry'

const PLANETS = [
  { id: 'mercury', label: 'Mercury' },
  { id: 'venus', label: 'Venus' },
  { id: 'earth', label: 'Earth' },
  { id: 'mars', label: 'Mars' },
]

const UNITS = [
  { id: 'mg', label: 'Milligrams' },
  { id: 'g', label: 'Grams' },
  { id: 'kg', label: 'Kilograms' },
]

const RESULT_ITEMS: Record<string, readonly { id: string, label: string }[]> = {
  none: [],
  planets: PLANETS,
  units: UNITS,
}

const ICONS = {
  none: null,
  star: demoIcon('star'),
  favorite: demoIcon('favorite'),
} as const

/** The trailing actions the `trailingActions` knob composes (the hub's two-icon maximum). */
const TRAILING_ACTIONS: Record<string, readonly { icon: ReturnType<typeof demoIcon>, accessibilityLabel: string }[]> = {
  none: [],
  voice: [
    {
      icon: demoIcon('bell'),
      accessibilityLabel: 'Voice search',
    },
  ],
  two: [
    {
      icon: demoIcon('bell'),
      accessibilityLabel: 'Voice search',
    },
    {
      icon: demoIcon('more-vert'),
      accessibilityLabel: 'More search options',
    },
  ],
}

export const playground = definePlayground(entry, {
  knobs: {
    component: choice(['bar', 'view'], 'bar'),
    query: text('', { remount: true }),
    placeholder: text('Search planets'),
    variant: choice(['contained', 'divided'], 'contained'),
    layout: choice(['fullScreen', 'docked'], 'fullScreen'),
    leadingIcon: choice(['default', 'none', 'star', 'favorite'], 'default'),
    trailingIcon: choice(['default', 'none', 'star'], 'default'),
    trailingActions: choice(['none', 'voice', 'two'], 'none', {
      labels: { none: 'None', voice: 'One', two: 'Two' },
    }),
    resultItems: choice(['none', 'planets', 'units'], 'planets'),
    results: toggle(false, { label: 'Caller results' }),
    constrainWidth: toggle(true, { remount: true }),
    disabled: toggle(false),
  },
  render: (props, ctx) => {
    const open = signal(false)
    const query = signal(props.query)
    // The trigger the search view returns keyboard focus to after it closes.
    let trigger: ViewRef | undefined
    return (
      <View class="w-full flex-col items-center">
        <If when={props.component === 'bar'}>
          {() => (
            <SearchBar
              value={query()}
              placeholder={props.placeholder}
              variant={props.variant}
              leadingIcon={props.leadingIcon === 'default'
                ? undefined
                : ICONS[props.leadingIcon]}
              trailingIcon={props.trailingIcon === 'default'
                ? undefined
                : ICONS[props.trailingIcon]}
              trailingActions={TRAILING_ACTIONS[props.trailingActions].map(action => ({
                ...action,
                onPress: () => ctx.emit('onPress', action.accessibilityLabel),
              }))}
              disabled={props.disabled}
              constrainWidth={props.constrainWidth}
              onChange={(event) => {
                query.set(event.value)
                ctx.emit('onChange', event)
              }}
              onTrailingIconPress={() => ctx.emit('onTrailingIconPress')}
              onFocusChange={focused => ctx.emit('onFocusChange', focused)}
              onSubmit={next => ctx.emit('onSubmit', next)}
              testID={ctx.testID}
            />
          )}
        </If>
        <If when={props.component === 'view'}>
          {() => (
            <View class="flex-col items-center">
              <Button
                ref={node => (trigger = node)}
                variant="tonal"
                label="Open search"
                onPress={() => open.set(true)}
                testID={ctx.testID}
              />
              <SearchView
                open={open()}
                onOpenChange={(next) => {
                  open.set(next)
                  ctx.emit('onOpenChange', next)
                }}
                returnFocus={() => trigger?.focus()}
                query={query()}
                placeholder={props.placeholder}
                variant={props.variant}
                layout={props.layout}
                resultItems={props.results
                  ? undefined
                  : RESULT_ITEMS[props.resultItems].map(item => ({
                      ...item,
                      onPress: () => ctx.emit('onPress', item.label),
                    }))}
                results={props.results
                  ? (
                      <List testID={`${ctx.testID}-results`}>
                        <Each of={RESULT_ITEMS[props.resultItems]} key={item => item.id}>
                          {item => (
                            <ListItem
                              headline={item().label}
                              supporting="Caller-rendered row"
                              onPress={() => ctx.emit('onPress', item().label)}
                              testID={`${ctx.testID}-result-${item().id}`}
                            />
                          )}
                        </Each>
                      </List>
                    )
                  : undefined}
                onChange={(event) => {
                  query.set(event.value)
                  ctx.emit('onChange', event)
                }}
                onFocusChange={focused => ctx.emit('onFocusChange', focused)}
                onSubmit={next => ctx.emit('onSubmit', next)}
                testID={`${ctx.testID}-view`}
              />
            </View>
          )}
        </If>
      </View>
    )
  },
}, { fill: true, cell: 360 })
