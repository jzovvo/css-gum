import postcss from 'postcss'
import type { Root, Rule } from 'postcss'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import * as gum from '../src/index'
import cssGum from '../src/postcss'
import type { GumOptions } from '../src/css-calls'

const { dvhe, em, percent, vw, vwc } = gum
const warn = vi.fn()

beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(warn)
})
afterEach(() => {
  vi.restoreAllMocks()
  warn.mockClear()
})

const run = (css: string, options?: GumOptions) =>
  postcss([cssGum(options)]).process(css, { from: undefined })
const convert = async (css: string, options?: GumOptions) => (await run(css, options)).css
const warnings = () => warn.mock.calls.map(([message]) => String(message).split('\x1b[0m ')[1])

it.each([
  ['a plain declaration', '.a { width: vw(300) }', `.a { width: ${vw(300)} }`],
  [
    'calc() and min()',
    '.a { width: calc(100% - vwc(30)); height: min(vw(300), 400px) }',
    `.a { width: calc(100% - ${vwc(30)}); height: min(${vw(300)}, 400px) }`,
  ],
  [
    'several calls in one value',
    '.a { padding: vw(10) vw(-9.22) calc(vw(1) + vw(2)) var(--x, vw(3, 1440)) }',
    `.a { padding: ${vw(10)} ${vw(-9.22)} calc(${vw(1)} + ${vw(2)}) var(--x, ${vw(3, 1440)}) }`,
  ],
  [
    'nested rules, custom properties and escaped class names',
    '@media (width < 768px) { .w-\\[vw\\(1\\)\\] { --x: dvhe( 100 ); &:hover { top: percent(1,3) !important } } }',
    `@media (width < 768px) { .w-\\[vw\\(1\\)\\] { --x: ${dvhe(100)}; &:hover { top: ${percent(1, 3)} !important } } }`,
  ],
  [
    'a list without spaces',
    '.a { transition-duration: vw(1),vw(2) }',
    `.a { transition-duration: ${vw(1)},${vw(2)} }`,
  ],
])('converts the calls in %s', async (_, css, expected) => {
  expect(await convert(css)).toBe(expected)
  expect(warn).not.toHaveBeenCalled()
})

it.each(Object.entries(gum))('converts %s as the JavaScript function does', async (name, fn) => {
  expect(await convert(`.a { width: ${name}(24, 16) }`)).toBe(`.a { width: ${fn(24, 16)} }`)
})

it.each([
  ['padding: vw(10)vw(20) auto, vw(3)', `padding: ${vw(10)} ${vw(20)} auto, ${vw(3)}`],
  ['padding: em(24,16)em(32,16)', `padding: ${em(24, 16)} ${em(32, 16)}`],
  ['margin: calc(vw(10)+ 5px)', `margin: calc(${vw(10)} + 5px)`],
])('keeps what follows a call apart from it: %s', async (declaration, expected) => {
  expect(await convert(`.a { ${declaration} }`)).toBe(`.a { ${expected} }`)
})

it.each([
  'width: 300px',
  'width: calc(100vw - 10px)',
  'width: minmax(vwx(1), my-vw(2))',
  'width: --vw(10) VWW(10)',
  'content: "vw(300)"',
  "content: 'it\\'s vw(300)'",
  'background: url(vw(300).png)',
  'background: URL(vw(300).png)',
  'background: url( vw(300).png )',
  'background: url(a\\)vw(1).png)',
  'background: url(my\\ files/vw(1).png)',
  'background: url("vw(300).png")',
  'background: url("a)vw(1)")',
  "background: url('a)vw(1)')",
  'background: url( "a)vw(1)" )',
  'content: "a\\"vw(1)"',
  'content: "a\\" vw(1)"',
  'content: "a\\\n vw(1)"',
  "content: 'a\\\n vw(1)'",
  'margin: 1px/* vw(300) */2px',
  'margin: 1px/*\nvw(300)\n*/2px',
  'width: vw (300)',
  'width: a\\ vw(1) my_vw(1) a2vw(1) évw(1)',
  '--x:;',
])('leaves what is not a css-gum call alone: %s', async (declaration) => {
  expect(await convert(`.a { ${declaration} }`)).toBe(`.a { ${declaration} }`)
  expect(warn).not.toHaveBeenCalled()
})

it.each(['url(a/*b.png) "("', 'url(a)', '"a"', "'a'", '1px/* a */2px'])(
  'still converts a call that follows %s',
  async (before) => {
    const rest = 'min(1px) "b" \'b\' 3px/* b */4px'

    expect(await convert(`.a { x: ${before} vw(1) ${rest} }`)).toBe(
      `.a { x: ${before} ${vw(1)} ${rest} }`,
    )
  },
)

