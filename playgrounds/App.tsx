/**
 * The playgrounds directory's entry — what `nsh dev playgrounds` opens: every
 * playground and the command that opens one. The shared `nsh.json` names it
 * so `nsh check playgrounds` and `nsh test playgrounds` cover the directory.
 * It is not a catalog: the docs site is.
 */

import { mount, Scroll, Text, View } from 'nsh'
import { List as CatalogList, ListItem, typeStyleFrom, useMaterialTheme } from 'nsh-material'
import { ThemeRoot } from './kit/theme'
import { GROUPS } from './registry'

function PlaygroundRow(props: { id: string, title: string, section: string }) {
  return (
    <ListItem
      headline={props.title}
      supporting={`nsh dev playgrounds/${props.id}/App.tsx · playgrounds/${props.id}`}
    />
  )
}

function Index() {
  const md = useMaterialTheme()
  return (
    <Scroll class="flex-1" contentClass="pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] gap-4 p-4">
      <Text style={{
        ...typeStyleFrom(md, 'headlineSmall'),
        color: md.sys.color.onSurface(),
      }}
      >
        nsh-material playgrounds
      </Text>
      {GROUPS.map(group => (
        <View class="flex-col gap-1">
          <Text style={{
            ...typeStyleFrom(md, 'titleSmall'),
            color: md.sys.color.onSurface(),
          }}
          >
            {group.title}
          </Text>
          <CatalogList>
            {group.entries.map(entry => (
              <PlaygroundRow id={entry.id} title={entry.title} section={entry.section} />
            ))}
          </CatalogList>
        </View>
      ))}
    </Scroll>
  )
}

mount(() => (
  <View class="flex-1 flex-col">
    <ThemeRoot>
      <Index />
    </ThemeRoot>
  </View>
))
