import { transform } from 'lightningcss'
import postcss from 'postcss'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import * as gum from '../../src/index'
import cssGumLightningcss from '../../src/lightningcss'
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

describe('wrong settings in CSS, with both plugins', () => {
  const run = async (css: string) => {
    const print = (visitor?: ReturnType<typeof cssGumLightningcss>) =>
      transform({ filename: 'a.css', code: Buffer.from(css), visitor }).code.toString()
    const takeWarnings = () => warn.mock.calls.splice(0).map(([message]) => String(message))

    expect(print(cssGumLightningcss())).toBe(print())
    const visitor = takeWarnings()
    const result = await postcss([cssGum()]).process(css, { from: undefined })
    expect(result.css).toBe(css)
    expect(result.warnings()).toEqual([])
    return { visitor, plugin: takeWarnings() }
  }

  const both = (...lines: string[]) => ({ visitor: lines, plugin: lines })

  const noUnit = (number: string) => `write ${number}, without a unit`
  const needs = (meaning: string, example: string) =>
    `write the ${meaning} as a number without a unit, such as ${example}`
  const needsShare = 'write a number from 0 to 1 without a unit, such as 0.5'
  const notRead = (meant: string) => `css-gum does not read this name, did you mean ${meant}?`

  it.each([
    ['--gum-draft: 1440px', noUnit('1440')],
    ['--gum-max: 1920px', noUnit('1920')],
    ['--gum-draft-h: 900px', noUnit('900')],
    ['--gum-max-h: 1080px', noUnit('1080')],
    ['--gum-align: 50%', noUnit('0.5')],
    ['--gum-align-h: 33.3%', noUnit('0.333')],
    ['--gum-draft: 50%', needs('design width', '1440')],
    ['--gum-max: 100vw', needs('stop width', '1920')],
    ['--gum-draft-h: 56.25rem', needs('design height', '900')],
    ['--gum-max-h: 0px', needs('stop height', '1080')],
    ['--gum-draft: -1440px', needs('design width', '1440')],
    ['--gum-align: 150%', needsShare],
    ['--gum-align: -50%', needsShare],
    ['--gum-align: 1px', needsShare],
    ['--gum-drafts: 1440', notRead('--gum-draft')],
    ['--gum-darft: 1440', notRead('--gum-draft')],
    ['--gum-draf: 1440px', notRead('--gum-draft')],
    ['--gum-allign: 50%', notRead('--gum-align')],
    ['--gum-drafts-h: 900', notRead('--gum-draft-h')],
    ['--gum-allign-h: 1', notRead('--gum-align-h')],
    ['--gum-drafth: 900', notRead('--gum-draft-h')],
    ['--gum-alignh: 1', notRead('--gum-align-h')],
    ['--gum-draftH: 900px', notRead('--gum-draft-h')],
  ])('warns about %s', async (declaration, reason) => {
    expect(await run(`:root { ${declaration} }`)).toEqual(both(line(declaration, reason)))
  })

  it.each([
    'q',
    'rcap',
    'ric',
    'rlh',
    'dvmin',
    'lvmax',
    'svi',
    'vb',
    'cqmin',
    'cqw',
    'pc',
    'ex',
    'ch',
  ])('takes %s as a length unit', async (unit) => {
    const declaration = `--gum-draft: 2${unit}`
    expect(await run(`:root { ${declaration} }`)).toEqual(
      both(line(declaration, needs('design width', '1440'))),
    )
  })

  it.each([
    ':root { --gum-draft: 1440px !important }',
    ':root { --gum-draft: /* desktop */ 1440px /* px */ }',
    '@media (width < 768px) { :root { --gum-draft: 1440px } }',
    '.card { --gum-draft: 1440px }',
    '.card { &:hover { --gum-draft: 1440px } }',
  ])('warns once about %s', async (css) => {
    expect(await run(css)).toEqual(both(line('--gum-draft: 1440px', noUnit('1440'))))
  })

  it('warns about a unit in capitals, in the words of each parser', async () => {
    expect(await run(':root { --gum-draft: 1440PX }')).toEqual({
      visitor: [line('--gum-draft: 1440px', noUnit('1440'))],
      plugin: [line('--gum-draft: 1440PX', noUnit('1440'))],
    })
  })

  it.each([
    '--gum-draft: 1440',
    '--gum-align: .5',
    '--gum-max: initial',
    '--gum-draft: inherit',
    '--gum-draft: var(--design)',
    '--gum-draft: calc(1440 / 2)',
    '--gum-draft: 1440 px',
    '--gum-draft: 1440/**/px',
    '--gum-draft: 1440s',
    '--gum-draft: 90deg',
    '--gum-draft: 1440foo',
    '--gum-drafts: 200ms',
    '--gum-drafts: var(--x)',
    '--gum-draft-mobile: 375',
    '--gum-draft2: 375',
    '--gum-size: 16px',
    '--gum-mix: 0.5',
    '--gum-maxx: 1920',
    '--gum-mx: 4px',
    '--gum-maxw: 1200px',
    '--gum-drift: 2px',
    '--gum-draft-w: 1440',
    '--gum-drafth-: 900',
    '--my-gum-draft: 1440px',
    '--gumdraft: 1440',
    '--gm-draft: 1440',
    '--gum--draft: 1440',
  ])('says nothing about %s', async (declaration) => {
    expect(await run(`:root { ${declaration} }`)).toEqual(both())
  })
})
