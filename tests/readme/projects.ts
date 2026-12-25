import { valuesInClasses, valuesInCss } from './readme'
import type { Readme, Written } from './readme'

interface Project {
  name: string
  packages: string[]
  build: string[]
  output: string
  setUp: (readme: Readme) => { files: Record<string, string>; written: Written[] }
}

const vite = { build: ['vite', 'build'], output: 'dist' }

const withoutTailwindPostcss = (config: string) =>
  config.replace(/^.*@tailwindcss\/postcss.*\n/m, '')

const forTailwindToScan = (html: string) => ({ 'examples.html': html })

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
    setUp: (readme) => {
      const html = readme.htmlExamples()
      return {
        files: {
          'postcss.config.mjs': readme.postcssConfig(),
          'app/globals.css': readme.tailwindCss(),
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
          ...forTailwindToScan(html),
        },
        written: valuesInClasses(html),
      }
    },
  },
  {
    ...vite,
    name: 'Vite + @tailwindcss/vite',
    packages: ['vite', 'tailwindcss', '@tailwindcss/vite'],
    setUp: (readme) => {
      const html = readme.htmlExamples()
      return {
        files: {
          'postcss.config.mjs': withoutTailwindPostcss(readme.postcssConfig()),
          'vite.config.js': `import tailwindcss from '@tailwindcss/vite'
export default { plugins: [tailwindcss()] }
`,
          'style.css': readme.tailwindCss(),
          'index.html': stylesheetPage,
          ...forTailwindToScan(html),
        },
        written: valuesInClasses(html),
      }
    },
  },
  {
    ...vite,
    name: 'Vite + Vue',
    packages: ['vite', 'vue', '@vitejs/plugin-vue'],
    setUp: (readme) => {
      const css = readme.cssExample()
      return {
        files: {
          'postcss.config.mjs': withoutTailwindPostcss(readme.postcssConfig()),
          'vite.config.js': `import vue from '@vitejs/plugin-vue'
export default { plugins: [vue()] }
`,
          'style.css': readme.plainCss(),
          'App.vue': `<template><h1>css-gum</h1></template>
<style scoped>
${css}</style>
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
        },
        written: valuesInCss(css),
      }
    },
  },
  {
    ...vite,
    name: 'Vite + Lightning CSS',
    packages: ['vite'],
    setUp: (readme) => {
      const css = readme.cssExample()
      return {
        files: {
          'vite.config.js': readme.lightningcssConfig(),
          'style.css': `${readme.plainCss()}${css}`,
          'index.html': stylesheetPage,
        },
        written: valuesInCss(css),
      }
    },
  },
]
