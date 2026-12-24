import { defineConfig } from 'vitest/config'

export default defineConfig({ test: { dir: 'check-entries', include: ['**/*.check.ts'] } })
