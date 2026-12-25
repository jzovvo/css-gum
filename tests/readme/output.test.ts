import { describe, expect, it } from 'vitest'
import { problemsIn } from './output'
import { valuesInClasses, valuesInCss } from './readme'

const written = valuesInCss('.card { width: vw(300) }')
const card = '.card { width: calc(300 * 100vw / var(--gum-draft)) }'
const desktop = ':root { --gum-draft: 1440 }'
const phone = (value: string, query = '(width < 768px)') =>
  `@media ${query} { :root { --gum-draft: ${value} } }`

describe('what counts as a working build', () => {
  it('accepts converted calls with a draft for desktops and another for phones', () => {
    expect(problemsIn([card, desktop, phone('375')], written)).toEqual([])
  })

  it.each([
    ['a call nobody converted', ['.card { width: vw(300) }', desktop, phone('375')]],
    ['a rule that is not there', [desktop, phone('375')]],
    ['no draft for desktops', [card, phone('375')]],
    ['phones left with the desktop draft', [card, desktop]],
    ['a draft for wide screens only', [card, desktop, phone('375', '(width >= 768px)')]],
    ['a draft with a unit', [card, desktop, phone('375px')]],
  ])('rejects %s', (_, stylesheets) => {
    expect(problemsIn(stylesheets, written)).not.toEqual([])
  })

  it('fails a working build when the README is wrong', () => {
    const wrong = valuesInCss('.card { width: vq(300) }')

    expect(problemsIn([card, desktop, phone('375')], [...written, ...wrong])).toEqual([
      expect.stringContaining('vq(300)'),
    ])
  })

  it('checks a call nested in an at-rule, under each selector of its rule', () => {
    const nested = valuesInCss('.card, .tile { @media print { width: vw(300) } }')

    expect(problemsIn([card, desktop, phone('375')], nested)).toEqual([
      expect.stringContaining('.tile'),
    ])
  })

  it('finds a call under the escaped class that Tailwind writes for it', () => {
    const rule = '.w-\\[vw\\(300\\)\\] { width: calc(300 * 100vw / var(--gum-draft)) }'
    const fromClass = valuesInClasses('<div class="w-[vw(300)]"></div>')

    expect(problemsIn([rule, desktop, phone('375')], fromClass)).toEqual([])
  })

  it('finds a converted call among the rest of a value', () => {
    const value = 'url(/a.png) calc((100% - var(--x)) / 2 + vw(300))'
    const rule =
      '.card { width: url(/a.png) calc((100% - var(--x)) / 2 + calc(300 * 100vw / var(--gum-draft))) }'

    expect(
      problemsIn([rule, desktop, phone('375')], valuesInCss(`.card { width: ${value} }`)),
    ).toEqual([])
  })
})
