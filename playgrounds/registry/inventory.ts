/**
 * The fixed entry inventory — what the
 * catalog is EXPECTED to hold, written down independently of the registry
 * so `registry.test.ts` can catch both invented ids and silently dropped
 * checklist rows.
 *
 * This is not data the UI reads: the app renders the registry
 * (`./index.ts`). Every group here must be populated, in this order, once
 * P2 lands; until then a group is allowed to be empty and a partially
 * filled group fails the test.
 */

/** group id → the entry ids it must hold, in display order. */
export const EXPECTED_ENTRY_IDS: Record<string, string[]> = {
  // Components — 40
  'actions': [
    'buttons',
    'button-groups',
    'extended-fab',
    'fab',
    'fab-menu',
    'icon-buttons',
    'segmented-buttons',
    'split-button',
  ],
  'communication': [
    'badges',
    'loading-indicator',
    'progress-indicators',
    'pull-to-refresh',
    'snackbar',
    'tooltips',
  ],
  'containment': [
    'bottom-sheets',
    'cards',
    'carousel',
    'dialogs',
    'divider',
    'lists',
    'scrollbar',
    'side-sheets',
  ],
  'navigation': [
    'app-bars',
    'app-bar-with-search',
    'navigation-bar',
    'navigation-drawer',
    'navigation-rail',
    'tabs',
    'toolbars',
  ],
  'selection': [
    'checkbox',
    'chips',
    'date-pickers',
    'menus',
    'radio-button',
    'scroll-field',
    'sliders',
    'switch',
    'time-pickers',
  ],
  'text-inputs': ['search', 'text-fields'],
  // Styles — 15
  'color': [
    'color-roles',
    'baseline-scheme',
    'dynamic-color',
    'custom-brand-color',
  ],
  'elevation': ['elevation-levels'],
  'icons': ['icons'],
  'motion': ['motion-overview', 'motion-easing', 'motion-transitions'],
  'shape': ['corner-radius-scale', 'shape-library', 'shape-morph'],
  'spacing': ['spacing'],
  'typography': ['type-scale', 'emphasized-type'],
  // Foundations — 4
  'layout': ['window-size-classes', 'canonical-layouts', 'navigation-suite'],
  'interaction': ['states'],
}

/** The per-section totals the inventory adds up to. */
export const EXPECTED_TOTALS = {
  foundations: 4,
  styles: 15,
  components: 40,
  total: 59,
}
