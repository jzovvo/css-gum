import { describe, expect, it } from 'vitest'
import { setupsIn } from './setups'

const block = (code: string) => `\`\`\`js\n${code}\n\`\`\`\n`

const installed = {
  postcssConfig: "plugins: { 'css-gum/postcss': {} }\n",
  lightningcssConfig: "transformer: 'lightningcss', visitor: cssGum()\n",
  tailwindCss: "@import 'tailwindcss';\n",
  plainCss: ':root {}\n@media (width < 768px) {}\n',
}

const renaming = [
  "plugins: { 'css-gum/postcss': { names: { vw: 'gw' } } }",
  "transformer: 'lightningcss', visitor: cssGum({ names: { vw: 'gw' } })",
  "@import 'tailwindcss'; /* names: */",
  ':root {} /* names: */\n@media (width < 768px) {}',
]
  .map(block)
  .join('')

const names = Object.keys(installed) as (keyof typeof installed)[]

describe('the setups taken from a README', () => {
  it.each(names)('takes %s from the install steps, even after the renaming one', (name) => {
    const markdown =
      renaming +
      Object.values(installed)
        .map((code) => block(code.trim()))
        .join('')

    expect(setupsIn('README.md', markdown)[name]()).toBe(installed[name])
  })

  it.each([
    ['postcssConfig', 'README.md: the PostCSS config is missing'],
    ['lightningcssConfig', 'README.md: the Lightning CSS config is missing'],
    ['tailwindCss', 'README.md: the global CSS for Tailwind is missing'],
    ['plainCss', 'README.md: the CSS settings without Tailwind are missing'],
  ] as const)('does not stand a renaming block in for %s', (name, message) => {
    expect(() => setupsIn('README.md', renaming)[name]()).toThrow(message)
  })
})
