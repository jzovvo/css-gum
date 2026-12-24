import { configDefaults, defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
    // .claude/worktrees 放的是別的工作的副本；vitest 不像 lint 和排版那樣照 .gitignore 略過
    exclude: [...configDefaults.exclude, '.claude/**'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      include: ['src/**/*'],
      exclude: [
        'node_modules/',
        'dist/',
        'tests/',
        '*.config.*',
        'test.mjs',
        'src/**/*.test.ts',
        'src/**/*.spec.ts',
      ],
      clean: true,
    },
  },
})
