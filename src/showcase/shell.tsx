/**
 * Showcase shell — adaptive, signal-based navigation for the gallery.
 *
 * Two-level navigation with no nsh/base NavStack: the module `current`
 * signal holds the open category's id (`null` = home grid). `push(id)`
 * opens a category, `pop()` returns home; the active category's screen
 * mounts through `<If>` so its demos and their signals are disposed with
 * it on pop.
 *
 * Adaptive layout — ONE content tree. `windowSize()` from `nsh` is the
 * reactive width signal; a single `<If when={isWide()}>` (plus its mirror)
 * mounts exactly one chrome: the rail layout at ≥ 768 points, the bar
 * layout below. Both chromes place the same shared `<Content />` component,
 * so home/category screens exist exactly once and no testID, signal
 * subscription or running animation is duplicated across hidden trees.
 *
 * - md:   `NavigationRail` (Home + all 9 categories) + content. Home
 *         renders straight into the content pane (no second app bar); a
 *         category renders its own back-leading `TopAppBar` above its page.
 * - <md:  small `TopAppBar` ("MD3 Expressive") + content + `NavigationBar`
 *         with 5 destinations (Home + 4 representative categories) per the
 *         M3 3–5 guidance; the home grid reaches the rest. Selecting Home
 *         pops to the grid.
 *
 * The root view owns the safe-area insets once, for every form factor.
 */

import { Scroll, signal, Text, token, View, windowSize } from "nsh";
import { IconButton } from "../md3/button";
import { Card } from "../md3/card";
import { Icon } from "../md3/icon";
import { NavigationBar } from "../md3/navigation-bar";
import type { NavigationBarItem } from "../md3/navigation-bar";
import { NavigationRail } from "../md3/navigation-rail";
import { TopAppBar } from "../md3/top-app-bar";
import { CATEGORIES } from "./registry";
import type { Category } from "./registry";

/** The open category's id, or null for the home grid. Module-level so every
 * part of the shell (cards, rail, bar, back button) drives one source of
 * truth; the shell lives for the whole app run. */
const current = signal<string | null>(null);

/** Open a category by id. */
export const push = (id: string) => current.set(id);

/** Leave the open category, back to the home grid. */
export const pop = () => current.set(null);

/** The Tailwind `md:` breakpoint, from the reactive window width. */
const isWide = () => windowSize().width >= 768;

/** Handle a rail/bar destination press: Home pops, everything else pushes. */
const selectDestination = (id: string) => (id === "home" ? pop() : push(id));

/** Rail destinations: Home first, then every category (vertical space fits all). */
const RAIL_ITEMS: NavigationBarItem[] = [
  { id: "home", label: "Home", icon: "home" },
  ...CATEGORIES.map((category) => ({ id: category.id, label: category.title, icon: category.icon })),
];

/** Bar destinations: Home + 4 representative categories (M3: 3–5 items). */
const BAR_ITEMS: NavigationBarItem[] = [
  { id: "home", label: "Home", icon: "home" },
  ...["buttons", "inputs", "overlays", "theme"]
    .map((id) => CATEGORIES.find((category) => category.id === id))
    .filter((category): category is Category => category !== undefined)
    .map((category) => ({ id: category.id, label: category.title, icon: category.icon })),
];

/** Home: a greeting block and one filled card per category, two per row. */

/** CATEGORIES chunked into pairs: one flex row per pair gives the 2-equal-
 * columns-with-12px-gap layout the CSS `grid grid-cols-2 gap-3` would (the
 * nsh layout engine is flex-based, so grid classes render nothing). Built
 * once at module level, keyed by each row's first category id. */
const CATEGORY_ROWS: Category[][] = [];
for (let i = 0; i < CATEGORIES.length; i += 2) {
  CATEGORY_ROWS.push(CATEGORIES.slice(i, i + 2));
}

function HomeGrid() {
  return (
    <Scroll class="flex-1">
      <View class="flex-col gap-4 p-4">
        <View class="flex-col gap-1">
          <Text class="text-md-headline-md text-md-on-surface">Material 3 Expressive</Text>
          <Text class="text-md-body-md text-md-on-surface-variant">
            Component gallery — follows system light/dark
          </Text>
        </View>
        <View class="flex-col gap-3">
          <Each of={CATEGORY_ROWS} key={(row) => row[0].id}>
            {(row) => (
              <View class="flex-row gap-3">
                <Each of={row()} key={(category) => category.id}>
                  {(category) => (
                    <Card
                      variant="filled"
                      class="flex-1 items-start gap-2"
                      testID={`category-${category().id}`}
                      onPress={() => push(category().id)}
                    >
                      <Icon name={category().icon} size={24} color={token("md-primary")} />
                      <Text class="text-md-title-md text-md-on-surface">{category().title}</Text>
                      <Text class="text-md-body-sm text-md-on-surface-variant">
                        {category().description}
                      </Text>
                    </Card>
                  )}
                </Each>
              </View>
            )}
          </Each>
        </View>
      </View>
    </Scroll>
  );
}

/**
 * A category screen: the category's own back-leading app bar, a one-line
 * description, then the page itself. The page owns its scrolling (every
 * page root is a `<Scroll class="flex-1">`), so no wrapper scroll here.
 */
function CategoryScreen() {
  return (
    <If when={CATEGORIES.find((category) => category.id === current())}>
      {(category) => (
        <View class="flex-1 flex-col">
          <TopAppBar
            title={category().title}
            size="small"
            leading={
              <IconButton
                variant="standard"
                icon={<Icon name="arrow-back" size={24} />}
                onPress={pop}
                testID="back"
              />
            }
          />
          <Text class="px-4 pb-3 text-md-body-md text-md-on-surface-variant">
            {category().description}
          </Text>
          {category().Page({})}
        </View>
      )}
    </If>
  );
}

/** The content pane: home grid, or the pushed category's screen. */
function Content() {
  return (
    <If when={current()} else={<HomeGrid />}>
      {() => <CategoryScreen />}
    </If>
  );
}

/** Wide chrome: side rail + the content pane. Builds only when mounted. */
function WideChrome() {
  return (
    <View class="flex-1 flex-row">
      <NavigationRail
        items={RAIL_ITEMS}
        value={current() ?? "home"}
        onChange={selectDestination}
        testID="rail"
      />
      <View class="flex-1 flex-col">
        <Content />
      </View>
    </View>
  );
}

/** Narrow chrome: top bar + the content pane + bottom bar (fixed heights
 * around a flex-1 content column). Builds only when mounted. */
function NarrowChrome() {
  return (
    <View class="flex-1 flex-col">
      <TopAppBar title="MD3 Expressive" size="small" />
      <View class="flex-1 flex-col">
        <Content />
      </View>
      <NavigationBar items={BAR_ITEMS} value={current() ?? "home"} onChange={selectDestination} testID="nav" />
    </View>
  );
}

/** The showcase app: one adaptive chrome around one content tree. */
export function App() {
  return (
    <View class="flex-1 bg-md-surface pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)]">
      {/* Mirrored Ifs with function children: a branch's component only
          builds while its condition holds, so exactly one chrome (and one
          Content instance inside it) is ever mounted. */}
      <If when={isWide()}>{() => <WideChrome />}</If>
      <If when={!isWide()}>{() => <NarrowChrome />}</If>
    </View>
  );
}
