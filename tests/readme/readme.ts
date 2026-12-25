import { readFileSync } from 'node:fs'
import postcss, { Rule } from 'postcss'
import type { Container, Declaration, Document } from 'postcss'

export const readmes = [
  { file: 'README.md', install: 'How do I install it?', usage: 'How do I…?' },
  { file: 'README.zh-TW.md', install: '怎麼裝？', usage: '我想做○○，怎麼寫？' },
]

export interface Written {
  selector: string
  value: string
  source: string
}

export const valuesInClasses = (html: string): Written[] =>
  [...html.matchAll(/class=(["'])([\s\S]*?)\1/g)].flatMap(([source, , classes]) =>
    classes.split(/\s+/).map((name) => ({
      selector: `.${name}`,
      value: name.replace(/(?<!\\)_/g, ' '),
      source,
    })),
  )

export const selectorsOf = (decl: Declaration) => {
  for (let node: Container | Document | undefined = decl.parent; node; node = node.parent) {
    if (node instanceof Rule) {
      return node.selectors
    }
  }
  return []
}

const parse = (css: string) => {
  try {
    return postcss.parse(css)
  } catch (cause) {
    throw new Error(`cannot parse this CSS in the README:\n${css}`, { cause })
  }
}

export const valuesInCss = (css: string) => {
  const written: Written[] = []
  parse(css).walkDecls((decl) => {
    for (const selector of selectorsOf(decl)) {
      written.push({ selector, value: decl.value, source: `"${decl.prop}: ${decl.value}"` })
    }
  })
  return written
}

export const readReadme = ({ file, install, usage }: (typeof readmes)[number]) => {
  const text = readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8')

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
    everyExample: () => [
      ...blocks(text, 'html').flatMap(valuesInClasses),
      ...blocks(text, 'css').flatMap(valuesInCss),
    ],
  }
}

export type Readme = ReturnType<typeof readReadme>
