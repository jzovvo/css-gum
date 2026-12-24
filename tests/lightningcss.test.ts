import { transform } from 'lightningcss'
import postcss from 'postcss'
import { afterEach, beforeEach, describe, expect, expectTypeOf, it, vi } from 'vitest'
import type { GumOptions } from '../src/css-calls'
import { gumNames } from '../src/formulas'
import cssGumLightningcss from '../src/lightningcss'
import cssGumPostcss from '../src/postcss'

const warn = vi.fn()

beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(warn)
})
afterEach(() => {
  vi.restoreAllMocks()
  warn.mockClear()
})

const takeWarnings = () =>
  warn.mock.calls.splice(0).map(([message]) => String(message).split('\x1b[0m ')[1])

const print = (css: string, options?: Partial<Parameters<typeof transform>[0]>) =>
  transform({ ...options, filename: 'a.css', code: Buffer.from(css) }).code.toString()

const compare = async (css: string, options?: GumOptions) => {
  const byVisitor = print(css, { visitor: cssGumLightningcss(options) })
  const visitorWarnings = takeWarnings()
  const byPlugin = await postcss([cssGumPostcss(options)]).process(css, { from: undefined })
  const pluginWarnings = takeWarnings()

  return {
    visitor: { css: print(byVisitor, { minify: true }), warnings: visitorWarnings },
    plugin: { css: print(byPlugin.css, { minify: true }), warnings: pluginWarnings },
  }
}

it.each([
  '.a { width: vw(300) }',
  '.a { width: calc(100% - vwc(30)); height: min(vw(300), 400px) }',
  '.a { padding: vw(10) vw(-9.22) calc(vw(1) + vw(.73)) var(--x, vw(3, 1440)) }',
  '.a { margin: env(safe-area-inset-top, vw(20)) vwe(1234.5) !important }',
  '.a { width: vw( 10 , 1440 ); top: percent(105, 424); left: vw(+20) }',
  '.a { --x: dvhe(100); --y: em(24,16) em(32,16); &:hover { line-height: lh(30, 20) } }',
  '@media (width < 768px) { .a { width: vhc(300) } }',
  '@keyframes k { from { width: vw(1) } }',
  '@font-face { font-family: x; size-adjust: percent(1, 2) }',
  '.a { content: "vw(300)"; background: url("vw(300).png"); width: minmax(vwx(1), my-vw(2)) }',
  '.a { background: linear-gradient(red vw(10), #00f8 vw(20)) }',
  '.a { filter: drop-shadow(0 vw(1) vw(2) rgb(0 0 0 / 50%)); width: min(vw(1), env(x, 3px), 20px) }',
])('gives the same CSS as the PostCSS plugin: %s', async (css) => {
  const { visitor, plugin } = await compare(css)

  expect(visitor).toEqual(plugin)
  expect(visitor.warnings).toEqual([])
})

it.each(gumNames)('converts %s as the PostCSS plugin does', async (name) => {
  const { visitor, plugin } = await compare(`.a { width: ${name}(24, 16) }`)

  expect(visitor).toEqual(plugin)
  expect(visitor.css).not.toContain(`${name}(`)
})

it.each(['vw(10)vw(20)', 'em(24,16)em(32,16)'])(
  'keeps the calls of %s apart for the browser',
  async (value) => {
    const { visitor, plugin } = await compare(`.a { padding: ${value} }`)

    expect(visitor.css).toBe(plugin.css.replace(') calc(', ')calc('))
  },
)

it.each([
  'vw(abc)',
  'vw()',
  'vw(10,)',
  'vw(10 20)',
  'vw(10/**/20)',
  'vw(10+5)',
  'vw(20, 1440, 1)',
  'vw(20.1, 0)',
  'vw(20.1,0)',
  'vw(10,/* a */abc)',
  'em(1)',
  'vw(10px)',
  'vw(10.3%)',
  'vw("20")',
  'vw(var(--a))',
  'vw(var(--a, 1))',
  'vw(calc(1 + 2))',
])('leaves %s as written and warns as the PostCSS plugin does', async (call) => {
  for (const property of ['width', 'color']) {
    const css = `.a { ${property}: ${call} }`
    const { visitor, plugin } = await compare(css)

    expect(visitor).toEqual(plugin)
    expect(visitor.warnings).toHaveLength(1)
  }
})

it.each(['vw(#fff)', 'vw(45deg)'])('keeps %s, which it cannot convert, as written', (call) => {
  const css = `.a { width: ${call} }`

  expect(print(css, { visitor: cssGumLightningcss() })).toBe(print(css))
})

it.each([
  'color',
  'border-top-color',
  '--tw-ring-color',
  'stroke',
  'fill',
  '--tw-gradient-from',
  '--tw-scrollbar-thumb',
  'scrollbar-color',
  'text-shadow',
  '--tw-shadow',
  'stroke-width',
])('warns about "length:" in %s only when the PostCSS plugin does', async (property) => {
  const { visitor, plugin } = await compare(`.a { ${property}: vw(1.5) }`)

  expect(visitor).toEqual(plugin)
})

it.each([
  ['width: vw(20,0)', 'vw(20,0): the draft size must be greater than 0'],
  ['width: vw(10 20)', 'vw(10 20): separate the arguments with commas'],
  ['color: percent(1,3)', 'percent(1,3): "color" takes a color, is "length:" missing?'],
])('quotes the call as written: %s', async (declaration, message) => {
  const { visitor } = await compare(`.a { ${declaration} }`)

  expect(visitor.warnings).toEqual([message])
})

it('does not take the property of an earlier declaration for a descriptor', async () => {
  const { visitor } = await compare(
    '.a { color: vw(1) } @font-face { font-family: x; size-adjust: percent(1, 2) }',
  )

  expect(visitor.warnings).toEqual(['vw(1): "color" takes a color, is "length:" missing?'])
})

it('has types that fit the visitor option of another lightningcss version', () => {
  interface OtherVersionVisitor {
    Declaration?: (declaration: { property: 'added-later' }) => void
    Function?: (call: { name: string; arguments: 'changed-later'[] }) => void | { raw: string }
  }

  expectTypeOf(cssGumLightningcss()).toExtend<OtherVersionVisitor>()
})

describe('names', () => {
  const options = { names: { vw: 'gw' } }

  it('converts the new name and no longer the old one', async () => {
    const { visitor, plugin } = await compare('.a { width: gw(300) vw(300) }', options)

    expect(visitor).toEqual(plugin)
    expect(visitor.css).toContain('vw(300)')
    expect(visitor.css).not.toContain('gw(')
  })

  it('warns with the name that was written', async () => {
    const { visitor } = await compare('.a { width: gw(abc) }', options)

    expect(visitor.warnings).toEqual(['gw(abc): "abc" is not a finite number'])
  })
})
