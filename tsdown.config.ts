import { defineConfig } from 'tsdown'

export default defineConfig({
  entry: { index: 'src/index.ts', postcss: 'src/postcss.ts', lightningcss: 'src/lightningcss.ts' },
  format: 'esm',
  dts: true,
  sourcemap: true,
  publint: { level: 'suggestion', strict: true },
  attw: { profile: 'esm-only', level: 'error' },
})
