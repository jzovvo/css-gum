import { describe, expect, it } from 'vitest'
import { problemsIn } from './output'

const converted = (number: number) => `.a { width: calc(${number} * 100vw / var(--gum-draft)) }`
const calls = converted(300) + converted(160)
const desktop = (value: string) => `:root { --gum-draft: ${value} }`
const mobile = (value: string, query = '(width < 768px)') =>
  `@media ${query} { :root { --gum-draft: ${value} } }`

describe('what counts as a working build', () => {
  it.each(['(width < 768px)', 'not all and (min-width: 768px)'])(
    'accepts converted calls with both drafts, phones under %s',
    (query) => {
      expect(problemsIn([calls, desktop('1440'), mobile('375', query)])).toEqual([])
    },
  )

  it.each([
    ['a desktop call nobody converted', [converted(160), desktop('1440'), mobile('375')]],
    ['a phone call nobody converted', [converted(300), desktop('1440'), mobile('375')]],
    ['no draft for desktops', [calls, mobile('375')]],
    ['phones left with the desktop draft', [calls, desktop('1440')]],
    ['a phone draft for wide screens', [calls, desktop('1440'), mobile('375', '(width >= 768px)')]],
    ['another desktop draft', [calls, desktop('1400'), mobile('375')]],
    ['another phone draft', [calls, desktop('1440'), mobile('390')]],
    ['a desktop draft with a unit', [calls, desktop('1440px'), mobile('375')]],
    ['a phone draft with a unit', [calls, desktop('1440'), mobile('375px')]],
    ['a draft outside :root', [calls, '.a { --gum-draft: 1440 }', mobile('375')]],
  ])('rejects %s', (_, stylesheets) => {
    expect(problemsIn(stylesheets)).not.toEqual([])
  })
})
