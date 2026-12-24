import { readFileSync } from 'node:fs'
import postcss from 'postcss'
import type { Rule } from 'postcss'
import { gumNames } from '../src/formulas'
import type { GumName } from '../src/formulas'

export const readmes = [
  { file: 'README.md', install: 'How do I install it?', usage: 'How do I…?' },
  { file: 'README.zh-TW.md', install: '怎麼裝？', usage: '我想做○○，怎麼寫？' },
]

export const callPattern = new RegExp(`(?<![-\\w])(${gumNames.join('|')})\\(([^()]*)\\)`, 'g')

export interface Written {
  selector: string
  call: string
  name: GumName
  args: string[]
}

const callsIn = (text: string, selector: string): Written[] =>
  [...text.matchAll(callPattern)].map(([call, name, args]) => ({
    selector,
    call,
    name: name as GumName,
    args: args.split(','),
  }))

export const callsInClasses = (html: string) =>
  [...html.matchAll(/class="([^"]*)"/g)].flatMap(([, classes]) =>
    classes.split(/\s+/).flatMap((name) => callsIn(name, `.${name}`)),
  )

export const callsInCss = (css: string) => {
  const written: Written[] = []
  postcss.parse(css).walkDecls((decl) => {
    written.push(...callsIn(decl.value, (decl.parent as Rule).selector))
  })
  return written
}

export const readReadme = ({ file, install, usage }: (typeof readmes)[number]) => {
  const text = readFileSync(new URL(`../${file}`, import.meta.url), 'utf8')

  const section = (heading: string) => {
    const [, rest] = text.split(`\n## ${heading}\n`)
    if (rest === undefined) {
      throw new Error(`${file}: no section "## ${heading}"`)
    }
    return rest.split('\n## ')[0]
  }

  const blocks = (markdown: string, language: string) =>
    [...markdown.matchAll(new RegExp(`^\`\`\`${language}\\n([\\s\\S]*?)^\`\`\`$`, 'gm'))].map(
      ([, code]) => code,
    )

  const only = (found: string[], what: string) => {
    if (found.length !== 1) {
      throw new Error(`${file}: expected 1 ${what}, found ${found.length}`)
    }
    return found[0]
  }

  const installBlock = (language: string, marker: string) =>
    only(
      blocks(section(install), language).filter((code) => code.includes(marker)),
      `${language} block containing "${marker}" under "## ${install}"`,
    )

  const openingCss = (setsRoot: boolean) =>
    only(
      blocks(section(usage).split('\n### ')[0], 'css').filter(
        (code) => code.includes(':root') === setsRoot,
      ),
      `css block ${setsRoot ? 'with' : 'without'} ":root" at the start of "## ${usage}"`,
    )

  return {
    postcssConfig: () => installBlock('js', 'plugins'),
    lightningcssConfig: () => installBlock('js', 'lightningcss'),
    tailwindCss: () => installBlock('css', "@import 'tailwindcss'"),
    plainCss: () => openingCss(true),
    cssExample: () => openingCss(false),
    htmlExamples: () => blocks(section(usage), 'html').join(''),
  }
}

export type Readme = ReturnType<typeof readReadme>
