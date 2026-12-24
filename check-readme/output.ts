import { transform } from 'lightningcss'
import postcss, { AtRule } from 'postcss'
import type { Container, Declaration, Document } from 'postcss'
import { cssCalls } from '../src/css-calls'
import { replaceCalls } from '../src/replace-calls'
import { selectorsOf } from './readme'
import type { Written } from './readme'

const desktopWidth = 1440
const mobileWidth = 375

interface Built {
  property: string
  value: string
  selectors: string[]
  media: string[]
}

const gumCall = cssCalls()
const converted = (text: string) => replaceCalls(text, gumCall)

const cssFunctions = new Set(['calc', 'clamp', 'max', 'min', 'var'])
const isName = (token: string) => /\p{L}/u.test(token)

const readCalls = (value: string) => {
  const calls: { name: string; call: string }[] = []
  replaceCalls(value, (name) => {
    if (!isName(name) || cssFunctions.has(name)) {
      return undefined
    }
    return (call) => {
      calls.push({ name, call })
      return undefined
    }
  })
  const outsideCalls = replaceCalls(value, (name) => (isName(name) ? () => '' : undefined))
  return { calls, balanced: !/[()]/.test(outsideCalls.replace(/url\([^()]*\)/g, '')) }
}

const contextOf = (decl: Declaration) => {
  const media: string[] = []
  for (let node: Container | Document | undefined = decl.parent; node; node = node.parent) {
    if (node instanceof AtRule && node.name === 'media') {
      media.push(node.params)
    }
  }
  const selectors = selectorsOf(decl).map((selector) => selector.replace(/\[data-v-\w+\]|\\/g, ''))
  return { selectors, media }
}

const declarationsIn = (stylesheets: string[]) => {
  const built: Built[] = []
  for (const css of stylesheets) {
    postcss.parse(css).walkDecls((decl) => {
      built.push({ property: decl.prop, value: decl.value, ...contextOf(decl) })
    })
  }
  return built
}

const comparisons = new Map([
  ['width<', (width: number, limit: number) => width < limit],
  ['width>=', (width: number, limit: number) => width >= limit],
  ['max-width:', (width: number, limit: number) => width <= limit],
  ['min-width:', (width: number, limit: number) => width >= limit],
])

const matches = (query: string, width: number) => {
  const [, not, comparison, limit] =
    /^(notalland)?\((width<|width>=|max-width:|min-width:)([\d.]+)px\)$/.exec(
      query.replace(/\s/g, ''),
    ) ?? []
  const compare = comparisons.get(comparison)
  if (!compare) {
    throw new Error(`cannot tell which screens "@media ${query}" matches`)
  }
  return compare(width, Number(limit)) !== Boolean(not)
}

const appliesTo = ({ media }: Built, width: number) => media.every((query) => matches(query, width))

const draftProblems = (built: Built[], variable: string) => {
  const onScreen = (width: number) =>
    built.findLast(
      (decl) =>
        decl.property === variable && decl.selectors.includes(':root') && appliesTo(decl, width),
    )
  const mobile = onScreen(mobileWidth)
  const onlyForNarrowScreens = mobile && !appliesTo(mobile, desktopWidth) ? mobile : undefined

  return [
    { screen: 'desktop', set: onScreen(desktopWidth) },
    { screen: 'mobile', set: onlyForNarrowScreens },
  ].flatMap(({ screen, set }) => {
    if (!set) {
      return [`${variable} is not set for ${screen}`]
    }
    return Number(set.value) > 0
      ? []
      : [`${variable} for ${screen} is "${set.value}", not a number without a unit`]
  })
}

const minified = (property: string, value: string) =>
  transform({
    filename: 'value.css',
    code: Buffer.from(`a{${property}:${value}}`),
    minify: true,
  })
    .code.toString()
    .slice(`a{${property}:`.length, -1)

export const problemsIn = (stylesheets: string[], written: Written[]) => {
  const read = written.map((entry) => ({ ...entry, ...readCalls(entry.value) }))
  if (read.every(({ calls, balanced }) => balanced && calls.length === 0)) {
    return ['the README examples contain no calls']
  }

  const built = declarationsIn(stylesheets)
  const drafts = new Set<string>()
  const problems = built
    .filter(({ value }) => converted(value) !== value)
    .map(({ value, selectors }) => `left unconverted in ${selectors.join(', ')}: ${value}`)

  for (const { selector, value, source, calls, balanced } of read) {
    if (!balanced) {
      problems.push(`cannot pair the parentheses of "${value}" in ${source}`)
    }
    for (const { name, call } of calls) {
      if (!gumCall(name)) {
        problems.push(
          `${call} in ${source} is neither a css-gum function nor a CSS function this check knows`,
        )
        continue
      }

      const expected = converted(call)
      if (expected === call) {
        problems.push(`css-gum does not accept ${call} in ${source}`)
        continue
      }

      const found = built.some(
        ({ property, value: builtValue, selectors }) =>
          selectors.includes(selector) &&
          minified(property, builtValue).includes(minified(property, expected)),
      )
      if (!found) {
        problems.push(`no converted value for ${call} in ${selector}`)
      }
      for (const [, variable] of expected.matchAll(/var\((--gum-draft[\w-]*)/g)) {
        drafts.add(variable)
      }
    }
  }

  return [...problems, ...[...drafts].flatMap((variable) => draftProblems(built, variable))]
}
