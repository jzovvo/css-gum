import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: { include: ['tests/**/*.e2e.ts'], hookTimeout: 600_000, testTimeout: 300_000 },
})
