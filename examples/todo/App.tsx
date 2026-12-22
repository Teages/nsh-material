/**
 * MD3 Expressive — a one-file sample app.
 *
 * Everything here is built from the `nsh-material` module (the repository
 * root's `src/`, installed by path in `nsh.json`) plus the nsh core API: one signals store, three destinations behind a
 * `NavigationBar`, and the components doing the rendering. It is the
 * smallest complete consumer of the library that still shows the pieces
 * working together:
 *
 * - Today: daily progress card (wavy `LinearProgress`), filter `Chip`s, a
 *   task list (`Card` + `Checkbox` + `IconButton`), and a `Fab` — extended
 *   in the window's lower-right corner below 840dp, contained in the
 *   expanded rail header above it (the hub's placement rule) — that opens a
 *   form `Dialog` (`TextField` + disabled-until-typed Add).
 * - Insights: `Tabs` switching the range of `Card` + `LinearProgress` stats.
 * - Settings: `List` rows with `Switch`, a labeled `Slider`, a reset
 *   `Button`.
 * - Chrome: `TopAppBar`, `NavigationSuite` (bar → collapsed rail → expanded
 *   rail across the 600/840dp classes, with a `Badge` on Today; the drawer
 *   stays an explicit `layout="drawer"` opt-in), and one `SnackbarHost`
 *   that carries the undo for a removed task.
 *
 * Run it in a window (hot reload), or headlessly by feeding steps on stdin:
 *
 *     nsh dev examples/todo/App.tsx
 *     nsh test examples/todo/App.tsx   # await app.texts()
 *
 * It mounts under the shipped baseline theme and follows the host
 * appearance, exactly like the catalog app does. It is not an export of the
 * module (the root `nsh.json` exports only `src/index.ts`): it consumes
 * `nsh-material` through this directory's `nsh.json`
 * (`{"nsh-material": {"path": "../.."}}`) and `nsh.lock`, like any app that
 * installs a tag.
 */

import type { JSX } from 'nsh'
import type { NavigationBarItem, SnackbarEntry } from 'nsh-material'

import {
  colorScheme,
  computed,
  mount,
  Scroll,
  signal,
  Text,
  View,
  windowSize,
} from 'nsh'

import {
  Badge,
  Button,
  Card,
  Checkbox,
  Chip,
  darkSys,
  Dialog,
  Fab,
  IconButton,
  lightSys,
  LinearProgress,
  List,
  ListItem,
  materialRef,
  MaterialThemeProvider,
  NavigationSuite,
  navigationSuiteRailVariant,
  Slider,
  SnackbarHost,
  spacing,
  Switch,
  Tabs,
  TextField,
  TopAppBar,
  typeStyleFrom,
  useMaterialTheme,
  withAlpha,
} from 'nsh-material'

import { TodoIcon, todoIcon } from './icons'

/* ═══════════════════════════════════════════════════════════════════════
 * Data
 * ═══════════════════════════════════════════════════════════════════════ */

type Destination = 'today' | 'insights' | 'settings'
type Filter = 'all' | 'active' | 'done'
type InsightsRange = 'week' | 'all'

interface Task {
  /** Stable row identity (the `<Each>` key). */
  id: number
  title: string
  done: boolean
}

/** What the app starts with; "Reset demo data" restores it. */
const INITIAL_TASKS: Task[] = [
  { id: 1, title: 'Write the app shell', done: true },
  { id: 2, title: 'Wire the theme provider', done: true },
  { id: 3, title: 'Add the task list', done: false },
  { id: 4, title: 'Try the filter chips', done: false },
  { id: 5, title: 'Check the undo snackbar', done: false },
]

/** Seeded earlier weeks, so the "All time" tab has something to show. */
const HISTORY_DONE = 41
const HISTORY_TOTAL = 63

