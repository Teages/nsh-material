/**
 * Progressive spec-naming guard for component tokens.
 *
 * A family is added to MIGRATED only AFTER its `md.comp.*` paths follow the
 * M3 hub's row names and its non-color columns (size / shape / elevation /
 * state / font) exist as addressable tokens. The guard then fails if the family
 * drifts back to a legacy shape, so the migration cannot silently regress while
 * the remaining families are converted one at a time.
 *
 * Rules encoded here (all read from the DEFINITION trees, so the resolver and
 * the theme override surface cannot disagree):
 * 1. every leaf path of a migrated namespace starts with the spec prefix
 *    (Button: `comp.button.<variant|size>.…`, Card: `comp.<variant>Card.…`);
 * 2. legacy row segments (`content`, a row-level `stateLayer`, `toggle.*`)
 *    never come back;
 * 3. the rows that make a dimension "done" are present (a color row alone is
 *    not a migrated dimension).
 *
 * NOT in MIGRATED here:
 * - navigation-suite: composition-only, owns NO token set (the official
 *   nav-bar/rail/drawer sets are its override surface; see its header).
 * - badge/snackbar/... are covered above.
 * The androidx-only families (scroll-field, scrollbar, pull-to-refresh) are
 * registered with their androidx row names; their hub-era legacy bans are
 * skipped because there is no hub page for them.
 */

import { expect, test } from 'nsh/test'

import { BADGE_TOKENS } from '../../src/components/badge/tokens'
import { BOTTOM_SHEET_TOKENS } from '../../src/components/bottom-sheet/tokens'
import { BUTTON_GROUP_TOKENS } from '../../src/components/button-group/tokens'
import { ICON_BUTTON_TOKENS } from '../../src/components/button/icon-button-tokens'
import { BUTTON_TOKENS } from '../../src/components/button/tokens'
import { CARD_TOKEN_NAMES, CARD_TOKENS } from '../../src/components/card/tokens'
import { CAROUSEL_TOKENS } from '../../src/components/carousel/tokens'
import { CHECKBOX_TOKENS } from '../../src/components/checkbox/tokens'
import {
  ASSIST_CHIP_TOKENS,
  FILTER_CHIP_TOKENS,
  INPUT_CHIP_TOKENS,
  SUGGESTION_CHIP_TOKENS,
} from '../../src/components/chip/tokens'
import {
  DATE_INPUT_TOKEN_NAME,
  DATE_INPUT_TOKENS,
  DATE_PICKER_TOKEN_NAME,
  DATE_PICKER_TOKENS,
} from '../../src/components/date-picker/tokens'
import { DATE_RANGE_PICKER_TOKENS } from '../../src/components/date-range-picker/tokens'
import {
  DIALOG_TOKENS,
  FULL_SCREEN_DIALOG_TOKENS,
} from '../../src/components/dialog/tokens'
import { DIVIDER_TOKENS } from '../../src/components/divider/tokens'
import { TOOLBAR_TOKENS } from '../../src/components/docked-toolbar/tokens'
import {
  FAB_MENU_TOKEN_NAME,
  FAB_MENU_TOKENS,
} from '../../src/components/fab-menu/tokens'
import {
  EXTENDED_FAB_TOKENS,
  FAB_SPEC_TOKENS,
} from '../../src/components/fab/tokens'
import { LIST_TOKENS } from '../../src/components/list/tokens'
import { LOADING_INDICATOR_TOKENS } from '../../src/components/loading-indicator/tokens'
import { MENU_TOKENS } from '../../src/components/menu/tokens'
import { NAVIGATION_BAR_TOKENS } from '../../src/components/navigation-bar/tokens'
import { NAVIGATION_DRAWER_TOKENS } from '../../src/components/navigation-drawer/tokens'
import { NAVIGATION_RAIL_TOKENS } from '../../src/components/navigation-rail/tokens'
import { PROGRESS_TOKENS } from '../../src/components/progress/tokens'
import { PULL_TO_REFRESH_TOKENS } from '../../src/components/pull-to-refresh/tokens'
import { RADIO_TOKENS } from '../../src/components/radio/tokens'
import { RICH_TOOLTIP_TOKENS } from '../../src/components/rich-tooltip/tokens'
import { SCROLL_FIELD_TOKENS } from '../../src/components/scroll-field/tokens'
import { SCROLLBAR_TOKENS } from '../../src/components/scrollbar/tokens'
import { SEARCH_BAR_TOKENS } from '../../src/components/search-bar/tokens'
import { SEARCH_VIEW_TOKENS } from '../../src/components/search-view/tokens'
import { SEGMENTED_BUTTON_TOKENS } from '../../src/components/segmented-button/tokens'
import { SIDE_SHEET_TOKENS } from '../../src/components/side-sheet/tokens'
import { SLIDER_TOKENS } from '../../src/components/slider/tokens'
import { SNACKBAR_TOKENS } from '../../src/components/snackbar/tokens'
import { SPLIT_BUTTON_TOKENS } from '../../src/components/split-button/tokens'
import { SWITCH_TOKENS } from '../../src/components/switch/tokens'
import {
  PRIMARY_NAVIGATION_TAB_TOKENS,
  SECONDARY_NAVIGATION_TAB_TOKENS,
} from '../../src/components/tabs/tokens'
import {
  FILLED_TEXT_FIELD_TOKENS,
  OUTLINED_TEXT_FIELD_TOKENS,
} from '../../src/components/text-field/tokens'
import {
  TIME_INPUT_TOKEN_NAME,
  TIME_INPUT_TOKENS,
  TIME_PICKER_TOKEN_NAME,
  TIME_PICKER_TOKENS,
} from '../../src/components/time-picker/tokens'
import { TOOLTIP_TOKENS } from '../../src/components/tooltip/tokens'
import { TOP_APP_BAR_TOKENS } from '../../src/components/top-app-bar/tokens'

/** Every leaf path of a definition object, prefixed with its namespace. */
function leafPaths(defaults: Record<string, unknown>, namespace: string[]): string[] {
  const paths: string[] = []
  const walk = (group: Record<string, unknown>, prefix: string[]) => {
    for (const key of Object.keys(group)) {
      const value = group[key]
      if (value !== null && typeof value === 'object' && !('derive' in value)) {
        walk(value as Record<string, unknown>, [...prefix, key])
      }
      else {
        paths.push(prefix.concat(key).join('.'))
      }
    }
  }
  walk(defaults, namespace)
  return paths
}

