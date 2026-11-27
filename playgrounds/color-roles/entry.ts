/**
 * Color roles (`color-roles`) — the registry entry: what the catalog lists, the knob view's
 * knobs and its examples. Pure data: the docs read it too.
 */

import type { Entry } from '../registry/model'

export const entry = {
  id: 'color-roles',
  section: 'styles',
  group: 'Color',
  title: 'Color roles',
  description:
'Color roles map a scheme\'s named colors to surfaces, text and interactive elements, and every role has a light and a dark value.',
  spec: 'styles/color/roles',
  knobs: ['role', 'contrast'],
  examples: [
    {
      id: 'primary',
      title: 'Primary',
      description: 'Primary, on primary, primary container and on primary container.',
      source: 'spec',
      knob: 'role',
      values: [
        'primary',
        'onPrimary',
        'primaryContainer',
        'onPrimaryContainer',
      ],
    },
    {
      id: 'secondary',
      title: 'Secondary',
      description: 'Secondary, on secondary, secondary container and on secondary container.',
      source: 'spec',
      knob: 'role',
      values: [
        'secondary',
        'onSecondary',
        'secondaryContainer',
        'onSecondaryContainer',
      ],
    },
    {
      id: 'tertiary',
      title: 'Tertiary',
      description: 'Tertiary, on tertiary, tertiary container and on tertiary container.',
      source: 'spec',
      knob: 'role',
      values: [
        'tertiary',
        'onTertiary',
        'tertiaryContainer',
        'onTertiaryContainer',
      ],
    },
    {
      id: 'error',
      title: 'Error',
      description: 'Error, on error, error container and on error container.',
      source: 'spec',
      knob: 'role',
      values: [
        'error',
        'onError',
        'errorContainer',
        'onErrorContainer',
      ],
    },
    {
      id: 'surface-containers',
      title: 'Surface containers',
      description: 'Surface and the five surface container levels, from lowest to highest.',
      source: 'spec',
      knob: 'role',
      values: [
        'surface',
        'surfaceContainerLowest',
        'surfaceContainerLow',
        'surfaceContainer',
        'surfaceContainerHigh',
        'surfaceContainerHighest',
      ],
    },
    {
      id: 'inverse',
      title: 'Inverse',
      description: 'Inverse surface, inverse on surface and inverse primary.',
      source: 'spec',
      knob: 'role',
      values: ['inverseSurface', 'inverseOnSurface', 'inversePrimary'],
    },
    {
      id: 'outline',
      title: 'Outline',
      description: 'Outline and outline variant.',
      source: 'spec',
      knob: 'role',
      values: ['outline', 'outlineVariant'],
    },
  ],
} satisfies Entry
