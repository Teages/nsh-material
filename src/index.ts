/**
 * MD3 Expressive — public barrel.
 *
 * The ONE public entry: everything outside `src/` (the playground catalog,
 * its fixtures, apps) imports from here, never from a component file. That
 * firewall is what lets the internal layout move without touching callers.
 *
 * Re-exports every public component, its props type, the shared
 * motion/shape/Icon surface and the L2 theme resolution helpers (`role`,
 * `blend`, `typeStyle`, …) that component authors need. One `export *` per
 * file: no two files export the same name (`src/structure.test.tsx` guards
 * this against the barrel), so plain re-exports are collision-free.
 *
 * Usage:
 * ```tsx
 * import { Button, Card, Icon, SPRING_FAST_SPATIAL } from "../md3";
 * ```
 */

// Foundation
export * from "./foundation/theme"; // role/roleIn/withAlpha/blend/cornerRadius/elevationStyle/typeStyle/springTransition/stateLayerBackground/hitSlopForTarget + ROLE_NAMES, STATE_LAYER_OPACITY
export * from "./foundation/icon"; // Icon, IconProps, IconName
export * from "./foundation/motion"; // SPRING_*/EASING_*/DURATION presets, PageTransition, directional/enter-exit/container/skeleton motion data
export * from "./foundation/transition"; // createPageTransition/createPresence/ContainerTransform/Skeleton controllers + primitives
export * from "./foundation/shape"; // Shape/Vertex, MATERIAL_SHAPES(/NAMES/BLOCKERS), LOADING_INDICATOR_SHAPES, buildShape/buildShapeCubics/buildShapeOutline, morphPolygonPoints/morphKeyframes

// Buttons
export * from "./button"; // Button, IconButton + their props/variant/size types
export * from "./button-tokens"; // BUTTON_TOKENS (md.comp.button.* definitions) + ButtonTokenTree/VariantData types
export * from "./icon-button-tokens"; // ICON_BUTTON_TOKENS (md.comp.icon-button.*) + its tree type
export * from "./badge-tokens"; // BADGE_TOKENS (md.comp.badge.*) + BadgeTokenTree
export * from "./card-tokens"; // CARD_TOKENS (md.comp.card.*) + CardTokenTree
export * from "./checkbox-tokens"; // CHECKBOX_TOKENS (md.comp.checkbox.*) + CheckboxTokenTree
export * from "./chip-tokens"; // CHIP_TOKENS (md.comp.chip.*) + ChipTokenTree
export * from "./divider-tokens"; // DIVIDER_TOKENS (md.comp.divider.*) + DividerTokenTree
export * from "./progress-tokens"; // PROGRESS_TOKENS (md.comp.progress.*) + ProgressTokenTree
export * from "./radio-tokens"; // RADIO_TOKENS (md.comp.radio.*) + RadioTokenTree
export * from "./switch-tokens"; // SWITCH_TOKENS (md.comp.switch.*) + SwitchTokenTree
export * from "./segmented-button-tokens"; // SEGMENTED_BUTTON_TOKENS (md.comp.segmented-button.*) + its tree type
export * from "./split-button-tokens"; // SPLIT_BUTTON_TOKENS (md.comp.split-button.*) + its tree type
export * from "./button-group-tokens"; // BUTTON_GROUP_TOKENS (md.comp.button-group.*) + its tree type
export * from "./navigation-bar-tokens"; // NAVIGATION_BAR_TOKENS (md.comp.navigation-bar.*) + its tree type
export * from "./navigation-rail-tokens"; // NAVIGATION_RAIL_TOKENS (md.comp.navigation-rail.*) + its tree type
export * from "./navigation-drawer-tokens"; // NAVIGATION_DRAWER_TOKENS (md.comp.navigation-drawer.*) + its tree type
export * from "./tabs-tokens"; // TABS_TOKENS (md.comp.tabs.*) + TabsTokenTree
export * from "./list-tokens"; // LIST_TOKENS (md.comp.list.*) + ListTokenTree
export * from "./text-field-tokens"; // TEXT_FIELD_TOKENS (md.comp.text-field.*) + its tree type
export * from "./search-bar-tokens"; // SEARCH_BAR_TOKENS (md.comp.search-bar.*) + its tree type
export * from "./search-view-tokens"; // SEARCH_VIEW_TOKENS (md.comp.search-view.*) + its tree type
export * from "./menu-tokens"; // MENU_TOKENS (md.comp.menu.*) + MenuTokenTree
export * from "./side-sheet-tokens"; // SIDE_SHEET_TOKENS (md.comp.side-sheet.*) + its tree type
export * from "./tooltip-tokens"; // TOOLTIP_TOKENS (md.comp.tooltip.*) + its tree type
export * from "./rich-tooltip-tokens"; // RICH_TOOLTIP_TOKENS (md.comp.rich-tooltip.*) + its tree type
export * from "./top-app-bar-tokens"; // TOP_APP_BAR_TOKENS (md.comp.top-app-bar.*) + its tree type
export * from "./snackbar-tokens"; // SNACKBAR_TOKENS (md.comp.snackbar.*) + SnackbarTokenTree
export * from "./slider-tokens"; // SLIDER_TOKENS (md.comp.slider.*) + its tree type
export * from "./bottom-sheet-tokens"; // BOTTOM_SHEET_TOKENS (md.comp.bottom-sheet.*) + its tree type
export * from "./fab-tokens"; // FAB_TOKENS (md.comp.fab.*) + FabTokenTree
export * from "./fab-menu-tokens"; // FAB_MENU_TOKENS (md.comp.fab-menu.*) + its tree type
export * from "./docked-toolbar-tokens"; // DOCKED_TOOLBAR_TOKENS (md.comp.docked-toolbar.*) + its tree type
export * from "./floating-toolbar-tokens"; // FLOATING_TOOLBAR_TOKENS (md.comp.floating-toolbar.*) + its tree type
export * from "./dialog-tokens"; // DIALOG_TOKENS (md.comp.dialog.*) + DialogTokenTree
export * from "./time-picker-tokens"; // TIME_PICKER_TOKENS (md.comp.time-picker.*) + its tree type
export * from "./date-picker-tokens"; // DATE_PICKER_TOKENS (md.comp.date-picker.*) + its tree type
export * from "./date-range-picker-tokens"; // DATE_RANGE_PICKER_TOKENS (md.comp.date-range-picker.*) + its tree type
export * from "./carousel-tokens"; // CAROUSEL_TOKENS (md.comp.carousel.*) + its tree type
export * from "./scroll-field-tokens"; // SCROLL_FIELD_TOKENS (md.comp.scroll-field.*) + its tree type
export * from "./scrollbar-tokens"; // SCROLLBAR_TOKENS (md.comp.scrollbar.*) + its tree type
export * from "./loading-indicator-tokens"; // LOADING_INDICATOR_TOKENS (md.comp.loading-indicator.*) + its tree type
export * from "./foundation/component-tokens"; // defineComponentTokens/useComponentTokens/derive + TokenDefault/TokenTree/ComponentTokens types
export * from "./fab"; // Fab (alias FAB), AnimatedFab + FabProps/FabVariant/FabSize/AnimatedFabShape/ANIMATED_FAB_SHAPES
export * from "./segmented-button"; // SegmentedButton + option/props types
export * from "./button-group"; // ConnectedButtonGroup + option/props/size types
export * from "./split-button"; // SplitButton + item/props/variant/size types
export * from "./fab-menu"; // FabMenu + FabMenuItem/FabMenuProps