it.each([
  ['vw(abc)', 'vw(abc): "abc" is not a finite number'],
  ['vw()', 'vw(): needs a number'],
  ['vw(10,)', 'vw(10,): "" is not a finite number'],
  ['vw(10 20)', 'vw(10 20): separate the arguments with commas'],
  ['vw(10/**/20)', 'vw(10/**/20): separate the arguments with commas'],
  ['vw(10 /* a */ 20)', 'vw(10 /* a */ 20): separate the arguments with commas'],
  ['vw( 20 ,0 )', 'vw( 20 ,0 ): the draft size must be greater than 0'],
  ['vw(20,\n 0)', 'vw(20,\n 0): the draft size must be greater than 0'],
  ['percent(35.5,0)', 'percent(35.5,0): cannot divide by 0'],
  ['vw(10/2)', 'vw(10/2): "10/2" is not a finite number'],
  ['vw(20, 1440, 1)', 'vw(20, 1440, 1): takes at most 2 arguments'],
  ['vw(20, 0)', 'vw(20, 0): the draft size must be greater than 0'],
  ['em(1)', 'em(1): needs 2 numbers'],
  ['vw(var(--a, 1))', 'vw(var(--a, 1)): "var(--a, 1)" is not a finite number'],
  ['vw(vw(1))', 'vw(vw(1)): "vw(1)" is not a finite number'],
  ['vw(abc)cover', 'vw(abc): "abc" is not a finite number'],
  ['vw(" ")', 'vw(" "): "\\" \\"" is not a finite number'],
])('leaves %s as written and warns once', async (call, message) => {
  for (const property of ['width', 'color']) {
    const css = `.a { ${property}: ${call} }`
    const result = await run(css)

    expect(result.css).toBe(css)
    expect(result.warnings()).toEqual([])
    expect(warnings()).toEqual([message])
    warn.mockClear()
  }
})

it.each(['width', '--x'])(
  'quotes the comments of a call in %s when another call of the value is converted',
  async (property) => {
    const css = `.a { ${property}: vw(20, /* a */ 0) vw(1) }`

    expect(await convert(css)).toBe(`.a { ${property}: vw(20, /* a */ 0) ${vw(1)} }`)
    expect(warnings()).toEqual(['vw(20, /* a */ 0): the draft size must be greater than 0'])
  },
)

it('quotes the comments of a call that warns about "length:"', async () => {
  await convert('.a { color: vw(10, /* a */ 1440) }')

  expect(warnings()).toEqual(['vw(10, /* a */ 1440): "color" takes a color, is "length:" missing?'])
})

it('converts the value another plugin has put in place of one with a comment', async () => {
  const rewriter = {
    postcssPlugin: 'rewriter',
    Once(root: Root) {
      root.walkDecls((decl) => {
        decl.value = 'vw(2)'
      })
    },
  }
  const result = await postcss([rewriter, cssGum()]).process('.a { width: vw(1 /* a */) }', {
    from: undefined,
  })

  expect(result.css).toBe(`.a { width: ${vw(2)} }`)
})

it('converts the calls that another plugin adds while the rules are visited', async () => {
  const generator = {
    postcssPlugin: 'generator',
    Rule(rule: Rule) {
      if (rule.every((node) => node.type !== 'decl' || node.prop !== 'width')) {
        rule.append({ prop: 'width', value: 'vw(1)' })
      }
    },
  }
  const result = await postcss([cssGum(), generator]).process('.a {}', { from: undefined })

  expect(result.root.toString()).toContain(`width: ${vw(1)}`)
})

it.each([
  ['a call that is never closed', 'vw(1'],
  ['a double-quoted string that is never closed', `"${'\\a'.repeat(30)}`],
  ['a single-quoted string that is never closed', `'${'\\a'.repeat(30)}`],
  ['a url() that is never closed', `url(${'\\a'.repeat(30)}`],
])('returns %s from another plugin as it is, without hanging', async (_, value) => {
  vi.mocked(console.warn).mockImplementation(() => {
    throw new Error('nothing here is a call to warn about')
  })
  const generator = {
    postcssPlugin: 'generator',
    Once(root: Root) {
      root.append({ selector: '.a', nodes: [postcss.decl({ prop: 'width', value })] })
    },
  }
  const result = await postcss([generator, cssGum()]).process('', { from: undefined })

  expect(result.root.toString()).toContain(`width: ${value}`)
})

describe('a call in a property that takes a color', () => {
  it.each([
    'color',
    'border-top-color',
    'BACKGROUND-COLOR',
    '--tw-ring-color',
    'stroke',
    'fill',
    '--tw-gradient-from',
    '--tw-gradient-via',
    '--tw-gradient-to',
    '--tw-scrollbar-thumb',
    '--tw-scrollbar-track',
  ])('is converted and warns about "length:" in %s', async (property) => {
    expect(await convert(`.a { ${property}: vw(.73) }`)).toBe(`.a { ${property}: ${vw(0.73)} }`)
    expect(warnings()).toEqual([`vw(.73): "${property}" takes a color, is "length:" missing?`])
  })

  it.each([
    'text-shadow',
    '--tw-shadow',
    '--tw-drop-shadow-size',
    '--tw-mask-linear-from-position',
    'stroke-width',
    'color-scheme',
  ])('does not warn in %s', async (property) => {
    await convert(`.a { ${property}: vw(1) }`)
    expect(warn).not.toHaveBeenCalled()
  })
})

describe('names', () => {
  const options = { names: { vw: 'gw' } }

  it('converts the new name and no longer the old one', async () => {
    expect(await convert('.a { width: gw(300) vw(300) }', options)).toBe(
      `.a { width: ${vw(300)} vw(300) }`,
    )
    expect(warn).not.toHaveBeenCalled()
  })

  it('warns with the name that was written', async () => {
    await convert('.a { width: gw(abc) }', options)
    expect(warnings()).toEqual(['gw(abc): "abc" is not a finite number'])
  })
})