/** A seeded week for the insights chart (the demo has no history store). */
const WEEK_BARS: { day: string, value: number }[] = [
  { day: 'Mon', value: 0.5 },
  { day: 'Tue', value: 0.75 },
  { day: 'Wed', value: 0.25 },
  { day: 'Thu', value: 1 },
  { day: 'Fri', value: 0.6 },
  { day: 'Sat', value: 0.15 },
  { day: 'Sun', value: 0.35 },
]

/** The FAB's margin from the edges and the medium FAB's height. */
const FAB_OFFSET = 16
const FAB_HEIGHT = 56
/** The hub's snackbar rule: a snackbar appears ABOVE a FAB, never over it. */
const SNACKBAR_OVER_FAB = FAB_OFFSET + FAB_HEIGHT + 8
/** Keeps the single column readable on very wide windows. */
const CONTENT_MAX_WIDTH = 840

const FILTERS: { id: Filter, label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'active', label: 'Active' },
  { id: 'done', label: 'Done' },
]

/* ═══════════════════════════════════════════════════════════════════════
 * Theme root + entry
 * ═══════════════════════════════════════════════════════════════════════ */

/** The library ships layers, not a chosen appearance: follow the host. */
function BaselineTheme(props: { children?: JSX.Element }): JSX.Element {
  return (
    <MaterialThemeProvider
      reference={materialRef}
      system={colorScheme() === 'dark'
        ? darkSys
        : lightSys}
    >
      {props.children}
    </MaterialThemeProvider>
  )
}

mount(() => (
  <BaselineTheme>
    <DemoApp />
  </BaselineTheme>
))

/* ═══════════════════════════════════════════════════════════════════════
 * The store + chrome
 * ═══════════════════════════════════════════════════════════════════════ */