/** The migrated families and the namespace tokens each one owns. */
const MIGRATED: Array<{ family: string, namespaces: Array<[string, Record<string, unknown>]> }> = [
  {
    family: 'button',
    namespaces: [
      ['comp.button', BUTTON_TOKENS as Record<string, unknown>],
    ],
  },
  {
    // The hub's `md.comp.button-group` → `comp.buttonGroup.*`; connected and
    // standard are children of one namespace, and the projected color rows sit
    // at the set root (the hub publishes no button-group color rows).
    family: 'button-group',
    namespaces: [
      ['comp.buttonGroup', BUTTON_GROUP_TOKENS as Record<string, unknown>],
    ],
  },
  {
    family: 'checkbox',
    namespaces: [
      ['comp.checkbox', CHECKBOX_TOKENS as Record<string, unknown>],
    ],
  },
  {
    family: 'divider',
    namespaces: [
      ['comp.divider', DIVIDER_TOKENS as Record<string, unknown>],
    ],
  },
  {
    family: 'radio',
    namespaces: [
      ['comp.radioButton', RADIO_TOKENS as Record<string, unknown>],
    ],
  },
  {
    family: 'switch',
    namespaces: [
      ['comp.switch', SWITCH_TOKENS as Record<string, unknown>],
    ],
  },
  {
    // The hub's nested namespace: `comp.sheet.side.*` (the registration name
    // is "sheet.side", resolved as two path segments).
    family: 'side-sheet',
    namespaces: [
      ['comp.sheet.side', SIDE_SHEET_TOKENS as Record<string, unknown>],
    ],
  },
  {
    family: 'carousel',
    namespaces: [
      ['comp.carouselItem', CAROUSEL_TOKENS as Record<string, unknown>],
    ],
  },
  {
    // The hub's flexible nav bar: `md.comp.nav-bar` → `comp.navBar.*`
    // (`nav-bar` camelCased, the carouselItem / outlinedSegmentedButton rule).
    family: 'navigation-bar',
    namespaces: [
      ['comp.navBar', NAVIGATION_BAR_TOKENS as Record<string, unknown>],
    ],
  },
  {
    // The hub's SIX rail sets compose under one `md.comp.nav-rail` namespace
    // (`comp.navRail.*`): the collapse/expand widths and the item sets are
    // children, not separate registrations.
    family: 'navigation-rail',
    namespaces: [
      ['comp.navRail', NAVIGATION_RAIL_TOKENS as Record<string, unknown>],
    ],
  },
  {
    // The hub's common slider set plus its five size children under ONE
    // `comp.slider.*` namespace.
    family: 'slider',
    namespaces: [
      ['comp.slider', SLIDER_TOKENS as Record<string, unknown>],
    ],
  },
  {
    // The search family's two independent sets: `md.comp.search-bar` and
    // `md.comp.search-view`.
    family: 'search',
    namespaces: [
      ['comp.searchBar', SEARCH_BAR_TOKENS as Record<string, unknown>],
      ['comp.searchView', SEARCH_VIEW_TOKENS as Record<string, unknown>],
    ],
  },
  {
    // TWO hub namespaces: `md.comp.fab` (size + color sets) and
    // `md.comp.extended-fab` (size + the tonal color sets). The color rows use
    // the real set ids (`primary-container` -> `primaryContainer`).
    family: 'fab',
    namespaces: [
      ['comp.fab', FAB_SPEC_TOKENS as Record<string, unknown>],
      ['comp.extendedFab', EXTENDED_FAB_TOKENS as Record<string, unknown>],
    ],
  },
  {
    // TWO independent hub sets, each its own registration / override
    // namespace (not one shared `comp.textField` tree).
    family: 'text-field',
    namespaces: [
      ['comp.filledTextField', FILLED_TEXT_FIELD_TOKENS as Record<string, unknown>],
      ['comp.outlinedTextField', OUTLINED_TEXT_FIELD_TOKENS as Record<string, unknown>],
    ],
  },
  {
    // The hub's five split-button size sets: `md.comp.split-button` →
    // `comp.splitButton.<size>.*`; the colors belong to `comp.button.*`.
    family: 'split-button',
    namespaces: [
      ['comp.splitButton', SPLIT_BUTTON_TOKENS as Record<string, unknown>],
    ],
  },
  {
    // The baseline menu set's current rows: container/focus plus the house
    // trailing-text projection (`comp.menu.trailingText.*`).
    family: 'menu',
    namespaces: [
      ['comp.menu', MENU_TOKENS as Record<string, unknown>],
    ],
  },
  {
    // The hub's app-bar sets: `md.comp.app-bar` (common) + the three
    // expressive sizes are children of ONE `comp.appBar.*` namespace.
    family: 'top-app-bar',
    namespaces: [
      ['comp.appBar', TOP_APP_BAR_TOKENS as Record<string, unknown>],
    ],
  },
  {
    // The baseline drawer's one set: `md.comp.navigation-drawer` →
    // `comp.navigationDrawer.*` (the hub's expressive replacement is the
    // expanded nav rail, not a set of this family).
    family: 'navigation-drawer',
    namespaces: [
      ['comp.navigationDrawer', NAVIGATION_DRAWER_TOKENS as Record<string, unknown>],
    ],
  },
  {
    // ONE hub namespace (`md.comp.toolbar.*`) shared by two renderers; the
    // definition has a single owner (docked-toolbar) and the floating family
    // imports it one-way. `item.labelText` is the documented house extension.
    family: 'toolbars',
    namespaces: [
      ['comp.toolbar', TOOLBAR_TOKENS as Record<string, unknown>],
    ],
  },
  {
    // The hub's one list set: `md.comp.list` → `comp.list.*`; the list-item
    // rows keep the hub's `list-item.*` camelCased (`listItem`).
    family: 'list',
    namespaces: [
      ['comp.list', LIST_TOKENS as Record<string, unknown>],
    ],
  },
  {
    // FOUR component sets, each its own registration / override namespace
    // (the hub ships them as separate sets, not variants of one).
    family: 'chip',
    namespaces: [
      ['comp.assistChip', ASSIST_CHIP_TOKENS as Record<string, unknown>],
      ['comp.filterChip', FILTER_CHIP_TOKENS as Record<string, unknown>],
      ['comp.inputChip', INPUT_CHIP_TOKENS as Record<string, unknown>],
      ['comp.suggestionChip', SUGGESTION_CHIP_TOKENS as Record<string, unknown>],
    ],
  },
  {
    family: 'dialog',
    namespaces: [
      ['comp.dialog', DIALOG_TOKENS as Record<string, unknown>],
    ],
  },
  {
    // The hub's second set: `md.comp.full-screen-dialog` (camelCased).
    family: 'full-screen-dialog',
    namespaces: [
      ['comp.fullScreenDialog', FULL_SCREEN_DIALOG_TOKENS as Record<string, unknown>],
    ],
  },
  {
    family: 'tabs',
    namespaces: [
      [
        'comp.primaryNavigationTab',
        PRIMARY_NAVIGATION_TAB_TOKENS as Record<string, unknown>,
      ],
      [
        'comp.secondaryNavigationTab',
        SECONDARY_NAVIGATION_TAB_TOKENS as Record<string, unknown>,
      ],
    ],
  },
  {
    family: 'badge',
    namespaces: [
      ['comp.badge', BADGE_TOKENS as Record<string, unknown>],
    ],
  },
  {
    family: 'snackbar',
    namespaces: [
      ['comp.snackbar', SNACKBAR_TOKENS as Record<string, unknown>],
    ],
  },
  {
    // The hub's nested namespace: `comp.sheet.bottom.*` (the registration name
    // is "sheet.bottom", resolved as two path segments).
    family: 'bottom-sheet',
    namespaces: [
      ['comp.sheet.bottom', BOTTOM_SHEET_TOKENS as Record<string, unknown>],
    ],
  },
  {
    family: 'tooltip',
    namespaces: [
      ['comp.plainTooltip', TOOLTIP_TOKENS as Record<string, unknown>],
    ],
  },
  {
    family: 'rich-tooltip',
    namespaces: [
      ['comp.richTooltip', RICH_TOOLTIP_TOKENS as Record<string, unknown>],
    ],
  },
  {
    family: 'progress',
    namespaces: [
      ['comp.progressIndicator', PROGRESS_TOKENS as Record<string, unknown>],
    ],
  },
  {
    family: 'segmented-button',
    namespaces: [
      ['comp.outlinedSegmentedButton', SEGMENTED_BUTTON_TOKENS as Record<string, unknown>],
    ],
  },
  {
    family: 'loading-indicator',
    namespaces: [
      ['comp.loadingIndicator', LOADING_INDICATOR_TOKENS as Record<string, unknown>],
    ],
  },
  {
    // IconButton shares the Button pilot's folder but owns the hub's
    // `md.comp.icon-button.*` namespace (`comp.iconButton.*`); variants AND
    // sizes are children of that one namespace, unlike Card's prefixed sets.
    family: 'icon-button',
    namespaces: [
      ['comp.iconButton', ICON_BUTTON_TOKENS as Record<string, unknown>],
    ],
  },
  {
    // The hub has no `md.comp.date-range-picker` set: range rows live inside
    // `md.comp.date-picker.modal.range-selection.*`. The family publishes the
    // rows it renders under its own registration (`comp.dateRangePicker.*`)
    // with the hub's row names verbatim; the modal surface chrome stays
    // not-applied in tokens.json.
    family: 'date-range-picker',
    namespaces: [
      ['comp.dateRangePicker', DATE_RANGE_PICKER_TOKENS as Record<string, unknown>],
    ],
  },
  {
    // ANDROIDX-ONLY family: m3.material.io has no scroll-field page. The
    // rows are androidx ScrollFieldDefaults/ScrollFieldColors property names
    // under the family's own registration; the guard still forbids the
    // legacy shape and keeps the rows addressable.
    family: 'scroll-field',
    namespaces: [
      ['comp.scrollField', SCROLL_FIELD_TOKENS as Record<string, unknown>],
    ],
  },
  {
    // ANDROIDX-ONLY family: no hub scrollbar page; androidx
    // NonInteractiveScrollbarDefaults rows.
    family: 'scrollbar',
    namespaces: [
      ['comp.scrollbar', SCROLLBAR_TOKENS as Record<string, unknown>],
    ],
  },
  {
    // ANDROIDX-ONLY family: no hub page. Only the one androidx row with a
    // channel in this native-host wrapper is published; the indicator chrome
    // is recorded notExposed in tokens.json, not published as dead tokens.
    family: 'pull-to-refresh',
    namespaces: [
      ['comp.pullToRefresh', PULL_TO_REFRESH_TOKENS as Record<string, unknown>],
    ],
  },
  {
    // TWO independent hub sets: md.comp.time-picker (the dial) and
    // md.comp.time-input (the text-entry surface), each its own registration
    // and override namespace (the text-field precedent).
    family: 'time-picker',
    namespaces: [
      [`comp.${TIME_PICKER_TOKEN_NAME}`, TIME_PICKER_TOKENS as Record<string, unknown>],
      [`comp.${TIME_INPUT_TOKEN_NAME}`, TIME_INPUT_TOKENS as Record<string, unknown>],
    ],
  },
  {
    // TWO hub sets this component owns: md.comp.date-picker (docked + modal
    // children) and md.comp.date-input (the modal input surface). The docked
    // and modal date rows are published separately because the hub publishes
    // both, even where the values agree.
    family: 'date-picker',
    namespaces: [
      [`comp.${DATE_PICKER_TOKEN_NAME}`, DATE_PICKER_TOKENS as Record<string, unknown>],
      [`comp.${DATE_INPUT_TOKEN_NAME}`, DATE_INPUT_TOKENS as Record<string, unknown>],
    ],
  },
  {
    // The hub's common set + three close-button sets + three list-item sets
    // compose under ONE `comp.fabMenu.*` namespace; the disabled pair is the
    // documented md.sys.state engineering extension.
    family: 'fab-menu',
    namespaces: [
      [`comp.${FAB_MENU_TOKEN_NAME}`, FAB_MENU_TOKENS as Record<string, unknown>],
    ],
  },
  {
    family: 'card',
    namespaces: [
      [`comp.${CARD_TOKEN_NAMES.filled}`, CARD_TOKENS.filled as Record<string, unknown>],
      [`comp.${CARD_TOKEN_NAMES.elevated}`, CARD_TOKENS.elevated as Record<string, unknown>],
      [`comp.${CARD_TOKEN_NAMES.outlined}`, CARD_TOKENS.outlined as Record<string, unknown>],
    ],
  },
]

