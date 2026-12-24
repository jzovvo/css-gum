import { defineConfig } from 'tsdown'

export default defineConfig({
  entry: { index: 'src/index.browser.ts', node: 'src/index.node.ts' },
  format: 'esm',
  dts: true,
  sourcemap: true,
  publint: { level: 'suggestion', strict: true },
  attw: { profile: 'esm-only', level: 'error' },
})
