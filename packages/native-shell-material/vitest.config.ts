import { nshPool } from '@teages/vitest-native-shell'
import { defineProject } from 'vitest/config'

export default defineProject({
  test: {
    name: 'native-shell-material',
    pool: nshPool({ root: import.meta.dirname }),
    include: ['tests/**/*.spec.{ts,tsx}'],
  },
})
