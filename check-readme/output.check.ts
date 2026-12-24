import { describe, expect, it } from 'vitest'
import { problemsIn } from './output'
import { valuesInClasses, valuesInCss } from './readme'
import type { Written } from './readme'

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

  const problemsWith = (more: Written[]) =>
    problemsIn([card, desktop, phone('375')], [...written, ...more])
  const inClass = (classes: string) => valuesInClasses(`<div class="${classes}"></div>`)

  it.each([
    ['a space after the comma', 'w-[vw(300, 1920)]', 'vw(300, 1920)'],
    ['a missing parenthesis', 'w-[vwc(300]', 'vwc(300]'],
    ['a name from 1.x', 'max-p1:w-[vw1(160)]', 'vw1(160)'],
    ['a name in capitals', 'w-[VW(300)]', 'VW(300)'],
    ['a draft css-gum refuses', 'w-[vw(300,0)]', 'vw(300,0)'],
  ])('quotes a class with %s', (_, classes, quoted) => {
    expect(problemsWith(inClass(classes)).join('\n')).toContain(quoted)
  })

  it('counts a call css-gum does not know as written, so that losing a name shows', () => {
    expect(problemsWith(valuesInCss('.card { width: vq(300) }'))).toEqual([
      expect.stringContaining('vq(300)'),
    ])
  })

  it('rejects a parenthesis that belongs to no call, even when they pair up', () => {
    expect(problemsWith(valuesInCss('.card { width: vw (300) }'))).toEqual([
      'a parenthesis in "vw (300)" belongs to no call, in "width: vw (300)"',
    ])
  })

  it('reports one mistake once, however many selectors share it', () => {
    expect(problemsWith(valuesInCss('.card, .tile { width: vq(300) }'))).toEqual([
      expect.stringContaining('vq(300)'),
    ])
  })

  it('quotes CSS that cannot be parsed', () => {
    expect(() => valuesInCss('.card { width: vw(300 }')).toThrow('width: vw(300')
  })

  it('checks a call nested in an at-rule, under each selector of its rule', () => {
    const nested = valuesInCss('.card, .tile { @media print { width: vw(300) } }')
    expect(problemsWith(nested)).toEqual([expect.stringContaining('.tile')])
  })

  it('does not blame css-gum for a CSS function it cannot tell apart', () => {
    const grid = 'grid-cols-[minmax(0,1fr)_vw(100)]'
    const columns = 'minmax(0,1fr) calc(100 * 100vw / var(--gum-draft))'
    const rule = `.${grid.replace(/[[\](),]/g, '\\$&')} { grid-template-columns: ${columns} }`

    expect(problemsIn([rule, desktop, phone('375')], inClass(grid))).toEqual([
      expect.stringMatching(/^minmax\(0,1fr\) .*this check knows$/),
    ])
  })

  it('accepts the CSS functions it knows around a call', () => {
    const value = 'url(/a.png) calc((100% - var(--x)) / 2 + vw(300))'
    const rule =
      '.card { width: url(/a.png) calc((100% - var(--x)) / 2 + calc(300 * 100vw / var(--gum-draft))) }'

    expect(
      problemsIn([rule, desktop, phone('375')], valuesInCss(`.card { width: ${value} }`)),
    ).toEqual([])
  })

  it('rejects examples without a single call', () => {
    expect(problemsIn([card, desktop, phone('375')], inClass('relative top-0'))).toEqual([
      'the README examples contain no calls',
    ])
  })
})
