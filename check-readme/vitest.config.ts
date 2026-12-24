import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    dir: 'check-readme',
    include: ['**/*.check.ts'],
    hookTimeout: 600_000,
    testTimeout: 300_000,
  },
})