function DemoApp() {
  const md = useMaterialTheme()
  const destination = signal<Destination>('today')
  const tasks = signal<Task[]>(INITIAL_TASKS.map(task => ({ ...task })))
  const filter = signal<Filter>('all')
  const draft = signal('')
  const queue = signal<SnackbarEntry[]>([])
  const reminders = signal(true)
  const dense = signal(false)
  const goal = signal(6)
  const addOpen = signal(false)

  let nextTaskId = 100
  let nextSnackId = 0
  /** What the undo action restores (one deep, like a real snackbar). */
  let removed: { task: Task, index: number } | null = null

  const remaining = computed(() => tasks().filter(task => !task.done).length)
  const done = computed(() => tasks().length - remaining())
  const ratio = computed(() =>
    tasks().length === 0
      ? 0
      : done() / tasks().length,
  )
  const visibleTasks = computed(() =>
    tasks().filter(task =>
      filter() === 'all'
        ? true
        : filter() === 'done'
          ? task.done
          : !task.done,
    ),
  )

  const destinations = computed((): NavigationBarItem[] => [
    {
      id: 'today',
      label: 'Today',
      icon: todoIcon('home'),
      badge: remaining() > 0
        ? <Badge count={remaining()} />
        : undefined,
    },
    {
      id: 'insights',
      label: 'Insights',
      icon: todoIcon('star'),
    },
    {
      id: 'settings',
      label: 'Settings',
      icon: todoIcon('settings'),
    },
  ])

  /** The suite's own expanded-rail decision, read here for the FAB placement. */
  const expandedWindow = computed(() =>
    navigationSuiteRailVariant(windowSize().width) === 'expanded',
  )
  /**
   * Expanded windows put the FAB in the expanded rail header (upper left), so
   * the floating corner one only exists below that class, on Today's page.
   */
  const cornerFab = computed(() =>
    !expandedWindow() && destination() === 'today',
  )

  function notify(message: string, actionLabel?: string) {
    nextSnackId += 1
    queue.set([
      {
        id: `snack-${nextSnackId}`,
        message,
        actionLabel,
        duration: actionLabel
          ? 6000
          : 3000,
      },
    ])
  }

  function dismissSnack(id: string) {
    queue.update(list => list.filter(entry => entry.id !== id))
  }

  /** The FAB opens the dialog on an empty field, so it remounts unaware. */
  function openAddDialog() {
    draft.set('')
    addOpen.set(true)
  }

  function confirmAdd() {
    const text = draft().trim()
    if (text === '')
      return
    tasks.update(list => [
      { id: nextTaskId++, title: text, done: false },
      ...list,
    ])
    draft.set('')
    addOpen.set(false)
    notify(`Added “${text}”`)
  }

  function toggleTask(id: number) {
    tasks.update(list => list.map(task =>
      task.id === id
        ? { ...task, done: !task.done }
        : task,
    ))
  }

  function removeTask(id: number) {
    const list = tasks()
    const index = list.findIndex(task => task.id === id)
    if (index < 0)
      return
    removed = { task: list[index], index }
    tasks.set([
      ...list.slice(0, index),
      ...list.slice(index + 1),
    ])
    notify(`Removed “${list[index].title}”`, 'Undo')
  }

  /** SnackbarHost reports the action, then the dismissal of the same id. */
  function undoRemove() {
    const pending = removed
    removed = null
    if (pending === null)
      return
    tasks.update((list) => {
      const next = [...list]
      next.splice(Math.min(pending.index, next.length), 0, pending.task)
      return next
    })
  }

  function resetDemo() {
    tasks.set(INITIAL_TASKS.map(task => ({ ...task })))
    filter.set('all')
    draft.set('')
    goal.set(6)
    notify('Demo data reset')
  }

  function setDense(next: boolean) {
    dense.set(next)
    notify(next
      ? 'Compact rows on'
      : 'Compact rows off')
  }

  return (
    <View
      class="flex-1 flex-col pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)]"
      style={{
        backgroundColor: md.sys.color.surface(),
      }}
      testID="app-root"
    >
      {/* NavigationSuite owns the M3 window size classes: the same items are
          a bottom bar in compact windows, a collapsed rail in medium ones and
          an expanded rail in expanded ones (M3 Expressive's default; the
          drawer stays an explicit layout="drawer" opt-in). The pages are its
          content pane, so a resize swaps the chrome around them instead of
          remounting them. */}
      <NavigationSuite
        items={destinations()}
        value={destination()}
        onChange={id => destination.set(id as Destination)}
        header={expandedWindow()
          ? (
              // Expanded: the hub's "upper left corner, like in the
              // navigation rail" — an extended FAB in the expanded rail
              // header, shown on every destination (the header is chrome). The
              // caller keeps one space100 below the FAB to match the 16dp
              // spacing of the corner FAB.
              <View style={{
                paddingBottom: spacing('space100'),
              }}
              >
                <Fab
                  size="small"
                  icon={todoIcon('add')}
                  accessibilityLabel="Add task"
                  label="Add task"
                  onPress={openAddDialog}
                  testID="fab-add"
                />
              </View>
            )
          : undefined}
        testID="navigation"
      >
        <View class="relative flex-1 flex-col">
          <View class="flex-1 flex-col items-center">
            <View
              class="flex-1 flex-col"
              style={{ width: '100%', maxWidth: CONTENT_MAX_WIDTH }}
            >
              {/* The bar shares the column's width, so its title and actions
                  line up with the content below on wide windows. */}
              <TopAppBar
                title="MD3 Sample"
                size="small"
                actions={[
                  <IconButton
                    icon={todoIcon('more-horiz')}
                    accessibilityLabel="More actions"
                    onPress={() => notify('The action overflow would open here')}
                  />,
                ]}
              />

              <View class="relative flex-1 flex-col">
                <If when={destination() === 'today'}>
                  {() => (
                    <TodayPage
                      tasks={() => visibleTasks()}
                      dense={() => dense()}
                      filter={() => filter()}
                      remaining={() => remaining()}
                      done={() => done()}
                      total={() => tasks().length}
                      ratio={() => ratio()}
                      onFilter={next => filter.set(next)}
                      onToggle={toggleTask}
                      onRemove={removeTask}
                    />
                  )}
                </If>
                <If when={destination() === 'insights'}>
                  {() => (
                    <InsightsPage
                      done={() => done()}
                      total={() => tasks().length}
                    />
                  )}
                </If>
                <If when={destination() === 'settings'}>
                  {() => (
                    <SettingsPage
                      reminders={() => reminders()}
                      dense={() => dense()}
                      goal={() => goal()}
                      onReminders={(next) => {
                        reminders.set(next)
                        notify(next
                          ? 'Reminders on'
                          : 'Reminders off')
                      }}
                      onDense={setDense}
                      onGoal={next => goal.set(next)}
                      onReset={resetDemo}
                    />
                  )}
                </If>

                {/* Inside the content column, so it rests just above the
                    bottom bar (or the window edge on wide layouts), and
                    lifted over the corner FAB when that one is mounted
                    (the hub: snackbars appear above FABs, never over). */}
                <SnackbarHost
                  queue={queue()}
                  onDismiss={dismissSnack}
                  onAction={undoRemove}
                  style={{
                    bottom: cornerFab()
                      ? SNACKBAR_OVER_FAB
                      : FAB_OFFSET,
                  }}
                  testID="snackbar-host"
                />
              </View>
            </View>
          </View>

          {/* Compact and medium windows: the FAB belongs to the window's
              lower-right corner (the hub's placement there), not to the
              840dp column the content caps at — so it anchors to the
              suite's full-width content pane, which already sits above the
              bar (or beside the rail). */}
          <If when={cornerFab()}>
            <Fab
              size="small"
              icon={todoIcon('add')}
              label="Add task"
              accessibilityLabel="Add task"
              onPress={openAddDialog}
              class="absolute right-4 z-10"
              style={{ bottom: FAB_OFFSET }}
              testID="fab-add"
            />
          </If>
        </View>
      </NavigationSuite>

      <Dialog
        open={addOpen()}
        headline="New task"
        onDismiss={() => addOpen.set(false)}
        form={(
          <TextField
            variant="outlined"
            label="Task name"
            value={draft()}
            onChange={({ value }) => draft.set(value)}
            autoFocus
            testID="new-task-field"
          />
        )}
        confirm={{
          label: 'Add',
          onPress: confirmAdd,
          // An empty name has nothing to add (the hub's disabled confirm).
          disabled: draft().trim() === '',
        }}
        dismiss={{
          label: 'Cancel',
          onPress: () => addOpen.set(false),
        }}
        testID="new-task-dialog"
      >
        What do you want to get done?
      </Dialog>
    </View>
  )
}

