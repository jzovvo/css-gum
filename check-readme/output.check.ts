import { describe, expect, it } from 'vitest'
import { problemsIn } from './output'
import { callsInCss } from './readme'

const written = callsInCss('.card { width: vw(300) }')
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

  it('counts a call css-gum does not know as written, so that losing a name shows', () => {
    expect(callsInCss('.card { width: vq(300) }')).toMatchObject([{ call: 'vq(300)' }])
  })
})