/** The variant/size segment the spec puts directly under the namespace. */
const SPEC_PREFIX: Record<string, RegExp> = {
  'button': /^comp\.button\.(filled|tonal|elevated|outlined|text|xsmall|small|medium|large|xlarge)\./,
  'button-group': /^comp\.buttonGroup\.(connected\.(small|medium)\.|standard\.(small|medium)\.pressed\.item\.width\.|(selected|unselected)\.)/,
  'card': /^comp\.(filledCard|elevatedCard|outlinedCard)\./,
  'icon-button': /^comp\.iconButton\.(standard|filled|tonal|outlined|tinted|xsmall|small|medium|large|xlarge)\./,
  'divider': /^comp\.divider\./,
  'checkbox': /^comp\.checkbox\./,
  'radio': /^comp\.radioButton\./,
  'switch': /^comp\.switch\./,
  'badge': /^comp\.badge\./,
  'snackbar': /^comp\.snackbar\./,
  'bottom-sheet': /^comp\.sheet\.bottom\.(docked|focus|scrim)\./,
  'tooltip': /^comp\.plainTooltip\./,
  'rich-tooltip': /^comp\.richTooltip\./,
  'progress': /^comp\.progressIndicator\./,
  'loading-indicator': /^comp\.loadingIndicator\./,
  'tabs': /^comp\.(primaryNavigationTab|secondaryNavigationTab)\./,
  'side-sheet': /^comp\.sheet\.side\./,
  'carousel': /^comp\.carouselItem\./,
  'navigation-bar': /^comp\.navBar\.(container|item)\./,
  'list': /^comp\.list\./,
  'top-app-bar': /^comp\.appBar\.(container|onScroll|title|subtitle|leadingIcon|trailingIcon|icon|small|mediumFlexible|largeFlexible)\.|^comp\.appBar\.(leadingSpace|trailingSpace|iconButtonSpace)$/,
  'navigation-drawer': /^comp\.navigationDrawer\.(container|standard|modal|icon|activeIndicator|labelText|active|inactive|hover|focus|pressed|focusIndicator|headline|scrim)\./,
  'menu': /^comp\.menu\.(container|trailingText|focus)\./,
  'split-button': /^comp\.splitButton\.(xsmall|small|medium|large|xlarge)\./,
  'text-field': /^comp\.(filledTextField|outlinedTextField)\./,
  'search': /^comp\.(searchBar|searchView)\./,
  'slider': /^comp\.slider\./,
  'fab': /^comp\.(fab\.(container|icon|small|large|(primaryContainer|secondaryContainer|tertiaryContainer|surface)\.)|extendedFab\.(small|large|(primaryContainer|secondaryContainer|tertiaryContainer)\.))/,
  'toolbars': /^comp\.toolbar\.(standard|vibrant|docked|floating|item)\./,
  'navigation-rail': /^comp\.navRail\.(collapsed|expanded|item|scrim)\./,
  'chip': /^comp\.(assistChip|filterChip|inputChip|suggestionChip)\./,
  'dialog': /^comp\.dialog\./,
  'full-screen-dialog': /^comp\.fullScreenDialog\./,
  'segmented-button': /^comp\.outlinedSegmentedButton\.(container|withIcon)\.|^comp\.outlinedSegmentedButton\.(outline|labelText|hover|focus|pressed|selected|unselected|disabled)\./,
  'date-range-picker': /^comp\.dateRangePicker\.(date\.|rangeSelection\.|weekdays\.)/,
  'scroll-field': /^comp\.scrollField\./,
  'scrollbar': /^comp\.scrollbar\./,
  'pull-to-refresh': /^comp\.pullToRefresh\./,
  'time-picker': /^comp\.(timePicker|timeInput)\./,
  'date-picker': /^comp\.(datePicker|dateInput)\./,
  'fab-menu': /^comp\.fabMenu\.(closeButton|menuItem|disabled|(primary|secondary|tertiary)\.closeButton|(primaryContainer|secondaryContainer|tertiaryContainer)\.listItem)\./,
}