/* ═══════════════════════════════════════════════════════════════════════
 * Pages
 * ═══════════════════════════════════════════════════════════════════════ */

function TodayPage(props: {
  tasks: () => Task[]
  dense: () => boolean
  filter: () => Filter
  remaining: () => number
  done: () => number
  total: () => number
  ratio: () => number
  onFilter: (filter: Filter) => void
  onToggle: (id: number) => void
  onRemove: (id: number) => void
}) {
  const md = useMaterialTheme()
  return (
    <View class="flex-1 flex-col">
      <Scroll class="flex-1" contentClass="gap-4 px-4 pt-2 pb-24" testID="today-scroll">
        <View class="flex-col gap-1 px-1 pt-2">
          <Text style={{
            ...typeStyleFrom(md, 'headlineMedium'),
            color: md.sys.color.onSurface(),
          }}
          >
            Today
          </Text>
          <Text style={{
            ...typeStyleFrom(md, 'bodyMedium'),
            color: md.sys.color.onSurfaceVariant(),
          }}
          >
            {props.remaining() === 0
              ? 'Everything is done — enjoy the quiet.'
              : `${props.remaining()} task${props.remaining() === 1
                ? ''
                : 's'} left`}
          </Text>
        </View>

        <Card variant="elevated" class="flex-col gap-3">
          <View class="flex-row items-center justify-between">
            <View class="flex-col gap-1">
              <Text style={{
                ...typeStyleFrom(md, 'labelLarge'),
                color: md.sys.color.onSurfaceVariant(),
              }}
              >
                Daily progress
              </Text>
              <Text style={{
                ...typeStyleFrom(md, 'headlineSmall'),
                color: md.sys.color.onSurface(),
              }}
              >
                {props.done()}
                {' / '}
                {props.total()}
              </Text>
            </View>
            <TodoIcon name="check-circle" size={32} color={md.sys.color.primary()} />
          </View>
          <LinearProgress value={props.ratio()} shape="wavy" accessibilityLabel="Daily progress" />
          <Text style={{
            ...typeStyleFrom(md, 'bodySmall'),
            color: md.sys.color.onSurfaceVariant(),
          }}
          >
            {Math.round(props.ratio() * 100)}
            % complete
          </Text>
        </Card>

        <View class="flex-row flex-wrap gap-2 px-1">
          <Each of={FILTERS} key={entry => entry.id}>
            {entry => (
              <Chip
                variant="filter"
                label={entry().label}
                selected={props.filter() === entry().id}
                onPress={() => props.onFilter(entry().id)}
                testID={`filter-${entry().id}`}
              />
            )}
          </Each>
        </View>

        <Card
          variant="filled"
          class="flex-col"
          style={{
            paddingLeft: 8,
            paddingRight: 8,
            paddingTop: 8,
            paddingBottom: 8,
            gap: 2,
          }}
        >
          <If when={props.tasks().length === 0}>
            <View class="flex-col items-center gap-2 py-8">
              <TodoIcon
                name={props.total() === 0
                  ? 'add'
                  : 'search'}
                size={32}
                color={md.sys.color.onSurfaceVariant()}
              />
              <Text style={{
                ...typeStyleFrom(md, 'bodyMedium'),
                color: md.sys.color.onSurfaceVariant(),
              }}
              >
                {props.total() === 0
                  ? 'No tasks yet — add one with the FAB'
                  : 'Nothing matches this filter'}
              </Text>
            </View>
          </If>
          <Each of={props.tasks()} key={task => task.id}>
            {task => (
              <TaskRow
                task={task()}
                dense={props.dense()}
                onToggle={props.onToggle}
                onRemove={props.onRemove}
              />
            )}
          </Each>
        </Card>
      </Scroll>
    </View>
  )
}

