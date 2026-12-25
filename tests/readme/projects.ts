import { examples } from './output'
import type { Setups } from './setups'

interface Project {
  name: string
  packages: string[]
  build: string[]
  output: string
  files: (setups: Setups) => Record<string, string>
}

const vite = { build: ['vite', 'build'], output: 'dist' }

const withoutTailwindPostcss = (config: string) =>
  config.replace(/^.*@tailwindcss\/postcss.*\n/m, '')

const htmlPage = (head: string, body: string) => `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>css-gum</title>
    ${head}
  </head>
  <body>
    ${body}
  </body>
</html>
`

const stylesheetPage = htmlPage('<link rel="stylesheet" href="/style.css" />', '')

export const projects: Project[] = [
  {
    name: 'Next.js + Tailwind',
    packages: ['next', 'react', 'react-dom', 'tailwindcss', '@tailwindcss/postcss'],
    build: ['next', 'build'],
    output: '.next',
    files: (setups) => ({
      'postcss.config.mjs': setups.postcssConfig(),
      'app/globals.css': setups.tailwindCss(),
      'app/layout.jsx': `import './globals.css'
export default function Layout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
`,
      'app/page.jsx': `export default function Page() {
  return <h1>css-gum</h1>
}
`,
      'examples.html': examples.html,
    }),
  },
  {
    ...vite,
    name: 'Vite + @tailwindcss/vite',
    packages: ['vite', 'tailwindcss', '@tailwindcss/vite'],
    files: (setups) => ({
      'postcss.config.mjs': withoutTailwindPostcss(setups.postcssConfig()),
      'vite.config.js': `import tailwindcss from '@tailwindcss/vite'
export default { plugins: [tailwindcss()] }
`,
      'style.css': setups.tailwindCss(),
      'index.html': stylesheetPage,
      'examples.html': examples.html,
    }),
  },
  {
    ...vite,
    name: 'Vite + Vue',
    packages: ['vite', 'vue', '@vitejs/plugin-vue'],
    files: (setups) => ({
      'postcss.config.mjs': withoutTailwindPostcss(setups.postcssConfig()),
      'vite.config.js': `import vue from '@vitejs/plugin-vue'
export default { plugins: [vue()] }
`,
      'style.css': setups.plainCss(),
      'App.vue': `<template><h1>css-gum</h1></template>
<style scoped>
${examples.css}
</style>
`,
      'main.js': `import { createApp } from 'vue'
import App from './App.vue'
import './style.css'
createApp(App).mount('#app')
`,
      'index.html': htmlPage(
        '',
        '<div id="app"></div><script type="module" src="/main.js"></script>',
      ),
    }),
  },
  {
    ...vite,
    name: 'Vite + Lightning CSS',
    packages: ['vite'],
    files: (setups) => ({
      'vite.config.js': setups.lightningcssConfig(),
      'style.css': `${setups.plainCss()}${examples.css}`,
      'index.html': stylesheetPage,
    }),
  },
]
