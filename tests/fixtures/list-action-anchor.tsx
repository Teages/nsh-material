/**
 * Test fixture for tests/components/list/list-action-anchor.test.tsx — a `ListItemAction` that
 * anchors a `<Menu>` through its `ref` and reports `expanded` while the menu is open. The row sits
 * in a List, so the action's one node is at once the flat keyboard run's stop and the caller's
 * anchor. Lives in tests/fixtures/.
 *
 * The anchor is a signal, not a `let`: the Menu reads it from JSX once its surface mounts, on
 * each open (an inline descriptor that reads `open` builds the action row anew on every flip, so
 * the node it hands over changes too).
 */

import type { ViewRef } from 'nsh'
import { mount, signal, Text, View } from 'nsh'
import { List, ListItem, Menu, MenuItem } from '../../src/index'
import { testIcon } from '../icon-helper'
import { BaselineTheme } from './test-theme'

const ROW_TEXT = { fontSize: 14, lineHeight: 20, color: '#000000' }

function ActionAnchorApp() {
  const open = signal(false)
  const anchor = signal<ViewRef | undefined>(undefined)
  const picked = signal('none')
  const chosen = signal('none')
  return (
    <View style={{
      flex: 1,
      backgroundColor: '#ffffff',
      padding: 16,
      rowGap: 8,
    }}
    >
      <List testID="aa">
        <ListItem
          headline="Quarterly report"
          supporting="Draft · 2 MB"
          onPress={() => picked.set('primary')}
          actions={[
            {
              accessibilityLabel: 'More options',
              content: testIcon('more-vert'),
              testID: 'aa-more',
              ref: node => anchor.set(node),
              expanded: open(),
              onPress: () => open.update(value => !value),
            },
            {
              accessibilityLabel: 'Archive report',
              content: testIcon('download'),
              onPress: () => picked.set('archive'),
            },
          ]}
          testID="aa-row"
        />
      </List>
      <Menu
        open={open()}
        anchor={anchor()}
        onDismiss={() => open.set(false)}
        testID="aa-menu"
      >
        <MenuItem label="Rename" testID="aa-menu-rename" />
        <MenuItem label="Delete" testID="aa-menu-delete" />
      </Menu>
      <Text testID="c-aa" style={ROW_TEXT}>
        {`picked:${picked()} chosen:${chosen()}`}
      </Text>
      {/* A later control: what the pointer and the keyboard reach after the list. */}
      <View role="button" testID="dx-after" onPress={() => chosen.set('after')} style={{ padding: 8 }}>
        <Text style={ROW_TEXT}>After</Text>
      </View>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <ActionAnchorApp />
  </BaselineTheme>
))
