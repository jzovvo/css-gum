import vue from '@vitejs/plugin-vue'
import cssGum from 'css-gum/postcss'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [vue()],
  css: { postcss: { plugins: [cssGum()] } },
})
