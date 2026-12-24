import { callsInClasses, callsInCss } from './readme'
import type { Readme, Written } from './readme'

interface Project {
  name: string
  packages: string[]
  build: string[]
  output: string
  write: (readme: Readme) => { files: Record<string, string>; written: Written[] }
}

const vite = { build: ['vite', 'build'], output: 'dist' }

// The README tells readers without @tailwindcss/postcss to delete that line
const withoutTailwindPostcss = (config: string) =>
  config.replace(/^.*@tailwindcss\/postcss.*\n/m, '')

const htmlPage = (body: string) =>
  `<!doctype html>\n<link rel="stylesheet" href="/style.css">\n${body}`

const elementFor = (css: string) =>
  `<div class="${[...css.matchAll(/\.([a-z][\w-]*)/gi)].map(([, name]) => name).join(' ')}"></div>`

export const projects: Project[] = [
  {
    name: 'Next.js + Tailwind',
    packages: ['next', 'react', 'react-dom', 'tailwindcss', '@tailwindcss/postcss'],
    build: ['next', 'build'],
    output: '.next/static',
    write: (readme) => {
      const html = readme.htmlExamples()
      return {
        files: {
          'postcss.config.mjs': readme.postcssConfig(),
          'app/globals.css': readme.tailwindCss(),
          'app/layout.jsx': `import './globals.css'
export default function Layout({ children }) {
  return <html><body>{children}</body></html>
}
`,
          'app/page.jsx': `export default function Page() {
  return <>${html.replaceAll('class=', 'className=')}</>
}
`,
        },
        written: callsInClasses(html),
      }
    },
  },
  {
    ...vite,
    name: 'Vite + @tailwindcss/vite',
    packages: ['vite', 'tailwindcss', '@tailwindcss/vite'],
    write: (readme) => {
      const html = readme.htmlExamples()
      return {
        files: {
          'postcss.config.mjs': withoutTailwindPostcss(readme.postcssConfig()),
          'vite.config.js': `import tailwindcss from '@tailwindcss/vite'
export default { plugins: [tailwindcss()] }
`,
          'style.css': readme.tailwindCss(),
          'index.html': htmlPage(html),
        },
        written: callsInClasses(html),
      }
    },
  },
  {
    ...vite,
    name: 'Vite + Vue',
    packages: ['vite', 'vue', '@vitejs/plugin-vue'],
    write: (readme) => {
      const css = readme.cssExample()
      return {
        files: {
          'postcss.config.mjs': withoutTailwindPostcss(readme.postcssConfig()),
          'vite.config.js': `import vue from '@vitejs/plugin-vue'
export default { plugins: [vue()] }
`,
          'style.css': readme.plainCss(),
          'App.vue': `<template>${elementFor(css)}</template>
<style scoped>
${css}</style>
`,
          'main.js': `import { createApp } from 'vue'
import App from './App.vue'
import './style.css'
createApp(App).mount('#app')
`,
          'index.html': `<!doctype html>
<div id="app"></div>
<script type="module" src="/main.js"></script>
`,
        },
        written: callsInCss(css),
      }
    },
  },
  {
    ...vite,
    name: 'Vite + Lightning CSS',
    packages: ['vite'],
    write: (readme) => {
      const css = readme.cssExample()
      return {
        files: {
          'vite.config.js': readme.lightningcssConfig(),
          'style.css': `${readme.plainCss()}${css}`,
          'index.html': htmlPage(elementFor(css)),
        },
        written: callsInCss(css),
      }
    },
  },
]
