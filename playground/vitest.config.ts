import { nshPool } from '@teages/vitest-native-shell'
import { defineProject } from 'vitest/config'

export default defineProject({
  test: {
    name: 'playground',
    pool: nshPool({ root: import.meta.dirname }),
    include: ['**/*.spec.{ts,tsx}'],
  },
})
