import { describe, expect, it } from 'vitest'
import { setupsIn } from './setups'

const markdownOf = (codes: string[]) => codes.map((code) => `\`\`\`js\n${code}\`\`\`\n`).join('')

const installed = {
  postcssConfig: "plugins: { 'css-gum/postcss': {} }\n",
  lightningcssConfig: `import cssGum from 'css-gum/lightningcss'
css: { transformer: 'lightningcss', lightningcss: { visitor: cssGum() } }
`,
  tailwindCss: "@import 'tailwindcss';\n:root { --gum-draft: 1440; }\n",
  plainCss: ':root { --gum-draft: 1440; }\n@media (width < 768px) {}\n',
}

const commented: typeof installed = {
  postcssConfig: `plugins: {
  'css-gum/postcss': {
    // to rename, pass names: (see Renaming)
  },
}
`,
  lightningcssConfig: `import cssGum from 'css-gum/lightningcss'
css: { transformer: 'lightningcss', lightningcss: { visitor: cssGum(/* names: */) } }
`,
  tailwindCss: "@import 'tailwindcss'; /* names: */\n:root { --gum-draft: 1440; }\n",
  plainCss: ':root { --gum-draft: 1440; } /* names: */\n@media (width < 768px) {}\n',
}

const lookAlikes = [
  'plugins: { autoprefixer: {} }\n',
  "plugins: { 'css-gum/postcss': { names: { vw: 'gw' } } }\n",
  "css: { transformer: 'lightningcss' }\n",
  `import cssGum from 'css-gum/lightningcss'
css: { transformer: 'lightningcss', lightningcss: { visitor: cssGum({ names: { vw: 'gw' } }) } }
`,
  "import cssGum from 'css-gum/lightningcss'\ntransform({ visitor: cssGum() })\n",
  "@import 'tailwindcss';\n",
  "@import 'tailwindcss';\n.promo { --gum-draft: 750; }\n@media print {}\n",
  ':root { --gap: vw(24); }\n@media (width < 768px) {}\n',
  "@import 'tailwindcss';\n:root {} /* --gum-draft: 1440 */\n@media print {}\n",
]

const setups = [
  ['postcssConfig', 'README.md: the PostCSS config is missing'],
  ['lightningcssConfig', 'README.md: the Lightning CSS config is missing'],
  ['tailwindCss', 'README.md: the global CSS for Tailwind is missing'],
  ['plainCss', 'README.md: the CSS settings without Tailwind are missing'],
] as const

describe('the setups taken from a README', () => {
  it.each(setups)('takes %s from the install steps, whatever code comes first', (name) => {
    const markdown = markdownOf([...lookAlikes, ...Object.values(installed)])

    expect(setupsIn('README.md', markdown)[name]()).toBe(installed[name])
  })

  it.each(setups)('takes %s with comments in it', (name) => {
    const markdown = markdownOf(Object.values(commented))

    expect(setupsIn('README.md', markdown)[name]()).toBe(commented[name])
  })

  it.each(setups)('says %s is missing instead of taking other code', (name, message) => {
    const others = Object.values({ ...installed, [name]: '' })
    const markdown = markdownOf([...lookAlikes, ...others])

    expect(() => setupsIn('README.md', markdown)[name]()).toThrow(message)
  })
})
