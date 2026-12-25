import postcss, { AtRule, Rule } from 'postcss'
import type { Container, Declaration, Document } from 'postcss'

const desktopCall = 300
const mobileCall = 160

export const examples = {
  html: `<div class="w-[vw(${desktopCall})] max-p1:w-[vw(${mobileCall})]"></div>`,
  css: `.card { width: vw(${desktopCall}) }
@media (width < 768px) { .card { width: vw(${mobileCall}) } }`,
}

const screens = [
  { screen: 'desktop', draft: 1440 },
  { screen: 'mobile', draft: 375 },
]

const contextOf = (decl: Declaration) => {
  const selectors: string[] = []
  const media: string[] = []
  for (let node: Container | Document | undefined = decl.parent; node; node = node.parent) {
    if (node instanceof Rule) {
      selectors.push(...node.selectors)
    } else if (node instanceof AtRule && node.name === 'media') {
      media.push(node.params)
    }
  }
  return { selectors, media }
}

const rootDraftsIn = (stylesheets: string[]) => {
  const drafts: { value: string; media: string[] }[] = []
  for (const css of stylesheets) {
    postcss.parse(css).walkDecls('--gum-draft', (decl) => {
      const { selectors, media } = contextOf(decl)
      if (selectors.includes(':root')) {
        drafts.push({ value: decl.value.trim(), media })
      }
    })
  }
  return drafts
}

const comparisons = new Map([
  ['width<', (width: number, limit: number) => width < limit],
  ['width>=', (width: number, limit: number) => width >= limit],
  ['min-width:', (width: number, limit: number) => width >= limit],
])

const matches = (query: string, width: number) => {
  const [, not, comparison, limit] =
    /^(notalland)?\((width<|width>=|min-width:)([\d.]+)px\)$/.exec(query.replace(/\s/g, '')) ?? []
  const compare = comparisons.get(comparison)
  if (!compare) {
    throw new Error(`cannot tell which screens "@media ${query}" matches`)
  }
  return compare(width, Number(limit)) !== Boolean(not)
}

export const problemsIn = (stylesheets: string[]) => {
  const css = stylesheets.join('').replace(/\s/g, '')
  const unconverted = [desktopCall, mobileCall]
    .filter((number) => !css.includes(`calc(${number}*100vw/var(--gum-draft))`))
    .map((number) => `vw(${number}) was not converted`)

  const drafts = rootDraftsIn(stylesheets)
  const wrongDrafts = screens.flatMap(({ screen, draft }) => {
    const set = drafts
      .filter(({ media }) => media.every((query) => matches(query, draft)))
      .pop()?.value
    return set === String(draft)
      ? []
      : [`--gum-draft for ${screen} is ${set ?? 'not set'}, not ${draft}`]
  })

  return [...unconverted, ...wrongDrafts]
}
