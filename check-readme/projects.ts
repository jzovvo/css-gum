import { callsInClasses, callsInCss } from './readme'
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

// Tailwind finds classes in any file of the project. Left out of the pages, the README's HTML
// is never parsed by Next.js or Vite, which would hold it to more than being HTML
const forTailwindToScan = (html: string) => ({ 'examples.html': html })

const stylesheetPage = '<link rel="stylesheet" href="/style.css">\n'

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
          // No page of our own: Next.js always builds a 404 page, and that uses this layout
          'app/layout.js': `import './globals.css'
export default ({ children }) => children
`,
          ...forTailwindToScan(html),
        },
        written: callsInClasses(html),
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
        written: callsInClasses(html),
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
          'App.vue': `<template></template>
<style scoped>
${css}</style>
`,
          'main.js': `import { createApp } from 'vue'
import App from './App.vue'
import './style.css'
createApp(App).mount(document.body)
`,
          'index.html': '<script type="module" src="/main.js"></script>\n',
        },
        written: callsInCss(css),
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
        written: callsInCss(css),
      }
    },
  },
]
