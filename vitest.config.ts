import { configDefaults, defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    globals: true,
    exclude: [...configDefaults.exclude, '.claude/**'],
    coverage: {
      reporter: ['text', 'json', 'html'],
      include: ['src/**/*'],
    },
  },
})