function TaskRow(props: {
  task: Task
  dense: boolean
  onToggle: (id: number) => void
  onRemove: (id: number) => void
}) {
  const md = useMaterialTheme()
  return (
    <View class={props.dense
      ? 'flex-row items-center gap-1 py-0.5'
      : 'flex-row items-center gap-1 py-1'}
    >
      <Checkbox
        checked={props.task.done}
        onChange={() => props.onToggle(props.task.id)}
        accessibilityLabel={props.task.title}
        testID={`task-check-${props.task.id}`}
      />
      <Text
        class="flex-1"
        style={{
          ...typeStyleFrom(md, 'bodyLarge'),
          color: props.task.done
            ? md.sys.color.onSurfaceVariant()
            : md.sys.color.onSurface(),
          textDecorationLine: props.task.done
            ? 'line-through'
            : 'none',
        }}
      >
        {props.task.title}
      </Text>
      <IconButton
        icon={todoIcon('close')}
        accessibilityLabel={`Remove ${props.task.title}`}
        onPress={() => props.onRemove(props.task.id)}
        testID={`task-remove-${props.task.id}`}
      />
    </View>
  )
}

function InsightsPage(props: {
  done: () => number
  total: () => number
}) {
  const md = useMaterialTheme()
  const range = signal<InsightsRange>('week')
  const done = () => range() === 'week'
    ? props.done()
    : props.done() + HISTORY_DONE
  const total = () => range() === 'week'
    ? props.total()
    : props.total() + HISTORY_TOTAL
  const ratio = () => total() === 0
    ? 0
    : done() / total()

  return (
    <Scroll class="flex-1" contentClass="gap-4 px-4 pt-2 pb-24" testID="insights-scroll">
      <View class="flex-col gap-1 px-1 pt-2">
        <Text style={{
          ...typeStyleFrom(md, 'headlineMedium'),
          color: md.sys.color.onSurface(),
        }}
        >
          Insights
        </Text>
        <Text style={{
          ...typeStyleFrom(md, 'bodyMedium'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        >
          The same tasks, counted two ways.
        </Text>
      </View>

      <Tabs
        variant="secondary"
        items={[
          { id: 'week', label: 'This week' },
          { id: 'all', label: 'All time' },
        ]}
        value={range()}
        onChange={id => range.set(id as InsightsRange)}
        testID="insights-range"
      />

      <Card variant="elevated" class="flex-col gap-3">
        <Text style={{
          ...typeStyleFrom(md, 'labelLarge'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        >
          Completion
        </Text>
        <Text style={{
          ...typeStyleFrom(md, 'headlineLarge'),
          color: md.sys.color.onSurface(),
        }}
        >
          {Math.round(ratio() * 100)}
          %
        </Text>
        <LinearProgress value={ratio()} accessibilityLabel="Completion" />
        <Text style={{
          ...typeStyleFrom(md, 'bodySmall'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        >
          {done()}
          {' of '}
          {total()}
          {' tasks done'}
        </Text>
      </Card>

      <View class="flex-row gap-3">
        <StatTile label="Done" value={String(done())} tone="primary" />
        <StatTile label="Left" value={String(total() - done())} tone="tertiary" />
      </View>

      <Card variant="filled" class="flex-col gap-3">
        <View class="flex-row items-center justify-between">
          <Text style={{
            ...typeStyleFrom(md, 'labelLarge'),
            color: md.sys.color.onSurfaceVariant(),
          }}
          >
            Last 7 days
          </Text>
          <Text style={{
            ...typeStyleFrom(md, 'labelSmall'),
            color: md.sys.color.onSurfaceVariant(),
          }}
          >
            Sandbox history
          </Text>
        </View>
        <View class="flex-row items-end gap-2" style={{ height: 88 }}>
          <Each of={WEEK_BARS} key={bar => bar.day}>
            {bar => (
              <View class="flex-1 flex-col justify-end" style={{ height: '100%' }}>
                <View
                  style={{
                    height: 8 + bar().value * 72,
                    borderRadius: 10,
                    backgroundColor: bar().value === 1
                      ? md.sys.color.primary()
                      : withAlpha(md.sys.color.primary(), 0.4),
                  }}
                />
              </View>
            )}
          </Each>
        </View>
        <View class="flex-row gap-2">
          <Each of={WEEK_BARS} key={bar => bar.day}>
            {bar => (
              <Text
                class="flex-1 text-center"
                style={{
                  ...typeStyleFrom(md, 'labelSmall'),
                  color: md.sys.color.onSurfaceVariant(),
                }}
              >
                {bar().day}
              </Text>
            )}
          </Each>
        </View>
      </Card>

      <Card variant="filled" class="flex-row items-start gap-3">
        <TodoIcon name="info" size={24} color={md.sys.color.primary()} />
        <Text
          class="flex-1"
          style={{
            ...typeStyleFrom(md, 'bodyMedium'),
            color: md.sys.color.onSurfaceVariant(),
          }}
        >
          Every number here reads the same tasks signal the Today page writes
          — there is no second store.
        </Text>
      </Card>
    </Scroll>
  )
}

function StatTile(props: {
  label: string
  value: string
  tone: 'primary' | 'tertiary'
}) {
  const md = useMaterialTheme()
  const background = props.tone === 'primary'
    ? md.sys.color.primaryContainer()
    : md.sys.color.tertiaryContainer()
  const foreground = props.tone === 'primary'
    ? md.sys.color.onPrimaryContainer()
    : md.sys.color.onTertiaryContainer()
  return (
    <Card
      variant="filled"
      class="flex-1 flex-col gap-1"
      style={{ backgroundColor: background }}
    >
      <Text style={{
        ...typeStyleFrom(md, 'labelMedium'),
        color: foreground,
      }}
      >
        {props.label}
      </Text>
      <Text style={{
        ...typeStyleFrom(md, 'headlineSmall'),
        color: foreground,
      }}
      >
        {props.value}
      </Text>
    </Card>
  )
}

function SettingsPage(props: {
  reminders: () => boolean
  dense: () => boolean
  goal: () => number
  onReminders: (next: boolean) => void
  onDense: (next: boolean) => void
  onGoal: (next: number) => void
  onReset: () => void
}) {
  const md = useMaterialTheme()
  return (
    <Scroll class="flex-1" contentClass="gap-4 px-4 pt-2 pb-24" testID="settings-scroll">
      <View class="flex-col gap-1 px-1 pt-2">
        <Text style={{
          ...typeStyleFrom(md, 'headlineMedium'),
          color: md.sys.color.onSurface(),
        }}
        >
          Settings
        </Text>
        <Text style={{
          ...typeStyleFrom(md, 'bodyMedium'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        >
          Preferences for the demo — compact rows applies on Today.
        </Text>
      </View>

      <List
        class="overflow-hidden border"
        style={{
          borderColor: md.sys.color.outlineVariant(),
          borderRadius: md.sys.shape.corner.medium(),
        }}
        testID="settings-list"
      >
        <ListItem
          headline="Reminders"
          supporting="A nudge before the day ends"
          leading={todoIcon('bell')}
          trailing={(
            <Switch
              checked={props.reminders()}
              onChange={props.onReminders}
              accessibilityLabel="Reminders"
              testID="switch-reminders"
            />
          )}
          testID="row-reminders"
        />
        <ListItem
          headline="Compact rows"
          supporting="Fit more tasks on screen"
          leading={todoIcon('menu')}
          trailing={(
            <Switch
              checked={props.dense()}
              onChange={props.onDense}
              accessibilityLabel="Compact rows"
              testID="switch-dense"
            />
          )}
          testID="row-dense"
        />
      </List>

      <Card variant="filled" class="flex-col gap-3">
        <View class="flex-row items-center justify-between">
          <Text style={{
            ...typeStyleFrom(md, 'labelLarge'),
            color: md.sys.color.onSurface(),
          }}
          >
            Daily goal
          </Text>
          <Text style={{
            ...typeStyleFrom(md, 'labelLarge'),
            color: md.sys.color.primary(),
          }}
          >
            {props.goal()}
            {props.goal() === 1
              ? ' task'
              : ' tasks'}
          </Text>
        </View>
        <Slider
          value={props.goal()}
          min={1}
          max={12}
          step={1}
          labeled
          onChange={props.onGoal}
          accessibilityLabel="Daily goal"
          testID="goal-slider"
        />
        <Text style={{
          ...typeStyleFrom(md, 'bodySmall'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        >
          Drag the handle: the value indicator shows the goal while you drag.
        </Text>
      </Card>

      <Button
        variant="outlined"
        icon={todoIcon('refresh')}
        label="Reset demo data"
        fullWidth
        onPress={props.onReset}
        testID="reset-demo"
      />

      <Card variant="outlined" class="flex-col gap-2">
        <Text style={{
          ...typeStyleFrom(md, 'titleMedium'),
          color: md.sys.color.onSurface(),
        }}
        >
          About
        </Text>
        <Text style={{
          ...typeStyleFrom(md, 'bodyMedium'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        >
          A one-file sample app built with the Material 3 Expressive component
          library for nsh. The theme follows the host appearance, so this page
          flips with the system too.
        </Text>
      </Card>
    </Scroll>
  )
}
