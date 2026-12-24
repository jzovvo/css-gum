import cssGum from 'css-gum/lightningcss'
import { defineConfig } from 'vite'

export default defineConfig({
  css: {
    transformer: 'lightningcss',
    lightningcss: { visitor: cssGum() },
  },
})
