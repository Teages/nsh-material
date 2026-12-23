/**
 * MD3 Expressive — public barrel.
 *
 * The ONE public entry: everything outside `src/` (the playgrounds, the test
 * fixtures, apps) imports from here, never from a component file. That
 * firewall is what lets the internal layout move without touching callers.
 *
 * Layout: one `export *` per FAMILY, where a family is a folder under
 * `src/components/<name>/` whose `index.tsx` re-exports the implementation
 * and its `md.comp.*` token tree. Foundation modules under
 * `src/foundation/` are exported one by one. No two families export the
 * same name (keep it so by hand: the barrel's `export *` lines must stay
 * collision-free).
 *
 * Usage:
 * ```tsx
 * import { Button, Card, SPRING_FAST_SPATIAL } from "nsh-material";
 * ```
 */

export * from './components/badge' // Badge, BADGE_TOKENS
export * from './components/bottom-sheet' // BottomSheet, BOTTOM_SHEET_TOKENS
// Buttons & FABs
export * from './components/button' // Button, IconButton + their props/variant/size types, BUTTON_TOKENS, ICON_BUTTON_TOKENS
export * from './components/button-group' // ConnectedButtonGroup + option/props/size types, BUTTON_GROUP_TOKENS
// Containers
export * from './components/card' // Card, CARD_TOKENS
export * from './components/carousel' // Carousel + the ported keyline/geometry helpers, CAROUSEL_TOKENS
// Selection
export * from './components/checkbox' // Checkbox, CHECKBOX_TOKENS
export * from './components/chip' // Chip, CHIP_TOKENS
export * from './components/date-picker' // DatePicker, DatePickerDialog, DatePickerInputDialog + props/date-math types, DATE_PICKER_TOKENS
export * from './components/date-range-picker' // DateRangePicker + props type, DATE_RANGE_PICKER_TOKENS

// Overlays
export * from './components/dialog' // Dialog, FullScreenDialog, DIALOG_TOKENS
export * from './components/divider' // Divider, DIVIDER_TOKENS
export * from './components/docked-toolbar' // DockedToolbar + DockedToolbarProps, TOOLBAR_TOKENS
export * from './components/fab' // Fab, AnimatedFab + FabProps/FabVariant/FabSize/AnimatedFabShape/ANIMATED_FAB_SHAPES, FAB_SPEC_TOKENS/EXTENDED_FAB_TOKENS
export * from './components/fab-menu' // FabMenu + FabMenuItem/FabMenuProps, FAB_MENU_TOKENS
export * from './components/floating-toolbar' // FloatingToolbar + FloatingToolbarItem/FloatingToolbarProps

export * from './components/list' // List, ListItem, LIST_TOKENS
export * from './components/loading-indicator' // LoadingIndicator, ContainedLoadingIndicator + props types, LOADING_INDICATOR_TOKENS, LOADING_INDICATOR_SHAPES
export * from './components/menu' // Menu, MenuItem, MENU_TOKENS
export * from './components/navigation-bar' // NavigationBar, NAVIGATION_BAR_TOKENS

export * from './components/navigation-drawer' // NavigationDrawer + variant/props types, NAVIGATION_DRAWER_TOKENS
export * from './components/navigation-rail' // NavigationRail, NAVIGATION_RAIL_TOKENS
export * from './components/navigation-suite' // NavigationSuite + destination/layout types
export * from './components/progress' // LinearProgress, CircularProgress, WavyLinearProgress, CircularWavyProgress, PROGRESS_TOKENS
export * from './components/pull-to-refresh' // PullToRefresh + pull progress/scale helpers
export * from './components/radio' // Radio, RadioGroup, RADIO_TOKENS

export * from './components/rich-tooltip' // RichTooltip + RichTooltipAction/RichTooltipProps, RICH_TOOLTIP_TOKENS
// Scroll & motion services
export * from './components/scroll-field' // ScrollField (generic wrapping wheel) + geometry/colors helpers, SCROLL_FIELD_TOKENS
export * from './components/scrollbar' // Scrollbar (presentational) + ScrollArea (real Scroll + fade) + geometry helper, SCROLLBAR_TOKENS
export * from './components/search-bar' // SearchBar, SEARCH_BAR_TOKENS
export * from './components/search-view' // SearchView, SEARCH_VIEW_TOKENS
export * from './components/segmented-button' // SegmentedButton + option/props types, SEGMENTED_BUTTON_TOKENS

export * from './components/side-sheet' // SideSheet + variant/action/props types, SIDE_SHEET_TOKENS
export * from './components/slider' // Slider, SLIDER_TOKENS
export * from './components/snackbar' // Snackbar, SNACKBAR_TOKENS
export * from './components/snackbar-host' // SnackbarHost + SnackbarEntry/SnackbarHostProps
export * from './components/split-button' // SplitButton + item/props/variant/size types, SPLIT_BUTTON_TOKENS
export * from './components/switch' // Switch, SWITCH_TOKENS
export * from './components/tabs' // Tabs, TABS_TOKENS
// Inputs
export * from './components/text-field' // TextField, FILLED/OUTLINED_TEXT_FIELD_TOKENS
export * from './components/time-picker' // TimePicker (dial), TimeInput, SwitchableTimePicker, TimeScroll, TimePickerDialog + dial geometry/metrics/props/time-math, TIME_PICKER_TOKENS
export * from './components/tooltip' // Tooltip, TOOLTIP_TOKENS