// Selection
export * from "./checkbox"; // Checkbox
export * from "./radio"; // Radio, RadioGroup
export * from "./switch"; // Switch
export * from "./slider"; // Slider

// Containers
export * from "./card"; // Card
export * from "./chip"; // Chip
export * from "./progress"; // LinearProgress, CircularProgress, WavyLinearProgress, CircularWavyProgress
export * from "./loading-indicator"; // LoadingIndicator, ContainedLoadingIndicator + props types
export * from "./badge"; // Badge
export * from "./divider"; // Divider

// Inputs
export * from "./text-field"; // TextField
export * from "./search-bar"; // SearchBar
export * from "./search-view"; // SearchView
export * from "./date-picker"; // DatePicker, DatePickerDialog, DatePickerInputDialog + props/date-math types
export * from "./date-range-picker"; // DateRangePicker + props type
export * from "./time-picker"; // TimePicker (dial), TimeInput, SwitchableTimePicker, TimeScroll, TimePickerDialog + dial geometry/metrics/props/time-math

// Navigation & lists
export * from "./top-app-bar"; // TopAppBar
export * from "./floating-toolbar"; // FloatingToolbar + FloatingToolbarItem/FloatingToolbarProps
export * from "./docked-toolbar"; // DockedToolbar + DockedToolbarProps
export * from "./navigation-bar"; // NavigationBar
export * from "./navigation-rail"; // NavigationRail
export * from "./navigation-drawer"; // NavigationDrawer + variant/props types
export * from "./tabs"; // Tabs
export * from "./list"; // List, ListItem
export * from "./navigation-suite"; // NavigationSuite + destination/layout types
export * from "./side-sheet"; // SideSheet + variant/action/props types

// Overlays
export * from "./dialog"; // Dialog, FullScreenDialog
export * from "./bottom-sheet"; // BottomSheet
export * from "./snackbar"; // Snackbar
export * from "./snackbar-host"; // SnackbarHost + SnackbarEntry/SnackbarHostProps
export * from "./menu"; // Menu, MenuItem
export * from "./tooltip"; // Tooltip
export * from "./rich-tooltip"; // RichTooltip + RichTooltipAction/RichTooltipProps
export * from "./foundation/color-scheme"; // createColorScheme/sourceColorFromPixels/schemeRole/ColorSchemeScope + ColorScheme(ColorSchemeOptions/SourceColorOptions/ColorSchemeVariant/Ref*) types
export * from "./foundation/material-theme"; // useMaterialTheme/MaterialThemeProvider + BaseTheme/MaterialTheme/TokenNode (md.ref + md.sys accessors)
export * from "./foundation/define-theme"; // defineMaterialTheme + AppTheme/ComponentTheme (md.comp.* for REGISTERED components only)

// Scroll family
export * from "./scroll-field"; // ScrollField (generic wrapping wheel) + geometry/colors helpers
export * from "./scrollbar"; // Scrollbar (presentational) + ScrollArea (real Scroll + fade) + geometry helper
export * from "./pull-to-refresh"; // PullToRefresh + pull progress/scale helpers
export * from "./foundation/spacing"; // SPACING_TOKENS (+ SpacingToken/SpacingTokenEntry), spacing() — the md.sys.measurement.space* scale

export * from "./carousel"; // Carousel + the ported keyline/geometry helpers
