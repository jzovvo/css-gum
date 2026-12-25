import postcss from 'postcss'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import * as gum from '../../src/index'
import cssGum from '../../src/postcss'

const notFinite = (argument: string) => `${argument} is not a finite number`
const needsNumber = 'needs a number'
const needsNumbers = 'needs 2 numbers'
const tooMany = 'takes at most 2 arguments'
const draftNotPositive = 'the draft size must be greater than 0'
const dividesByZero = 'cannot divide by 0'
const noCommas = 'separate the arguments with commas'

const line = (call: string, reason: string) => `\x1b[33m[css-gum warn]\x1b[0m ${call}: ${reason}`

const warn = vi.fn()

beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(warn)
})
afterEach(() => {
  vi.restoreAllMocks()
  warn.mockClear()
})

describe('wrong arguments in JavaScript', () => {
  it.each([
    ['vw', ['abc'], 'vw("abc")', notFinite('"abc"')],
    ['vw', [''], 'vw("")', notFinite('""')],
    ['vw', [' '], 'vw(" ")', notFinite('" "')],
    ['vw', [null], 'vw(null)', notFinite('null')],
    ['vw', [true], 'vw(true)', notFinite('true')],
    ['vw', [NaN], 'vw(NaN)', notFinite('NaN')],
    ['vw', [Infinity], 'vw(Infinity)', notFinite('Infinity')],
    ['vw', [Object.create(null)], 'vw(an object)', notFinite('an object')],
    ['vw', [Symbol('x')], 'vw(Symbol(x))', notFinite('Symbol(x)')],
    ['vw', [20, null], 'vw(20, null)', notFinite('null')],
    ['vwc', [20, '20px'], 'vwc(20, "20px")', notFinite('"20px"')],
    ['vw', [], 'vw()', needsNumber],
    ['vhe', [undefined, 1440], 'vhe(undefined, 1440)', needsNumber],
    ['percent', [1], 'percent(1)', needsNumbers],
    ['em', [], 'em()', needsNumbers],
    ['lh', [1, undefined], 'lh(1, undefined)', needsNumbers],
    ['vw', [20, 1440, 1], 'vw(20, 1440, 1)', tooMany],
    ['percent', [1, 2, 0], 'percent(1, 2, 0)', tooMany],
    ['vw', [20, 0], 'vw(20, 0)', draftNotPositive],
    ['svhc', [20, -1440], 'svhc(20, -1440)', draftNotPositive],
    ['percent', [1, 0], 'percent(1, 0)', dividesByZero],
    ['em', [0, 0], 'em(0, 0)', dividesByZero],
    ['lh', [1, '0'], 'lh(1, "0")', dividesByZero],
  ])('%s: returns an empty string and warns once (case %#)', (name, args, call, reason) => {
    expect(Reflect.apply(Reflect.get(gum, name), undefined, args)).toBe('')
    expect(warn.mock.calls).toEqual([[line(call, reason)]])
  })
})

describe('wrong arguments in CSS, with the PostCSS plugin', () => {
  it.each([
    ['vw(abc)', notFinite('"abc"')],
    ['vw()', needsNumber],
    ['vw(10,)', notFinite('""')],
    ['vw(10 20)', noCommas],
    ['vw(10/**/20)', noCommas],
    ['vw( 20 ,0 )', draftNotPositive],
    ['vw(20,\n 0)', draftNotPositive],
    ['percent(35.5,0)', dividesByZero],
    ['vw(10/2)', notFinite('"10/2"')],
    ['vw(20, 1440, 1)', tooMany],
    ['vw(20, 0)', draftNotPositive],
    ['em(1)', needsNumbers],
    ['vw(var(--a, 1))', notFinite('"var(--a, 1)"')],
    ['vw(vw(1))', notFinite('"vw(1)"')],
    ['vw(" ")', notFinite('"\\" \\""')],
    ['vw(abc)cover', notFinite('"abc"'), 'vw(abc)'],
  ])('leaves %s as written and warns once', async (value, reason, call = value) => {
    for (const property of ['width', 'color']) {
      const css = `.a { ${property}: ${value} }`
      const result = await postcss([cssGum()]).process(css, { from: undefined })

      expect(result.css).toBe(css)
      expect(result.warnings()).toEqual([])
      expect(warn.mock.calls).toEqual([[line(call, reason)]])
      warn.mockClear()
    }
  })
})