// Navigation & lists
export * from './components/top-app-bar' // TopAppBar, AppBarWithSearch + props/scroll types, TOP_APP_BAR_TOKENS

// Foundation — the shared primitives, by module: the interaction layer (the focus-trap stop, the
// silent programmatic focus, the modal layer, the ink ripple, roving focus), style, motion, shape, the icon slot contract and transitions
export * from './foundation/focus' // focusSilently/consumeSilentFocus — a focus the library moves itself reveals no tooltip on the node it lands on
export * from './foundation/focus-sentinel' // FocusTrapSentinel — the boxless Tab stop a modal's focus trap wraps on
export type { IconProps, IconSlot } from './foundation/icon-slot' // what a component icon slot takes: an element, or a constructor of the slot's reactive size/color/strokeWidth (the library ships no icon set)
export * from './foundation/modal-surface' // ModalSurface + ModalSurfaceProps/ModalPlacement/ModalDismissReason, modalDismissScope — the native modal layer with close-attempt routing
export * from './foundation/motion' // SPRING_*/EASING_*/DURATION presets, the reduced-motion policy (springTo/timingTo/noTransitionWhenReduced/layoutAnimationAllowed), createOverlayTimeline (a modal overlay's show/hide bookkeeping), PageTransition, directional/enter-exit/container/skeleton motion data
export * from './foundation/multi-select' // desktop multi-selection: multiSelectClick/RangeStep/Toggle/All/Clear, isPrimarySelectModifier, createMultiSelect + MultiSelect/MultiSelectState/MultiSelectItem/MultiSelectOptions types
export * from './foundation/ripple' // createRipple + RippleApi/PressedLayer — the Material ink ripple
export * from './foundation/roving-focus' // rovingFocus/rovingWebHandoff + RovingFocus/RovingFocusOptions/RovingItemProps/… types, rovingFirstIndex/rovingLastIndex/rovingNextIndex
export * from './foundation/shape' // Shape/Vertex, MATERIAL_SHAPES(/NAMES/BLOCKERS), buildShape/buildShapeCubics/buildShapeOutline, morphPolygonPoints/morphKeyframes
export * from './foundation/style' // withAlpha/blend/shadowWithColor/elevationShadow/parseShadowLayers/shadowBleed/elevationBleed/shadowBleedGrid/stateLayerBackground/springTransition/hitSlopForTarget — style math over token values
// Foundation — theme: building themes (the shipped baseline, merge tools, scheme generation)
export * from './foundation/theme/baseline' // materialRef, lightSys, darkSys, the medium/high contrast sys layers, BASELINE_COLOR — the shipped baseline layers
export * from './foundation/theme/color-scheme' // createColorScheme/sourceColorFromPixels/schemeRole/schemeTheme + ColorScheme(ColorSchemeOptions/SourceColorOptions/ColorSchemeVariant) types
export * from './foundation/theme/extend' // extendRef/extendSys/extendComponents — partial-theme merge tools
export * from './foundation/theme/static' // the baseline data read without a theme: typeStyle/elevationStyle/cornerRadius/spring/springConfig/bezier/duration/STATE_LAYER_OPACITY/SPACING_TOKENS/spacing
// Foundation — token: the Material token core (provider + read chain, no data)
export * from './foundation/token/component-tokens' // useCompTokens<Contract>(name, defaults) + derive + TokenDefault/TokenTree/ComponentDefaults types
export * from './foundation/token/define-theme' // defineMaterialTheme + AppTheme/ComponentTheme/ComponentOverrides (md.comp.* for REGISTERED defaults only)
export * from './foundation/token/keys' // RoleName/ROLE_NAMES, RefKey/REF_TONES, CornerToken, TypeRole, SpacingToken, SpringToken, … — the token vocabulary
export * from './foundation/token/material-theme' // MaterialThemeProvider/useMaterialTheme/useMaterialThemeSource/createThemeSource/themeOf + BaseTheme/RefDefinition/SysDefinition/TokenNode/tokenPath/TOKEN_META (md.ref + md.sys nodes)
export * from './foundation/token/read' // typeStyleFrom/cornerRadiusFrom/spacingFrom/springFrom/springConfigFrom/bezierFrom/easingFrom/durationFrom/stateLayerOpacityFrom — readers over a provided theme
export * from './foundation/transition' // createPageTransition/createPresence/ContainerTransform/Skeleton controllers + primitives
// Foundation — layout: the window's size class (the MD3 breakpoints)
export * from './foundation/window-size-class' // WINDOW_SIZE_BREAKPOINTS, windowSizeClass, useWindowSizeClass + WindowSizeClass
