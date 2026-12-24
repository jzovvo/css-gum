import { transform } from 'lightningcss'
import postcss, { AtRule, Rule } from 'postcss'
import type { Container, Declaration, Document } from 'postcss'
import { formulaOf, gumNames } from '../src/formulas'
import type { Written } from './readme'

const desktopWidth = 1440
const mobileWidth = 375

interface Built {
  property: string
  value: string
  selectors: string[]
  media: string[]
}

const convertedCss = (name: string, args: string[]) => {
  const known = gumNames.find((gumName) => gumName === name)
  const conversion = known && formulaOf(known)(args)
  return conversion && 'css' in conversion ? conversion.css : undefined
}

const contextOf = (decl: Declaration) => {
  let selectors: string[] | undefined
  const media: string[] = []
  for (let node: Container | Document | undefined = decl.parent; node; node = node.parent) {
    if (node instanceof Rule) {
      selectors ??= node.selector
        .split(/(?<!\\),/)
        .map((selector) => selector.replace(/\[data-v-\w+\]|\\/g, '').trim())
    } else if (node instanceof AtRule && node.name === 'media') {
      media.push(node.params)
    }
  }
  return { selectors: selectors ?? [], media }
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
  if (written.length === 0) {
    return ['the README examples contain no calls']
  }

  const built = declarationsIn(stylesheets)
  const drafts = new Set<string>()
  const writtenCall = new RegExp(`(?<![-\\w])(${written.map(({ name }) => name).join('|')})\\(`)
  const problems = built
    .filter(({ value }) => writtenCall.test(value))
    .map(({ value, selectors }) => `left unconverted in ${selectors.join(', ')}: ${value}`)

  for (const { selector, call, name, args } of written) {
    const expected = convertedCss(name, args)
    const converted =
      expected !== undefined &&
      built.some(
        ({ property, value, selectors }) =>
          selectors.includes(selector) &&
          minified(property, value).includes(minified(property, expected)),
      )
    if (!converted) {
      problems.push(`no converted value for ${call} in ${selector}`)
    }
    for (const [, variable] of (expected ?? '').matchAll(/var\((--gum-draft[\w-]*)/g)) {
      drafts.add(variable)
    }
  }

  return [...problems, ...[...drafts].flatMap((variable) => draftProblems(built, variable))]
}