/**
 * Families with NO pinned m3.material.io hub page (androidx is the only
 * specification). Their rows use androidx property names verbatim, so the
 * hub-era collapsed-row bans (`.content`, a bare `stateLayer`) do not apply:
 * `ScalarField.content.color` IS the androidx `contentColor` row.
 */
const ANDROIDX_ONLY = new Set(['scroll-field', 'scrollbar', 'pull-to-refresh'])

/** Row segments the legacy shape used; a migrated family must not use them. */
const LEGACY = [
  /\.content$/,
  /\.content\./,
  /^comp\.button\.[a-z]+\.stateLayer$/,
  /^comp\.button\.[a-z]+\.toggle\.(selected|unselected)/,
  /^comp\.card\./,
  // The legacy IconButton tree used a hyphenated namespace and a bare
  // row-level `stateLayer`/`toggle.*` shape.
  /^comp\.icon-button\./,
  /^comp\.iconButton\.[a-z]+\.(unselected|selected)\.stateLayer$/,
  // The legacy Checkbox tree used flat error namespaces and a bare
  // `content`/`stateLayer`/`pressedLayer` row.
  /^comp\.checkbox\.(errorUnselected|errorSelected)\./,
  /^comp\.checkbox\.[a-z]+\.(content|stateLayer|pressedLayer)$/,
  // The legacy Radio tree used the comp.radio namespace with collapsed
  // `content`/`interactedContent`/`pressedLayer` rows.
  /^comp\.radio\./,
  /^comp\.radioButton\..*\.(content|interactedContent|pressedLayer)$/,
  // The legacy Switch tree collapsed the track into `container`/`outline`,
  // the icon into `content`, and the handle into a bare `rest|hover|focus|
  // pressed` group inside each side.
  /^comp\.switch\.[a-z]+\.(container|outline|content|stateLayer)$/,
  /^comp\.switch\.[a-z]+\.handle\.(rest|hover|focus|pressed)$/,
  /^comp\.switch\.disabled\.[a-z]+\.(container|outline|content|handle)$/,
  // The legacy Bottom Sheet tree used the hyphenated namespace.
  /^comp\.bottom-sheet\./,
  // The legacy tooltip/progress/loading namespaces.
  /^comp\.tooltip\./,
  /^comp\.progress\./,
  /^comp\.loading-indicator\./,
  // The legacy Badge tree collapsed the two color rows into `container`/
  // `content` and kept type/geometry in the JSON.
  /^comp\.badge\.(container|content)$/,
  // The legacy segmented-button tree used the hyphenated namespace and a
  // flat selected/unselected content/stateLayer/divider shape.
  /^comp\.segmented-button\./,
  /^comp\.outlinedSegmentedButton\..*\.(content|divider|dividerWidth|outlineWidth|stateLayer)$/,
  // The legacy Tabs tree used one hyphenated `tabs` namespace with a flat
  // content/stateLayer/indicator shape for both sets.
  /^comp\.tabs\./,
  // The legacy SideSheet tree used the hyphenated namespace.
  /^comp\.side-sheet\./,
  // The legacy Carousel tree used the flat `carousel` namespace.
  /^comp\.carousel\./,
  // The legacy Navigation bar tree used the hyphenated
  // `navigation-bar` namespace with flat item rows.
  /^comp\.navigation-bar\./,
  // The legacy chip tree used ONE flat `chip` namespace with
  // enabled/disabled rows, and the legacy list tree collapsed the rows into
  // `comp.list.<row>` (text/leadingIcon/stateLayer/selected/disabled).
  /^comp\.chip\./,
  // The legacy rail tree used the hyphenated `navigation-rail` namespace.
  /^comp\.navigation-rail\./,
  // The legacy app-bar/drawer/toolbar trees used their hyphenated namespaces
  // (and the old top-app-bar also spelled its rows `comp.app-bar.*`).
  /^comp\.top-app-bar\./,
  /^comp\.app-bar\./,
  /^comp\.navigation-drawer\./,
  /^comp\.docked-toolbar\./,
  // The legacy split-button tree used the hyphenated namespace and local
  // color rows instead of reading the Button sets.
  /^comp\.split-button\./,
  // The legacy FAB tree used the API variant names as the set id and a flat
  // row-level content/stateLayer pair.
  /^comp\.fab\.[a-z]+\.(container|content|stateLayer)$/,
  /^comp\.extended-fab\./,
  /^comp\.search-bar\./,
  /^comp\.search-view\./,
  // The legacy text-field tree used one shared `comp.text-field` namespace
  // with flat rest/focus/error rows.
  /^comp\.text-field\./,
  /^comp\.floating-toolbar\./,
  /^comp\.list\.(text|leadingIcon|trailingIcon|stateLayer|selected|disabled)\./,
  /^comp\.list\.expand\.itemContainer/,
  // The legacy Dialog tree nested the full-screen set under comp.dialog and
  // kept flat container/icon/divider/headline/scrim rows.
  /^comp\.dialog\.fullScreen\./,
  /^comp\.dialog\.(container|icon|divider|headline|scrim)$/,
  /^comp\.dialog\.action\.label\./,
]

