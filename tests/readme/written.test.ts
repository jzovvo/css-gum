import { describe, expect, it } from 'vitest'
import { valuesInClasses, valuesInCss } from './readme'
import type { Written } from './readme'
import { checkWritten } from './written'

const mistakesIn = (written: Written[]) => checkWritten(written).mistakes
const inClass = (classes: string) => valuesInClasses(`<div class="${classes}"></div>`)

describe('what counts as a mistake in the README', () => {
  it.each([
    ['a space after the comma', 'w-[vw(300, 1920)]', 'vw(300, 1920)'],
    ['a missing parenthesis', 'w-[vwc(300]', 'vwc(300]'],
    ['a name from 1.x', 'max-p1:w-[vw1(160)]', 'vw1(160)'],
    ['a name in capitals', 'w-[VW(300)]', 'VW(300)'],
    ['a draft css-gum refuses', 'w-[vw(300,0)]', 'vw(300,0)'],
  ])('quotes a class with %s', (_, classes, quoted) => {
    expect(mistakesIn(inClass(classes)).join('\n')).toContain(quoted)
  })

  it('counts a call css-gum does not know as written, so that losing a name shows', () => {
    expect(mistakesIn(valuesInCss('.card { width: vq(300) }'))).toEqual([
      expect.stringContaining('vq(300)'),
    ])
  })

  it('rejects a parenthesis that belongs to no call, even when they pair up', () => {
    expect(mistakesIn(valuesInCss('.card { width: vw (300) }'))).toEqual([
      'a parenthesis in "vw (300)" belongs to no call, in "width: vw (300)"',
    ])
  })

  it('reports one mistake once, however many selectors share it', () => {
    expect(mistakesIn(valuesInCss('.card, .tile { width: vq(300) }'))).toEqual([
      expect.stringContaining('vq(300)'),
    ])
  })

  it('quotes CSS that cannot be parsed', () => {
    expect(() => valuesInCss('.card { width: vw(300 }')).toThrow('width: vw(300')
  })

  it('does not blame css-gum for a CSS function it cannot tell apart', () => {
    expect(mistakesIn(inClass('grid-cols-[minmax(0,1fr)_vw(100)]'))).toEqual([
      expect.stringMatching(/^minmax\(0,1fr\) .*this check knows$/),
    ])
  })

  it('accepts the CSS functions it knows around a call', () => {
    const value = 'url(/a.png) calc((100% - var(--x)) / 2 + vw(300))'

    expect(mistakesIn(valuesInCss(`.card { width: ${value} }`))).toEqual([])
  })

  it('rejects examples without a single call', () => {
    expect(mistakesIn(inClass('relative top-0'))).toEqual(['the README examples contain no calls'])
  })
})
