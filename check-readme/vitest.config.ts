import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    dir: 'check-readme',
    include: ['**/*.check.ts'],
    // Installing and building from the npm registry takes minutes
    hookTimeout: 600_000,
    testTimeout: 300_000,
  },
})