for (const { family, namespaces } of MIGRATED) {
  test(`migrated family ${family}: paths follow the spec row names`, () => {
    const prefix = SPEC_PREFIX[family]
    expect(prefix !== undefined).toBe(true)
    for (const [namespace, defaults] of namespaces) {
      const paths = leafPaths(defaults, namespace.split('.'))
      expect(paths.length).toBeGreaterThan(0)
      for (const path of paths) {
        expect(path).toMatch(prefix as RegExp)
        // The time-picker's `scroll.*` subtree is the documented androidx
        // ScrollField extension inside a hub family: `scroll.content.color`
        // is the androidx `contentColor` row, not a collapsed hub legacy row.
        const androidxExtension = family === 'time-picker' && path.includes('.scroll.')
        if (!ANDROIDX_ONLY.has(family) && !androidxExtension) {
          for (const legacy of LEGACY) expect(path).not.toMatch(legacy)
        }
      }
    }
  })
}

/**
 * Every `*.color` leaf of every registered set, as [path, declaredValue].
 * The component definitions are the spec transcription; this walk is the one
 * place their FORM is guarded, so a family test never has to probe a rendered
 * color to prove a row stayed themeable.
 */
function colorLeaves(
  defaults: Record<string, unknown>,
  prefix: string[],
): Array<[string, unknown]> {
  const out: Array<[string, unknown]> = []
  const walk = (group: Record<string, unknown>, path: string[]) => {
    for (const key of Object.keys(group)) {
      const value = group[key]
      if (value !== null && typeof value === 'object' && !('derive' in value)) {
        walk(value as Record<string, unknown>, [...path, key])
        continue
      }
      if (key === 'color') {
        out.push([
          path.concat(key).join('.'),
          value,
        ])
      }
    }
  }
  walk(defaults, prefix)
  return out
}

test('every color leaf is a live reference (or a derive/null), never a hard-coded hex', () => {
  // The declaration IS the value: `colorRef('primary')` resolves through
  // md.sys.color.primary. A transcribed `'#6750a4'` would pass every baseline
  // probe (same light value) while silently dropping out of the theme — this
  // form check is what keeps the row themable, and it replaces the per-family
  // `kinds[...] === 'reference'` pins (2026-11-04 audit).
  const offenders: string[] = []
  for (const { family, namespaces } of MIGRATED) {
    for (const [namespace, defaults] of namespaces) {
      for (const [path, value] of colorLeaves(defaults, namespace.split('.'))) {
        // `null` and the `transparent` keyword are the two intentional
        // "no color" forms (scrollbar's resting track); everything else must
        // read a role so a theme can retune it.
        const live = value === null
          || value === 'transparent'
          || typeof value === 'function'
          || (typeof value === 'object' && 'derive' in (value as object))
        if (!live)
          offenders.push(`${family}: ${path} = ${JSON.stringify(value)}`)
      }
    }
  }
  expect(offenders).toEqual([])
})

test('typography aggregate rows are DERIVATIONS over their column rows', () => {
  // The hub defines a TYPOGRAPHY row (`*.label-text.type`) as its five columns
  // (font/weight/size/tracking/line-height). A migrated family must keep that
  // relation: a plain sys reference here would make a column override dead.
  const badge = BADGE_TOKENS as { large: { labelText: Record<string, unknown> } }
  const snack = SNACKBAR_TOKENS as {
    action: { labelText: Record<string, unknown> }
    supportingText: Record<string, unknown>
  }
  const tooltip = TOOLTIP_TOKENS as { supportingText: Record<string, unknown> }
  const rich = RICH_TOOLTIP_TOKENS as {
    subhead: Record<string, unknown>
    supportingText: Record<string, unknown>
    action: { labelText: Record<string, unknown> }
  }
  const navBar = NAVIGATION_BAR_TOKENS as {
    item: {
      vertical: { labelText: Record<string, unknown> }
      horizontal: { labelText: Record<string, unknown> }
    }
  }
  for (const row of [
    badge.large.labelText,
    snack.action.labelText,
    snack.supportingText,
    tooltip.supportingText,
    rich.subhead,
    rich.supportingText,
    rich.action.labelText,
    navBar.item.vertical.labelText,
    navBar.item.horizontal.labelText,
  ]) {
    expect(typeof row.type).toBe('object')
    expect('derive' in (row.type as object)).toBe(true)
    // The columns stay independently addressable leaves.
    for (const column of [
      'font',
      'lineHeight',
      'size',
      'tracking',
      'weight',
    ]) {
      const value = row[column]
      expect(column in row).toBe(true)
      // A column is a literal (the recorded null font), a derivation, or a
      // scope-read reference — never an absent key.
      expect(
        value === null || typeof value === 'function' || 'derive' in (value as object),
      ).toBe(true)
    }
  }
})

test('migrated families expose the dimension rows a theme can override', () => {
  const button = leafPaths(
    BUTTON_TOKENS as Record<string, unknown>,
    ['comp', 'button'],
  )
  // Color rows: label and icon are separate leaves; interactions carry the
  // state-layer opacity as a token.
  expect(button).toContain('comp.button.filled.labelText.color')
  expect(button).toContain('comp.button.filled.icon.color')
  expect(button).toContain('comp.button.filled.hovered.stateLayer.opacity')
  expect(button).toContain('comp.button.filled.disabled.labelText.opacity')
  // Size rows: height, both resting corners, the pressed corner + spring, the
  // padding/icon spaces and the label TextStyle.
  expect(button).toContain('comp.button.medium.container.height')
  expect(button).toContain('comp.button.medium.container.shape.round')
  expect(button).toContain('comp.button.medium.container.shape.square')
  expect(button).toContain('comp.button.medium.pressed.container.shape')
  expect(button).toContain(
    'comp.button.medium.pressed.container.cornerSize.motion.spring.stiffness',
  )
  expect(button).toContain('comp.button.medium.leadingSpace')
  expect(button).toContain('comp.button.medium.labelText')

  const iconButton = leafPaths(
    ICON_BUTTON_TOKENS as Record<string, unknown>,
    ['comp', 'iconButton'],
  )
  // Checkbox: the spec's dimension and state rows are all addressable.
  const checkbox = leafPaths(
    CHECKBOX_TOKENS as Record<string, unknown>,
    ['comp', 'checkbox'],
  )
  expect(checkbox).toContain('comp.checkbox.container.size')
  expect(checkbox).toContain('comp.checkbox.container.shape')
  expect(checkbox).toContain('comp.checkbox.icon.size')
  expect(checkbox).toContain('comp.checkbox.stateLayer.size')
  expect(checkbox).toContain('comp.checkbox.stateLayer.shape')
  expect(checkbox).toContain('comp.checkbox.unselected.outline.color')
  expect(checkbox).toContain('comp.checkbox.unselected.hover.outline.width')
  expect(checkbox).toContain('comp.checkbox.unselected.pressed.stateLayer.opacity')
  expect(checkbox).toContain('comp.checkbox.selected.hover.container.color')
  expect(checkbox).toContain('comp.checkbox.error.unselected.outline.color')
  expect(checkbox).toContain('comp.checkbox.error.hover.stateLayer.opacity')
  expect(checkbox).toContain('comp.checkbox.unselected.disabled.outline.color')
  expect(checkbox).toContain('comp.checkbox.selected.disabled.container.opacity')
  expect(checkbox.includes('comp.checkbox.disabled.selected.icon.opacity')).toBe(false)

  const radio = leafPaths(RADIO_TOKENS as Record<string, unknown>, ['comp', 'radioButton'])
  expect(radio).toContain('comp.radioButton.icon.size')
  expect(radio).toContain('comp.radioButton.stateLayer.size')
  expect(radio).toContain('comp.radioButton.selected.icon.color')
  expect(radio).toContain('comp.radioButton.unselected.icon.color')
  expect(radio).toContain('comp.radioButton.selected.hover.stateLayer.opacity')
  expect(radio).toContain('comp.radioButton.unselected.pressed.icon.color')
  expect(radio).toContain('comp.radioButton.unselected.focus.stateLayer.opacity')
  expect(radio).toContain('comp.radioButton.disabled.selected.icon.opacity')
  expect(radio).toContain('comp.radioButton.disabled.unselected.icon.color')
  expect(radio).toContain('comp.radioButton.label')

  const switcher = leafPaths(SWITCH_TOKENS as Record<string, unknown>, ['comp', 'switch'])
  expect(switcher).toContain('comp.switch.track.height')
  expect(switcher).toContain('comp.switch.track.shape')
  expect(switcher).toContain('comp.switch.track.outline.width')
  expect(switcher).toContain('comp.switch.stateLayer.size')
  expect(switcher).toContain('comp.switch.handle.shape')
  expect(switcher).toContain('comp.switch.withIcon.handle.height')
  expect(switcher).toContain('comp.switch.pressed.handle.height')
  expect(switcher).toContain('comp.switch.selected.icon.size')
  expect(switcher).toContain('comp.switch.unselected.icon.color')
  expect(switcher).toContain('comp.switch.selected.track.color')
  expect(switcher).toContain('comp.switch.unselected.track.outline.color')
  expect(switcher).toContain('comp.switch.selected.hover.icon.color')
  expect(switcher).toContain('comp.switch.selected.hover.track.color')
  expect(switcher).toContain('comp.switch.unselected.focus.track.outline.color')
  expect(switcher).toContain('comp.switch.unselected.pressed.handle.color')
  expect(switcher).toContain('comp.switch.unselected.hover.stateLayer.opacity')
  expect(switcher).toContain('comp.switch.disabled.track.opacity')
  expect(switcher).toContain('comp.switch.disabled.selected.icon.opacity')
  expect(switcher).toContain('comp.switch.disabled.unselected.handle.opacity')
  expect(switcher).toContain('comp.switch.focus.indicator.color')

  const badge = leafPaths(BADGE_TOKENS as Record<string, unknown>, ['comp', 'badge'])
  expect(badge).toEqual([
    'comp.badge.color',
    'comp.badge.shape',
    'comp.badge.size',
    'comp.badge.large.color',
    'comp.badge.large.shape',
    'comp.badge.large.size',
    'comp.badge.large.labelText.color',
    'comp.badge.large.labelText.font',
    'comp.badge.large.labelText.lineHeight',
    'comp.badge.large.labelText.size',
    'comp.badge.large.labelText.tracking',
    'comp.badge.large.labelText.weight',
    'comp.badge.large.labelText.type',
  ])

  const snack = leafPaths(SNACKBAR_TOKENS as Record<string, unknown>, ['comp', 'snackbar'])
  expect(snack).toContain('comp.snackbar.container.color')
  expect(snack).toContain('comp.snackbar.container.shadowColor')
  expect(snack).toContain('comp.snackbar.container.elevation')
  expect(snack).toContain('comp.snackbar.container.shape')
  expect(snack).toContain('comp.snackbar.withSingleLine.container.height')
  expect(snack).toContain('comp.snackbar.withTwoLines.container.height')
  expect(snack).toContain('comp.snackbar.action.labelText.type')
  expect(snack).toContain('comp.snackbar.action.labelText.size')
  expect(snack).toContain('comp.snackbar.supportingText.weight')
  expect(snack).toContain('comp.snackbar.icon.size')
  expect(snack).toContain('comp.snackbar.icon.pressed.icon.color')
  expect(snack).toContain('comp.snackbar.action.focus.stateLayer.opacity')
  expect(snack.length).toBe(40)

  const sheet = leafPaths(
    BOTTOM_SHEET_TOKENS as Record<string, unknown>,
    ['comp', 'sheet', 'bottom'],
  )
  expect(sheet).toContain('comp.sheet.bottom.docked.container.color')
  expect(sheet).toContain('comp.sheet.bottom.docked.container.shape')
  expect(sheet).toContain('comp.sheet.bottom.docked.modal.container.elevation')
  expect(sheet).toContain('comp.sheet.bottom.docked.standard.container.elevation')
  expect(sheet).toContain('comp.sheet.bottom.docked.dragHandle.width')
  expect(sheet).toContain('comp.sheet.bottom.docked.dragHandle.height')
  expect(sheet).toContain('comp.sheet.bottom.focus.indicator.thickness')
  expect(sheet).toContain('comp.sheet.bottom.focus.indicator.offset')

  // Divider: the hub's whole two-token set is addressable.
  const divider = leafPaths(DIVIDER_TOKENS as Record<string, unknown>, ['comp', 'divider'])
  expect(divider).toEqual(['comp.divider.color', 'comp.divider.thickness'])

  // The hub's color rows: the default/icon/outline row, the three interaction
  // rows with the state-layer OPACITY as its own token, and the disabled pair.
  expect(iconButton).toContain('comp.iconButton.filled.container.color')
  expect(iconButton).toContain('comp.iconButton.filled.icon.color')
  expect(iconButton).toContain('comp.iconButton.outlined.outline.color')
  expect(iconButton).toContain('comp.iconButton.filled.hovered.stateLayer.opacity')
  expect(iconButton).toContain('comp.iconButton.filled.focused.stateLayer.color')
  expect(iconButton).toContain('comp.iconButton.filled.disabled.icon.opacity')
  expect(iconButton).toContain('comp.iconButton.outlined.selected.disabled.container.opacity')
  // The toggle rows are the spec's nested unselected/selected sets.
  expect(iconButton).toContain('comp.iconButton.filled.unselected.container.color')
  expect(iconButton).toContain('comp.iconButton.filled.selected.icon.color')
  // Size rows: height, both resting corners, the pressed corner + spring, the
  // three width configurations' spaces, the icon size and the stroke width.
  expect(iconButton).toContain('comp.iconButton.medium.container.height')
  expect(iconButton).toContain('comp.iconButton.medium.container.shape.round')
  expect(iconButton).toContain('comp.iconButton.medium.container.shape.square')
  expect(iconButton).toContain('comp.iconButton.medium.selected.container.shape.round')
  expect(iconButton).toContain('comp.iconButton.medium.pressed.container.shape')
  expect(iconButton).toContain(
    'comp.iconButton.medium.pressed.container.cornerSize.motion.spring.stiffness',
  )
  expect(iconButton).toContain('comp.iconButton.medium.icon.size')
  expect(iconButton).toContain('comp.iconButton.medium.narrow.leadingSpace')
  expect(iconButton).toContain('comp.iconButton.medium.default.trailingSpace')
  expect(iconButton).toContain('comp.iconButton.medium.wide.leadingSpace')
  expect(iconButton).toContain('comp.iconButton.xlarge.outlined.outline.width')

  // Navigation bar: the flexible set's container, item, per-state and
  // per-layout rows are all addressable — a color row alone is not enough.
  const navBar = leafPaths(
    NAVIGATION_BAR_TOKENS as Record<string, unknown>,
    ['comp', 'navBar'],
  )
  expect(navBar).toContain('comp.navBar.container.height')
  expect(navBar).toContain('comp.navBar.container.shape')
  expect(navBar).toContain('comp.navBar.container.elevation')
  expect(navBar).toContain('comp.navBar.item.icon.size')
  expect(navBar).toContain('comp.navBar.item.betweenSpace')
  expect(navBar).toContain('comp.navBar.item.activeIndicator.shape')
  expect(navBar).toContain('comp.navBar.item.activeIndicator.iconLabelSpace')
  expect(navBar).toContain('comp.navBar.item.active.indicator.color')
  expect(navBar).toContain('comp.navBar.item.active.icon.color')
  expect(navBar).toContain('comp.navBar.item.active.labelText.color')
  expect(navBar).toContain('comp.navBar.item.active.hovered.stateLayer.opacity')
  expect(navBar).toContain('comp.navBar.item.active.focused.stateLayer.color')
  expect(navBar).toContain('comp.navBar.item.inactive.pressed.stateLayer.opacity')
  expect(navBar).toContain('comp.navBar.item.vertical.labelText.type')
  expect(navBar).toContain('comp.navBar.item.vertical.labelText.size')
  expect(navBar).toContain('comp.navBar.item.vertical.activeIndicator.height')
  expect(navBar).toContain('comp.navBar.item.vertical.activeIndicator.width')
  expect(navBar).toContain('comp.navBar.item.vertical.activeIndicator.iconLabelSpace')
  expect(navBar).toContain('comp.navBar.item.vertical.container.betweenSpace')
  expect(navBar).toContain('comp.navBar.item.horizontal.labelText.type')
  expect(navBar).toContain('comp.navBar.item.horizontal.activeIndicator.height')
  expect(navBar).toContain('comp.navBar.item.horizontal.activeIndicator.leadingSpace')
  expect(navBar).toContain('comp.navBar.item.horizontal.activeIndicator.trailingSpace')
  expect(navBar).toContain('comp.navBar.item.horizontal.activeIndicator.iconLabelSpace')
  expect(navBar).toContain('comp.navBar.item.disabled.icon.color')
  expect(navBar).toContain('comp.navBar.item.disabled.labelText.color')

  // Navigation rail: the six composed sets' container/item/geometry rows.
  const rail = leafPaths(
    NAVIGATION_RAIL_TOKENS as Record<string, unknown>,
    ['comp', 'navRail'],
  )
  expect(rail).toContain('comp.navRail.collapsed.container.width')
  expect(rail).toContain('comp.navRail.collapsed.container.shape')
  expect(rail).toContain('comp.navRail.collapsed.narrow.container.width')
  expect(rail).toContain('comp.navRail.expanded.container.width.minimum')
  expect(rail).toContain('comp.navRail.expanded.container.width.maximum')
  expect(rail).toContain('comp.navRail.expanded.vertical.trailingSpace')
  expect(rail).toContain('comp.navRail.item.icon.size')
  expect(rail).toContain('comp.navRail.item.container.height')
  expect(rail).toContain('comp.navRail.item.activeIndicator.shape')
  expect(rail).toContain('comp.navRail.item.active.hovered.stateLayer.opacity')
  expect(rail).toContain('comp.navRail.item.vertical.labelText.type')
  expect(rail).toContain('comp.navRail.item.inactive.focused.stateLayer.color')
  expect(rail).toContain('comp.navRail.item.vertical.activeIndicator.height')
  expect(rail).toContain('comp.navRail.item.vertical.activeIndicator.width')
  expect(rail).toContain('comp.navRail.item.horizontal.activeIndicator.height')
  expect(rail).toContain('comp.navRail.item.horizontal.fullWidth.leadingSpace')
  expect(rail).toContain('comp.navRail.item.horizontal.labelText.type')
  expect(rail).toContain('comp.navRail.scrim.color')

  // List: item container/type/interaction/selected/expand rows.
  const list = leafPaths(LIST_TOKENS as Record<string, unknown>, ['comp', 'list'])
  expect(list).toContain('comp.list.container.shape')
  expect(list).toContain('comp.list.listItem.oneLine.container.height')
  expect(list).toContain('comp.list.listItem.twoLine.container.height')
  expect(list).toContain('comp.list.listItem.threeLine.container.height')
  expect(list).toContain('comp.list.listItem.container.expressive.shape')
  expect(list).toContain('comp.list.listItem.labelText.type')
  expect(list).toContain('comp.list.listItem.supportingText.type')
  expect(list).toContain('comp.list.listItem.overline.type')
  expect(list).toContain('comp.list.listItem.leadingIcon.expressive.size')
  expect(list).toContain('comp.list.listItem.hover.stateLayer.opacity')
  expect(list).toContain('comp.list.listItem.focus.labelText.color')
  expect(list).toContain('comp.list.listItem.pressed.stateLayer.opacity')
  expect(list).toContain('comp.list.listItem.selected.container.color')
  expect(list).toContain('comp.list.listItem.selected.disabled.container.color')
  expect(list).toContain('comp.list.listItem.disabled.labelText.opacity')
  expect(list).toContain('comp.list.focus.indicator.thickness')
  expect(list).toContain('comp.list.expand.container.shape')

  // Chips: each of the four namespaces owns its fill/outline/state/type rows.
  for (const [namespace, tokens] of [
    ['comp.assistChip', ASSIST_CHIP_TOKENS],
    ['comp.filterChip', FILTER_CHIP_TOKENS],
    ['comp.inputChip', INPUT_CHIP_TOKENS],
    ['comp.suggestionChip', SUGGESTION_CHIP_TOKENS],
  ] as const) {
    const chipLeaves = leafPaths(tokens as Record<string, unknown>, namespace.split('.'))
    expect(chipLeaves).toContain(`${namespace}.container.shape`)
    expect(chipLeaves).toContain(`${namespace}.labelText.type`)
    expect(chipLeaves).toContain(`${namespace}.labelText.size`)
    expect(chipLeaves).toContain(`${namespace}.focus.indicator.thickness`)
    expect(
      chipLeaves.some(path => path.endsWith('.stateLayer.opacity')),
    ).toBe(true)
  }

  // Top app bar: common chrome + the three expressive size sets.
  const appBar = leafPaths(
    TOP_APP_BAR_TOKENS as Record<string, unknown>,
    ['comp', 'appBar'],
  )
  expect(appBar).toContain('comp.appBar.container.color')
  expect(appBar).toContain('comp.appBar.container.elevation')
  expect(appBar).toContain('comp.appBar.container.shape')
  expect(appBar).toContain('comp.appBar.onScroll.container.elevation')
  expect(appBar).toContain('comp.appBar.icon.size')
  expect(appBar).toContain('comp.appBar.small.container.height')
  expect(appBar).toContain('comp.appBar.mediumFlexible.container.height')
  expect(appBar).toContain('comp.appBar.mediumFlexible.withSubtitle.container.height')
  expect(appBar).toContain('comp.appBar.largeFlexible.container.height')
  expect(appBar).toContain('comp.appBar.largeFlexible.title.type')
  expect(appBar).toContain('comp.appBar.largeFlexible.title.size')
  expect(appBar).toContain('comp.appBar.small.subtitle.type')

  // Navigation drawer: the baseline set's container/item/state/type rows.
  const drawer = leafPaths(
    NAVIGATION_DRAWER_TOKENS as Record<string, unknown>,
    ['comp', 'navigationDrawer'],
  )
  expect(drawer).toContain('comp.navigationDrawer.container.width')
  expect(drawer).toContain('comp.navigationDrawer.container.shape')
  expect(drawer).toContain('comp.navigationDrawer.standard.container.color')
  expect(drawer).toContain('comp.navigationDrawer.modal.container.elevation')
  expect(drawer).toContain('comp.navigationDrawer.activeIndicator.shape')
  expect(drawer).toContain('comp.navigationDrawer.activeIndicator.width')
  expect(drawer).toContain('comp.navigationDrawer.labelText.type')
  expect(drawer).toContain('comp.navigationDrawer.labelText.size')
  expect(drawer).toContain('comp.navigationDrawer.active.hover.stateLayer.color')
  expect(drawer).toContain('comp.navigationDrawer.hover.stateLayer.opacity')
  expect(drawer).toContain('comp.navigationDrawer.focus.indicator.thickness')
  expect(drawer).toContain('comp.navigationDrawer.headline.type')
  expect(drawer).toContain('comp.navigationDrawer.scrim.opacity')

  // Toolbar: the five composed sets of the single shared namespace.
  const toolbar = leafPaths(TOOLBAR_TOKENS as Record<string, unknown>, ['comp', 'toolbar'])
  expect(toolbar).toContain('comp.toolbar.standard.container.color')
  expect(toolbar).toContain('comp.toolbar.standard.hovered.stateLayer.opacity')
  expect(toolbar).toContain('comp.toolbar.vibrant.selected.pressed.stateLayer.color')
  expect(toolbar).toContain('comp.toolbar.docked.container.height')
  expect(toolbar).toContain('comp.toolbar.docked.container.shape')
  expect(toolbar).toContain('comp.toolbar.floating.container.elevation')
  expect(toolbar).toContain('comp.toolbar.floating.horizontal.container.height')
  expect(toolbar).toContain('comp.toolbar.floating.vertical.container.width')
  expect(toolbar).toContain('comp.toolbar.floating.fab.container.shape')
  expect(toolbar).toContain('comp.toolbar.floating.fab.medium.icon.size')
  expect(toolbar).toContain('comp.toolbar.item.labelText.type')

  for (const name of [CARD_TOKEN_NAMES.filled, CARD_TOKEN_NAMES.elevated, CARD_TOKEN_NAMES.outlined]) {
    const card = leafPaths(
      CARD_TOKENS[
        name.replace('Card', '') as 'filled' | 'elevated' | 'outlined'
      ] as Record<string, unknown>,
      ['comp', name],
    )
    // Container dimensions + the three interaction rows + the disabled rows.
    expect(card).toContain(`comp.${name}.container.color`)
    expect(card).toContain(`comp.${name}.container.elevation`)
    expect(card).toContain(`comp.${name}.container.shape`)
    expect(card).toContain(`comp.${name}.hover.stateLayer.opacity`)
    expect(card).toContain(`comp.${name}.focus.stateLayer.opacity`)
    expect(card).toContain(`comp.${name}.pressed.stateLayer.opacity`)
    expect(card).toContain(`comp.${name}.disabled.container.opacity`)
    expect(card).toContain(`comp.${name}.outline.width`)
  }
})
